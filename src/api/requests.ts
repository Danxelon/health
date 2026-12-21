/**
 * Blood-request API — RPC-backed in production, in-memory in DEMO_MODE.
 *
 * The request lifecycle is RPC-only in the live build: creating, responding,
 * unlocking contact, confirming, and cancelling each go through a
 * security-definer function, so the client never holds row-owner powers it
 * should not have. In DEMO_MODE the same functions operate on deterministic
 * in-memory arrays, so every screen has realistic data and every mutation is
 * reflected immediately on the next read.
 */

import type {
  BloodComponent,
  BloodGroup,
  BloodRequest,
  RequestResponder,
  RequestUrgency,
  ResponseState,
} from "@/domain/types.ts";
import { DomainError } from "@/domain/types.ts";
import { expiresAtISO, nextEscalationStep } from "@/domain/requests.ts";
import { DEMO_DONORS, upazilaById } from "@/lib/demo-data.ts";
import { callRpc, DEMO_MODE, hasSupabaseAuthSession } from "@/lib/supabase.ts";

export interface RequestFormData {
  blood_group_needed: BloodGroup;
  component: BloodComponent;
  units_needed: number;
  urgency: RequestUrgency;
  hospital_name: string;
  hospital_contact?: string | null;
  needed_by?: string | null;
  reason?: string | null;
  upazila_id: number | null;
  patient_name?: string | null;
  address_text?: string | null;
  lat?: number | null;
  lng?: number | null;
  division?: string | null;
}

async function requireSession(): Promise<void> {
  if (DEMO_MODE) return;
  if (!(await hasSupabaseAuthSession())) {
    throw new DomainError({
      code: "NOT_AUTHENTICATED",
      message_en: "Please log in to manage blood requests.",
      message_bn: "রক্তের অনুরোধ করতে অনুগ্রহ করে লগ ইন করুন।",
    });
  }
}

/* -------------------------------------------------------------------------- */
/* DEMO MODE — module-level state                                              */
/* -------------------------------------------------------------------------- */

const DEMO_REQUESTOR_ID = "demo-user-citizen";

/** An unlock, as the profile screen records it. Shared with `api/profile.ts`. */
export interface DemoUnlockRecord {
  id: string;
  unlocked_at: string;
  requester_label: string;
}

