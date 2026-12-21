/**
 * Complaints API.
 *
 * Live mode: every complaint is filed through the `file_complaint` RPC (ticket
 * number + SLA deadline), and the complainant reads their own queue back via
 * `my_complaints`. Without a signed-in session the calls throw NOT_AUTHENTICATED.
 *
 * Demo mode: returns realistic in-memory complaints and records mutations locally
 * so the UI can show the result without a backend.
 */

import type { Complaint } from "@/domain/types.ts";
import { callRpc, DEMO_MODE, hasSupabaseAuthSession } from "@/lib/supabase.ts";
import { DomainError } from "@/domain/types.ts";

export type { Complaint };

/** SLA in hours by severity — 1 is most urgent. Mirrors `file_complaint`. */
export const COMPLAINT_SLA_HOURS: Record<1 | 2 | 3, number> = { 1: 24, 2: 72, 3: 168 };

export interface ComplaintInput {
  target_type: Complaint["target_type"];
  target_id: string | null;
  subject: string;
  description: string;
  severity: 1 | 2 | 3;
}

function isoHoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

function makeTicketNo(sequence: number): string {
  const year = new Date().getFullYear();
  return `JR-${year}-${String(sequence).padStart(4, "0")}`;
}

const DEMO_COMPLAINANT_ID = "demo-user-1";

let demoComplaintSeq = 1003;
const demoComplaints: Complaint[] = [
  {
    id: "demo-complaint-1",
    complainant_id: DEMO_COMPLAINANT_ID,
    target_type: "doctor",
    target_id: "demo-doctor-2",
    subject: "Doctor did not join the scheduled consultation",
    description:
      "I booked a consultation for my father's fever follow-up, but the doctor did not respond at the scheduled time. I waited 25 minutes and had to seek help elsewhere.",
    severity: 2,
    status: "in_review",
    ticket_no: "JR-2026-1001",
    resolution: null,
    sla_due_at: isoHoursFromNow(COMPLAINT_SLA_HOURS[2] - 18),
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "demo-complaint-2",
    complainant_id: DEMO_COMPLAINANT_ID,
    target_type: "blood_bank",
    target_id: "bb-3",
    subject: "Blood bank stock information was outdated",
    description:
      "The app showed O+ available at Quantum Blood Bank, but when I arrived they said there was no O+ stock. This caused a dangerous delay for my patient.",
    severity: 1,
    status: "open",
    ticket_no: "JR-2026-1002",
    resolution: null,
    sla_due_at: isoHoursFromNow(COMPLAINT_SLA_HOURS[1] - 4),
    created_at: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "demo-complaint-3",
    complainant_id: DEMO_COMPLAINANT_ID,
    target_type: "platform",
    target_id: null,
    subject: "Profile phone number could not be updated",
    description:
      "I changed my phone number recently and tried to update it in my profile. The form accepted the number but the old number still appears after refresh.",
    severity: 3,
    status: "resolved",
    ticket_no: "JR-2026-1003",
    resolution:
      "The profile sync issue was identified and fixed. Please update your phone number again; the new value will now persist correctly.",
    sla_due_at: isoHoursFromNow(24),
    created_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

async function requireSession(): Promise<void> {
  if (DEMO_MODE) {
    return;
  }
  if (!(await hasSupabaseAuthSession())) {
    throw new DomainError({
      code: "NOT_AUTHENTICATED",
      message_en: "Please log in to file or view complaints.",
      message_bn: "অভিযোগ করতে বা দেখতে অনুগ্রহ করে লগ ইন করুন।",
    });
  }
}

export async function fileComplaint(input: ComplaintInput): Promise<Complaint> {
  await requireSession();
  if (DEMO_MODE) {
    const now = new Date().toISOString();
    demoComplaintSeq += 1;
    const complaint: Complaint = {
      id: `demo-complaint-${demoComplaintSeq}`,
      complainant_id: DEMO_COMPLAINANT_ID,
      target_type: input.target_type,
      target_id: input.target_id,
      subject: input.subject.trim(),
      description: input.description.trim(),
      severity: input.severity,
      status: "open",
      ticket_no: makeTicketNo(demoComplaintSeq),
      resolution: null,
      sla_due_at: isoHoursFromNow(COMPLAINT_SLA_HOURS[input.severity]),
      created_at: now,
      updated_at: now,
    };
    demoComplaints.unshift(complaint);
    return complaint;
  }
  return callRpc<Complaint>("file_complaint", {
    p_target_type: input.target_type,
    p_target_id: input.target_id,
    p_subject: input.subject,
    p_description: input.description,
    p_severity: input.severity,
  });
}

export async function fetchMyComplaints(): Promise<Complaint[]> {
  await requireSession();
  if (DEMO_MODE) {
    return demoComplaints.map((complaint) => ({ ...complaint }));
  }
  return callRpc<Complaint[]>("my_complaints");
}
