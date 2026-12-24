/**
 * Donor-search and consent API — live database only.
 *
 * `search_nearby_donors` is the only place donor rows can be learned from —
 * there is deliberately no direct `select` on `donors` here and no silent
 * fallback to `demo-data.ts`. Consent requests persist directly in
 * `donor_consent_requests` via security-definer RPCs (`request_donor_consent`,
 * `get_consent_request_status`, `respond_donor_consent`).
 */

import {
  BLOOD_GROUPS,
  DomainError,
  type BloodComponent,
  type BloodGroup,
  type ConsentStatus,
  type DonorCard,
  type DonorConsentRequest,
  type DonorCounts,
  type RequestUrgency,
} from "../domain/types.ts";
import { groupByRing, maxRingFor } from "../domain/matching.ts";
import { pinFeaturedDonor } from "../domain/featured-donor.ts";
import { acceptableDonorsFor } from "../domain/blood.ts";
import { maskDonorIdentity, maskDonorCard } from "../domain/donor-privacy.ts";
import { callRpc } from "../lib/supabase.ts";

export { maskDonorIdentity, maskDonorCard };

export interface SearchDonorsArgs {
  recipientGroup?: BloodGroup | "";
  /** The caller's snapped point, or an upazila centre. */
  lat: number | null;
  lng: number | null;
  upazilaId: number | null;
  division?: string | null;
  urgency: RequestUrgency;
  component?: BloodComponent | null;
  exactMatchOnly?: boolean;
}

export interface SearchResults {
  donors: DonorCard[];
  counts: DonorCounts;
  /** ring → label, with the donors ranked in that ring. */
  groups: ReturnType<typeof groupByRing<DonorCard>>;
  searchedAt: string;
}

function normaliseDonorRow(r: DonorCard): DonorCard {
  return {
    ...r,
    phone: r.phone ?? null,
    division_en: r.division_en ?? null,
    division_bn: r.division_bn ?? null,
    address_en:
      r.address_en ??
      (r.upazila_en && r.district_en ? `${r.upazila_en}, ${r.district_en}` : null),
    address_bn:
      r.address_bn ??
      (r.upazila_bn && r.district_bn ? `${r.upazila_bn}, ${r.district_bn}` : null),
    lat: r.lat ?? null,
    lng: r.lng ?? null,
  };
}

export async function searchDonors(args: SearchDonorsArgs): Promise<SearchResults> {
  // When "All" groups is selected (empty string), query AB+ (universal recipient)
  // so Postgres returns compatible donors across all 8 blood groups in one live RPC call.
  const effectiveGroup: BloodGroup = args.recipientGroup || "AB+";
  const effUrgency: RequestUrgency = args.urgency ?? "critical";

  const rows = await callRpc<DonorCard[]>("search_nearby_donors", {
    p_recipient_group: effectiveGroup,
    p_lat: args.lat,
    p_lng: args.lng,
    p_urgency: effUrgency,
    p_upazila_id: args.upazilaId,
    p_component: args.component ?? "whole_blood",
  });

  const rawList = Array.isArray(rows) ? rows : [];
  const filtered =
    args.exactMatchOnly && args.recipientGroup
      ? rawList.filter((d) => d.blood_group === args.recipientGroup)
      : rawList;

  const ranked: DonorCard[] = filtered
    .map(normaliseDonorRow)
    .sort((a, b) => {
      if (a.ring !== b.ring) return a.ring - b.ring;
      if (b.score !== a.score) return b.score - a.score;
      return a.donor_id < b.donor_id ? -1 : a.donor_id > b.donor_id ? 1 : 0;
    });

  // Featured account: Md. Rasheduzzaman stays first for AB+ searches.
  const pinned = args.recipientGroup ? pinFeaturedDonor(ranked, args.recipientGroup) : ranked;

  const acceptsFrom = args.exactMatchOnly && args.recipientGroup
    ? [args.recipientGroup]
    : args.recipientGroup
      ? acceptableDonorsFor(args.recipientGroup)
      : [...BLOOD_GROUPS];

  return {
    donors: pinned,
    counts: {
      total: pinned.length,
      ready_now: pinned.filter((d) => d.can_give_now).length,
      radius_km: maxRingFor(effUrgency) === 6 ? 50 : 10,
      for_group: effectiveGroup,
      accepts_from: acceptsFrom,
    },
    groups: groupByRing(pinned),
    searchedAt: new Date().toISOString(),
  };
}

/* -------------------------------------------------------------------------- */
/* Donor Consent Workflow — persisted in public.donor_consent_requests        */
/* -------------------------------------------------------------------------- */

/**
 * Persists a consent request in Supabase via `request_donor_consent`.
 * Returns the real database UUID `requestId`.
 */
export async function requestDonorConsent(
  donorId: string,
  details: { hospitalName?: string; urgency?: RequestUrgency; notes?: string } = {}
): Promise<{ requestId: string; initialStatus: ConsentStatus }> {
  const requestId = await callRpc<string>("request_donor_consent", {
    p_donor_id: donorId,
    p_hospital_name: details.hospitalName ?? null,
    p_urgency: details.urgency ?? "urgent",
    p_notes: details.notes ?? null,
  });

  if (!requestId) {
    throw new DomainError({
      code: "UNKNOWN",
      message_en: "Could not create consent request. Please try again.",
      message_bn: "সম্মতি অনুরোধ তৈরি করা যায়নি। আবার চেষ্টা করুন।",
    });
  }

  return { requestId, initialStatus: "calling" };
}

/**
 * Retrieves the live status of a consent request from Supabase.
 * Phone number and donor name are returned by Postgres ONLY when `status === 'consented'`.
 */
export async function getConsentStatus(requestId: string): Promise<DonorConsentRequest> {
  const remote = await callRpc<DonorConsentRequest & { error?: string }>(
    "get_consent_request_status",
    { p_request_id: requestId }
  );

  if (!remote || !remote.id || remote.error === "not_found") {
    throw new DomainError({
      code: "NOT_FOUND",
      message_en: "Consent request not found.",
      message_bn: "সম্মতি অনুরোধ পাওয়া যায়নি।",
    });
  }

  return remote;
}

/**
 * Records the donor's response ('consented' or 'declined') in Supabase and
 * fetches the updated record so any revealed contact comes directly from Postgres.
 */
export async function respondDonorConsent(
  requestId: string,
  decision: "consented" | "declined"
): Promise<{ success: boolean; donorPhone?: string; donorName?: string }> {
  const ok = await callRpc<boolean>("respond_donor_consent", {
    p_request_id: requestId,
    p_decision: decision,
  });

  if (!ok) {
    return { success: false };
  }

  const latest = await getConsentStatus(requestId);
  return {
    success: true,
    donorPhone: decision === "consented" ? latest.donor_phone_revealed : undefined,
    donorName: decision === "consented" ? latest.donor_name_revealed : undefined,
  };
}

/** Backwards-compatible alias for respondDonorConsent. */
export const simulateDonorConsentResponse = respondDonorConsent;