function minutesAgoISO(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

interface DemoRequestSpec {
  id: string;
  blood_group_needed: BloodGroup;
  component: BloodComponent;
  units_needed: number;
  units_confirmed?: number;
  urgency: RequestUrgency;
  status: BloodRequest["status"];
  hospital_name: string;
  hospital_contact?: string | null;
  patient_name?: string | null;
  patient_name_bn?: string | null;
  patient_age?: number | null;
  reason?: string | null;
  needed_by?: string | null;
  upazila_id: number | null;
  created_at?: string;
  matched_donor_id?: string | null;
}

function buildDemoRequest(spec: DemoRequestSpec): BloodRequest {
  const upazila = upazilaById(spec.upazila_id);
  const createdAt = spec.created_at ?? minutesAgoISO(0);
  return {
    id: spec.id,
    requestor_id: DEMO_REQUESTOR_ID,
    patient_name: spec.patient_name ?? "Demo patient",
    patient_name_bn: spec.patient_name_bn ?? null,
    patient_age: spec.patient_age ?? 42,
    blood_group_needed: spec.blood_group_needed,
    component: spec.component,
    units_needed: spec.units_needed,
    units_confirmed: Math.min(spec.units_confirmed ?? 0, spec.units_needed),
    urgency: spec.urgency,
    status: spec.status,
    hospital_name: spec.hospital_name,
    hospital_contact: spec.hospital_contact ?? "+8802-0000-0000",
    reason: spec.reason ?? null,
    upazila_id: spec.upazila_id,
    needed_by: spec.needed_by ?? null,
    escalation_ring: spec.status === "matching" ? 1 : 0,
    created_at: createdAt,
    updated_at: createdAt,
    expires_at: expiresAtISO(spec.urgency, new Date(createdAt)),
    matched_donor_id: spec.matched_donor_id ?? null,
    lat: upazila?.lat ?? null,
    lng: upazila?.lng ?? null,
    division_en: upazila?.division_en ?? null,
    division_bn: upazila?.division_bn ?? null,
    district_en: upazila?.district_en ?? null,
    district_bn: upazila?.district_bn ?? null,
    upazila_en: upazila?.name_en ?? null,
    upazila_bn: upazila?.name_bn ?? null,
  };
}

/** Five seeded requests: critical/urgent/routine across five distinct states. */
const DEMO_REQUEST_SEEDS: readonly DemoRequestSpec[] = [
  {
    id: "demo-req-1",
    blood_group_needed: "O-",
    component: "whole_blood",
    units_needed: 2,
    units_confirmed: 1,
    urgency: "critical",
    status: "matching",
    hospital_name: "Dhaka Medical College Hospital",
    hospital_contact: "+8802-5566-1101",
    patient_name: "Sumaiya Akter",
    patient_name_bn: "সুমাইয়া আক্তার",
    patient_age: 31,
    reason: "Post-partum bleeding — two units needed tonight",
    needed_by: new Date(Date.now() + 12 * 3_600_000).toISOString().slice(0, 10),
    upazila_id: 149,
    created_at: minutesAgoISO(38),
    matched_donor_id: "demo-donor-0",
  },
  {
    id: "demo-req-2",
    blood_group_needed: "B+",
    component: "prbc",
    units_needed: 1,
    urgency: "urgent",
    status: "open",
    hospital_name: "Square Hospital",
    hospital_contact: "+8802-8871-4455",
    patient_name: "Md. Tanvir Hasan",
    patient_name_bn: "মোঃ তানভীর হাসান",
    patient_age: 47,
    reason: "Anaemia after surgery, transfusion tomorrow",
    needed_by: new Date(Date.now() + 36 * 3_600_000).toISOString().slice(0, 10),
    upazila_id: 147,
    created_at: minutesAgoISO(190),
  },
  {
    id: "demo-req-3",
    blood_group_needed: "A+",
    component: "whole_blood",
    units_needed: 2,
    units_confirmed: 2,
    urgency: "routine",
    status: "fulfilled",
    hospital_name: "Chattogram Medical College",
    hospital_contact: "+88031-610-220",
    patient_name: "Nusrat Jahan Begum",
    patient_name_bn: "নুসরাত জাহান বেগম",
    patient_age: 9,
    reason: "Scheduled thalassaemia transfusion",
    needed_by: new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10),
    upazila_id: 68,
    created_at: minutesAgoISO(4 * 24 * 60),
    matched_donor_id: "demo-donor-2",
  },
  {
    id: "demo-req-4",
    blood_group_needed: "AB+",
    component: "platelets",
    units_needed: 1,
    urgency: "urgent",
    status: "cancelled",
    hospital_name: "Rajshahi Medical College",
    hospital_contact: "+880721-775-010",
    patient_name: "Rashedul Islam",
    patient_name_bn: "রাশেদুল ইসলাম",
    patient_age: 58,
    reason: "Platelet count low before procedure",
    upazila_id: 377,
    created_at: minutesAgoISO(2 * 24 * 60),
  },
  {
    id: "demo-req-5",
    blood_group_needed: "O+",
    component: "whole_blood",
    units_needed: 3,
    urgency: "routine",
    status: "expired",
    hospital_name: "Khulna Medical College",
    hospital_contact: "+88041-720-440",
    patient_name: "Farhana Sultana",
    patient_name_bn: "ফারহানা সুলতানা",
    patient_age: 26,
    reason: "Planned surgery, blood bank arranged later",
    upazila_id: 297,
    created_at: minutesAgoISO(9 * 24 * 60),
  },
];

