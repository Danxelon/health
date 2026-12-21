/**
 * Profile API — the signed-in citizen's own settings.
 *
 * `fetchMyProfile` is the projection the Settings screen renders: contact
 * visibility, donor availability, masked PII, and a completeness score that
 * nudges the citizen toward a usable donor record. Contacts shown here are
 * already-unlocked recipients (`my_unlock_history`), never a searchable list.
 * In DEMO_MODE the same projection comes from a deterministic in-memory profile
 * and unlock log; writes mutate that in-memory record so the UI updates at once.
 */

import { DomainError } from "@/domain/types.ts";
import { DEMO_UNLOCK_RECORDS } from "@/api/requests.ts";
import { callRpc, DEMO_MODE, hasSupabaseAuthSession } from "@/lib/supabase.ts";

export type ContactVisibility = "on_accept" | "private_admin";

export interface ProfileSummary {
  user_id: string;
  display_name: string;
  blood_group: string | null;
  phone_masked: string | null;
  nid_last4: string | null;
  upazila_label: string | null;
  contact_visibility: ContactVisibility;
  completeness: number; // 0..100
  donor_status: string;
}

export interface UnlockHistoryItem {
  id: string;
  unlocked_at: string; // ISO
  requester_label: string;
}

async function requireSession(): Promise<void> {
  if (DEMO_MODE) return;
  if (!(await hasSupabaseAuthSession())) {
    throw new DomainError({
      code: "NOT_AUTHENTICATED",
      message_en: "Please log in to view your profile.",
      message_bn: "প্রোফাইল দেখতে অনুগ্রহ করে লগ ইন করুন।",
    });
  }
}

/* -------------------------------------------------------------------------- */
/* DEMO MODE — module-level state                                              */
/* -------------------------------------------------------------------------- */

function hoursAgoISO(hours: number): string {
  return new Date(Date.now() - hours * 3_600_000).toISOString();
}

/** Matches the demo requestor id in `api/requests.ts`, so both screens agree. */
const demoProfile: ProfileSummary = {
  user_id: "demo-user-citizen",
  display_name: "Md. Rasheduzzaman",
  blood_group: "AB+",
  phone_masked: "+8801712345699",
  nid_last4: "4591",
  upazila_label: "Savar, Dhaka",
  contact_visibility: "on_accept",
  completeness: 92,
  donor_status: "available",
};

const demoUnlockHistory: UnlockHistoryItem[] = [
  {
    id: "demo-profile-unlock-1",
    unlocked_at: hoursAgoISO(8),
    requester_label: "Kurmitola General Hospital",
  },
  {
    id: "demo-profile-unlock-2",
    unlocked_at: hoursAgoISO(52),
    requester_label: "Evercare Hospital",
  },
];

/* -------------------------------------------------------------------------- */
/* Profile                                                                    */
/* -------------------------------------------------------------------------- */

export async function fetchMyProfile(): Promise<ProfileSummary> {
  await requireSession();
  if (DEMO_MODE) return { ...demoProfile };
  return callRpc<ProfileSummary>("my_profile");
}

export async function setContactVisibility(v: ContactVisibility): Promise<void> {
  await requireSession();
  if (DEMO_MODE) {
    demoProfile.contact_visibility = v;
    return;
  }
  await callRpc<null>("set_contact_visibility", { p_visibility: v });
}

export async function setDonorAvailability(status: string): Promise<void> {
  await requireSession();
  if (DEMO_MODE) {
    demoProfile.donor_status = status;
    return;
  }
  await callRpc<null>("set_donor_availability", { p_status: status });
}

export async function fetchUnlockHistory(): Promise<UnlockHistoryItem[]> {
  await requireSession();
  if (DEMO_MODE) {
    // Unlocks performed on the tracking screen are recorded in `api/requests.ts`;
    // merge them with the profile's seeded history, newest first, no duplicates.
    const fromRequests: UnlockHistoryItem[] = DEMO_UNLOCK_RECORDS.map((record) => ({
      id: record.id,
      unlocked_at: record.unlocked_at,
      requester_label: record.requester_label,
    }));
    const seen = new Set<string>();
    return [...fromRequests, ...demoUnlockHistory]
      .filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      })
      .sort((a, b) => (a.unlocked_at < b.unlocked_at ? 1 : -1))
      .map((item) => ({ ...item }));
  }
  return callRpc<UnlockHistoryItem[]>("my_unlock_history");
}