function makeDemoResponder(
  request: BloodRequest,
  donorIndex: number,
  state: ResponseState,
  minutesAgo: number
): RequestResponder {
  const donor = DEMO_DONORS[donorIndex % DEMO_DONORS.length]!;
  return {
    response_id: `demo-response-${request.id}-${donorIndex}`,
    donor_id: donor.donor_id,
    display_name: donor.display_name,
    display_name_bn: donor.display_name_bn ?? null,
    full_name: donor.full_name ?? null,
    full_name_bn: donor.full_name_bn ?? null,
    age: donor.age ?? null,
    date_of_birth: donor.date_of_birth ?? null,
    blood_group: donor.blood_group ?? null,
    state,
    invited_at: minutesAgoISO(minutesAgo),
    responded_at: state === "invited" ? null : minutesAgoISO(Math.max(0, minutesAgo - 5)),
    upazila_en: donor.upazila_en ?? null,
    upazila_bn: donor.upazila_bn ?? null,
    district_en: donor.district_en ?? null,
    district_bn: donor.district_bn ?? null,
    division_en: donor.division_en ?? null,
    division_bn: donor.division_bn ?? null,
    address_en: donor.address_en ?? null,
    address_bn: donor.address_bn ?? null,
    distance_km: donor.distance_km ?? null,
    lat: donor.lat ?? null,
    lng: donor.lng ?? null,
  };
}

interface DemoResponderSeed {
  donorIndex: number;
  state: ResponseState;
  minutesAgo: number;
}

/** The critical request has the full ladder: donated, accepted, invited, declined. */
const DEMO_RESPONDER_SEEDS: Record<string, readonly DemoResponderSeed[]> = {
  "demo-req-1": [
    { donorIndex: 0, state: "donated", minutesAgo: 30 },
    { donorIndex: 1, state: "accepted", minutesAgo: 25 },
    { donorIndex: 2, state: "invited", minutesAgo: 20 },
    { donorIndex: 3, state: "invited", minutesAgo: 12 },
    { donorIndex: 4, state: "declined", minutesAgo: 18 },
  ],
  "demo-req-2": [
    { donorIndex: 5, state: "invited", minutesAgo: 90 },
    { donorIndex: 6, state: "invited", minutesAgo: 45 },
    { donorIndex: 7, state: "declined", minutesAgo: 120 },
  ],
  "demo-req-3": [
    { donorIndex: 8, state: "donated", minutesAgo: 4 * 24 * 60 - 30 },
    { donorIndex: 9, state: "donated", minutesAgo: 4 * 24 * 60 - 60 },
    { donorIndex: 10, state: "declined", minutesAgo: 4 * 24 * 60 - 90 },
  ],
  "demo-req-4": [
    { donorIndex: 11, state: "cancelled", minutesAgo: 2 * 24 * 60 - 20 },
    { donorIndex: 12, state: "declined", minutesAgo: 2 * 24 * 60 - 40 },
  ],
  "demo-req-5": [{ donorIndex: 13, state: "invited", minutesAgo: 9 * 24 * 60 - 15 }],
};

const demoRequests: BloodRequest[] = DEMO_REQUEST_SEEDS.map(buildDemoRequest);

const demoResponders = new Map<string, RequestResponder[]>(
  demoRequests.map((request): [string, RequestResponder[]] => [
    request.id,
    (DEMO_RESPONDER_SEEDS[request.id] ?? []).map((seed) =>
      makeDemoResponder(request, seed.donorIndex, seed.state, seed.minutesAgo)
    ),
  ])
);

const demoUnlocks = new Map<string, UnlockResult>();

export const DEMO_UNLOCK_RECORDS: DemoUnlockRecord[] = [
  {
    id: "demo-unlock-seed-1",
    unlocked_at: minutesAgoISO(2 * 24 * 60),
    requester_label: "Dhaka Medical College Hospital",
  },
  {
    id: "demo-unlock-seed-2",
    unlocked_at: minutesAgoISO(6 * 24 * 60),
    requester_label: "Square Hospital",
  },
];

let demoRequestSeq = 100;

/** Reads never invent things silently: an unknown id becomes a live demo request. */
function ensureDemoRequest(requestId: string): BloodRequest {
  const existing = demoRequests.find((request) => request.id === requestId);
  if (existing) return existing;
  const fallback = demoRequests[0]!;
  const created = buildDemoRequest({
    id: requestId,
    blood_group_needed: fallback.blood_group_needed,
    component: fallback.component,
    units_needed: fallback.units_needed,
    urgency: fallback.urgency,
    status: "open",
    hospital_name: fallback.hospital_name ?? "Demo hospital",
    patient_name: fallback.patient_name ?? "Demo patient",
    upazila_id: fallback.upazila_id,
  });
  demoRequests.unshift(created);
  demoResponders.set(created.id, [
    makeDemoResponder(created, 6, "invited", 5),
    makeDemoResponder(created, 7, "invited", 2),
  ]);
  return created;
}

function closedStep(): RequestTracking["next_step"] {
  return {
    ring: "closed",
    label_en: "This request is closed",
    label_bn: "এই অনুরোধ বন্ধ হয়েছে",
    radius_km: null,
    at_minutes: null,
    done: true,
  };
}

function buildDemoTracking(request: BloodRequest): RequestTracking {
  const responders = (demoResponders.get(request.id) ?? []).map((responder) => ({ ...responder }));
  const counts = {
    invited: responders.filter((r) => r.state === "invited").length,
    accepted: responders.filter((r) => r.state === "accepted").length,
    declined: responders.filter((r) => r.state === "declined").length,
    confirmed: responders.filter((r) => r.state === "donated").length,
  };
  const isClosed = request.status === "fulfilled" || request.status === "cancelled" || request.status === "expired";
  return {
    request: { ...request },
    counts,
    responders,
    next_step: isClosed ? closedStep() : nextEscalationStep(request.urgency, request.created_at),
  };
}

/* -------------------------------------------------------------------------- */
/* The API                                                                     */
/* -------------------------------------------------------------------------- */

export async function createBloodRequest(input: RequestFormData): Promise<BloodRequest> {
  await requireSession();
  if (DEMO_MODE) {
    const created = buildDemoRequest({
      id: `demo-req-user-${demoRequestSeq++}`,
      blood_group_needed: input.blood_group_needed,
      component: input.component,
      units_needed: input.units_needed,
      units_confirmed: 0,
      urgency: input.urgency,
      status: "open",
      hospital_name: input.hospital_name,
      hospital_contact: input.hospital_contact ?? null,
      patient_name: input.patient_name ?? null,
      patient_name_bn: null,
      reason: input.reason ?? null,
      needed_by: input.needed_by ?? null,
      upazila_id: input.upazila_id,
      created_at: new Date().toISOString(),
    });
    demoRequests.unshift(created);
    demoResponders.set(created.id, [
      makeDemoResponder(created, 8, "invited", 3),
      makeDemoResponder(created, 9, "invited", 1),
    ]);
    return { ...created };
  }
  return callRpc<BloodRequest>("create_blood_request", {
    p_blood_group_needed: input.blood_group_needed,
    p_component: input.component,
    p_units_needed: input.units_needed,
    p_urgency: input.urgency,
    p_hospital_name: input.hospital_name,
    p_hospital_contact: input.hospital_contact ?? null,
    p_needed_by: input.needed_by ?? null,
    p_reason: input.reason ?? null,
    p_upazila_id: input.upazila_id,
    p_patient_name: input.patient_name ?? null,
    p_address_text: input.address_text ?? null,
    p_lat: input.lat ?? null,
    p_lng: input.lng ?? null,
  });
}

export interface RequestTracking {
  request: BloodRequest;
  counts: { invited: number; accepted: number; declined: number; confirmed: number };
  responders: RequestResponder[];
  next_step: {
    ring: string;
    label_en: string;
    label_bn: string;
    radius_km: number | null;
    at_minutes: number | null;
    done: boolean;
  };
}

export async function fetchRequestTracking(requestId: string): Promise<RequestTracking> {
  await requireSession();
  if (DEMO_MODE) return buildDemoTracking(ensureDemoRequest(requestId));
  return callRpc<RequestTracking>("request_tracking", { p_request_id: requestId });
}

export async function fetchMyRequests(): Promise<BloodRequest[]> {
  await requireSession();
  if (DEMO_MODE) return demoRequests.map((request) => ({ ...request }));
  return callRpc<BloodRequest[]>("my_blood_requests");
}

export interface UnlockResult {
  mode: "accepted" | "requestor" | "admin_relay";
  phone: string | null;
  name: string | null;
  message_bn: string;
  message_en: string;
  courtesy_bn?: string | null;
  courtesy_en?: string | null;
}

export async function unlockDonorContact(
  requestId: string,
  donorId: string
): Promise<UnlockResult> {
  await requireSession();
  if (DEMO_MODE) {
    const key = `${requestId}:${donorId}`;
    const existing = demoUnlocks.get(key);
    if (existing) return { ...existing };
    const donor = DEMO_DONORS.find((item) => item.donor_id === donorId);
    const request = demoRequests.find((item) => item.id === requestId);
    const result: UnlockResult = {
      mode: "accepted",
      phone: donor?._phone ?? "+8801712345678",
      name: donor?.full_name ?? "Demo donor",
      message_en: "Contact unlocked. Please call politely and mention Medilink.",
      message_bn: "যোগাযোগের তথ্য খোলা হয়েছে। অনুগ্রহ করে ভদ্রতার সাথে কল করুন এবং মেডিলিংকের কথা বলুন।",
      courtesy_bn: "রক্তদাতা স্বেচ্ছায় সময় দিয়েছেন — অপ্রয়োজনীয় কল এড়িয়ে চলুন।",
      courtesy_en: "The donor volunteered their time — please avoid unnecessary calls.",
    };
    demoUnlocks.set(key, result);
    DEMO_UNLOCK_RECORDS.push({
      id: `demo-unlock-${key}`,
      unlocked_at: new Date().toISOString(),
      requester_label: request?.hospital_name ?? "Emergency blood request",
    });
    return { ...result };
  }
  return callRpc<UnlockResult>("unlock_donor_contact", {
    p_request_id: requestId,
    p_donor_id: donorId,
  });
}

export async function respondToRequest(
  requestId: string,
  response: "accepted" | "declined",
  note?: string | null
): Promise<void> {
  await requireSession();
  if (DEMO_MODE) {
    const request = ensureDemoRequest(requestId);
    const responders = demoResponders.get(requestId) ?? [];
    const target = responders.find((r) => r.state === "invited") ?? responders[0];
    const now = new Date().toISOString();
    if (target) {
      target.state = response;
      target.responded_at = now;
    } else {
      demoResponders.set(requestId, [makeDemoResponder(request, 0, response, 0)]);
    }
    if (response === "accepted" && request.status === "open") {
      request.status = "matching";
    }
    request.updated_at = now;
    return;
  }
  await callRpc("respond_to_request", {
    p_request_id: requestId,
    p_response: response,
    p_note: note ?? null,
  });
}

export async function confirmDonation(responseId: string, units: number): Promise<void> {
  await requireSession();
  if (DEMO_MODE) {
    const now = new Date().toISOString();
    for (const [requestId, responders] of demoResponders.entries()) {
      const target = responders.find((responder) => responder.response_id === responseId);
      if (!target) continue;
      target.state = "donated";
      target.responded_at = target.responded_at ?? now;
      const request = demoRequests.find((item) => item.id === requestId);
      if (!request) return;
      request.units_confirmed = Math.min(
        request.units_needed,
        request.units_confirmed + Math.max(1, Math.floor(units))
      );
      request.status = request.units_confirmed >= request.units_needed ? "fulfilled" : "matching";
      request.matched_donor_id = request.matched_donor_id ?? target.donor_id;
      request.updated_at = now;
      return;
    }
    return;
  }
  await callRpc("confirm_donation", { p_response_id: responseId, p_units: units });
}

export async function cancelBloodRequest(requestId: string): Promise<void> {
  await requireSession();
  if (DEMO_MODE) {
    const request = demoRequests.find((item) => item.id === requestId);
    if (!request) return;
    request.status = "cancelled";
    request.updated_at = new Date().toISOString();
    for (const responder of demoResponders.get(requestId) ?? []) {
      if (responder.state === "invited" || responder.state === "accepted") {
        responder.state = "cancelled";
      }
    }
    return;
  }
  await callRpc("cancel_blood_request", { p_request_id: requestId });
}
