/**
 * Telemedicine API.
 *
 * Live mode: consultations are backed by RPCs. Without a signed-in session the
 * calls throw NOT_AUTHENTICATED.
 *
 * Demo mode: returns realistic in-memory consultations/messages and applies
 * mutations locally so the UI can show the result without a backend.
 */

import type { Consultation, ConsultationMessage, DoctorCard } from "@/domain/types.ts";
import { DomainError } from "@/domain/types.ts";
import { DEMO_DOCTORS } from "@/lib/demo-data.ts";
import { callRpc, DEMO_MODE, hasSupabaseAuthSession } from "@/lib/supabase.ts";

export interface ConsultationRequestInput {
  doctor_id: string;
  symptom_summary: string;
  scheduled_at: string | null;
}

export interface ConsultationThread {
  consultation: Consultation;
  messages: ConsultationMessage[];
  doctor: DoctorCard | null;
}

const DEMO_PATIENT_ID = "demo-user-1";

function nowIso(): string {
  return new Date().toISOString();
}

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

function cloneConsultation(consultation: Consultation): Consultation {
  return { ...consultation };
}

function cloneMessage(message: ConsultationMessage): ConsultationMessage {
  return { ...message };
}

function cloneDoctor(doctor: DoctorCard): DoctorCard {
  return {
    ...doctor,
    languages: doctor.languages ? [...doctor.languages] : null,
  };
}

function findDemoDoctor(doctorId: string): DoctorCard | null {
  const doctor = DEMO_DOCTORS.find((item) => item.user_id === doctorId);
  return doctor ? cloneDoctor(doctor) : null;
}

let demoConsultationSeq = 3;
let demoMessageSeq = 8;

const demoConsultations: Consultation[] = [
  {
    id: "demo-consultation-1",
    patient_id: DEMO_PATIENT_ID,
    doctor_id: "demo-doctor-0",
    status: "in_progress",
    symptom_summary:
      "Chest tightness and mild shortness of breath for 2 days, especially when climbing stairs. No fever.",
    scheduled_at: minutesAgo(30),
    fee: 0,
    prescription: null,
    created_at: minutesAgo(180),
    updated_at: minutesAgo(5),
  },
  {
    id: "demo-consultation-2",
    patient_id: DEMO_PATIENT_ID,
    doctor_id: "demo-doctor-3",
    status: "requested",
    symptom_summary:
      "Pregnancy follow-up: mild lower abdominal discomfort and headache since yesterday. Need advice on warning signs.",
    scheduled_at: hoursFromNow(20),
    fee: 0,
    prescription: null,
    created_at: minutesAgo(90),
    updated_at: minutesAgo(90),
  },
  {
    id: "demo-consultation-3",
    patient_id: DEMO_PATIENT_ID,
    doctor_id: "demo-doctor-2",
    status: "completed",
    symptom_summary:
      "Dengue recovery follow-up. Fever is gone but weakness remains. Asking about diet and when to repeat CBC.",
    scheduled_at: minutesAgo(60 * 24 * 2),
    fee: 0,
    prescription:
      "Rest, oral fluids, and normal light meals. Repeat CBC if weakness worsens or bleeding symptoms appear. Avoid NSAIDs; paracetamol only if needed.",
    created_at: minutesAgo(60 * 24 * 3),
    updated_at: minutesAgo(60 * 24),
  },
];

const demoConsultationMessages: ConsultationMessage[] = [
  {
    id: "demo-msg-1",
    consultation_id: "demo-consultation-1",
    sender_id: DEMO_PATIENT_ID,
    body: "Hello doctor. I have chest tightness and feel short of breath when I climb stairs.",
    created_at: minutesAgo(170),
    read_at: minutesAgo(160),
  },
  {
    id: "demo-msg-2",
    consultation_id: "demo-consultation-1",
    sender_id: "demo-doctor-0",
    body: "I understand. When did this start, and do you have fever, cough, or known high blood pressure?",
    created_at: minutesAgo(160),
    read_at: minutesAgo(150),
  },
  {
    id: "demo-msg-3",
    consultation_id: "demo-consultation-1",
    sender_id: DEMO_PATIENT_ID,
    body: "It started two days ago. No fever or cough. My blood pressure was 145/95 this morning.",
    created_at: minutesAgo(150),
    read_at: minutesAgo(140),
  },
  {
    id: "demo-msg-4",
    consultation_id: "demo-consultation-1",
    sender_id: "demo-doctor-0",
    body: "Please rest now and avoid exertion. If pain becomes severe, spreads to arm/jaw, or breathing worsens, go to emergency immediately. I can guide you on next tests here.",
    created_at: minutesAgo(140),
    read_at: minutesAgo(5),
  },
  {
    id: "demo-msg-5",
    consultation_id: "demo-consultation-2",
    sender_id: DEMO_PATIENT_ID,
    body: "I am 28 weeks pregnant and have mild lower abdominal discomfort with headache. Should I come in today?",
    created_at: minutesAgo(85),
    read_at: null,
  },
  {
    id: "demo-msg-6",
    consultation_id: "demo-consultation-3",
    sender_id: DEMO_PATIENT_ID,
    body: "My dengue fever has settled, but I still feel weak. What should I eat and when should I repeat CBC?",
    created_at: minutesAgo(60 * 24 * 2 + 20),
    read_at: minutesAgo(60 * 24 * 2 + 10),
  },
  {
    id: "demo-msg-7",
    consultation_id: "demo-consultation-3",
    sender_id: "demo-doctor-2",
    body: "Weakness can last a few days after dengue. Take fluids, soft home food, and adequate sleep. Repeat CBC if symptoms worsen or your previous platelet count was low.",
    created_at: minutesAgo(60 * 24 * 2 + 10),
    read_at: minutesAgo(60 * 24 * 2),
  },
  {
    id: "demo-msg-8",
    consultation_id: "demo-consultation-3",
    sender_id: DEMO_PATIENT_ID,
    body: "Thank you, doctor. I will follow this and watch for warning signs.",
    created_at: minutesAgo(60 * 24 * 2),
    read_at: minutesAgo(60 * 24),
  },
];

function sortConsultationsForList(items: Consultation[]): Consultation[] {
  return [...items].sort((a, b) => {
    const aTime = a.scheduled_at ?? a.updated_at ?? a.created_at;
    const bTime = b.scheduled_at ?? b.updated_at ?? b.created_at;
    return new Date(bTime).getTime() - new Date(aTime).getTime();
  });
}

function getDemoConsultation(id: string): Consultation | null {
  return demoConsultations.find((item) => item.id === id) ?? null;
}

async function requireSession(): Promise<void> {
  if (DEMO_MODE) {
    return;
  }
  if (!(await hasSupabaseAuthSession())) {
    throw new DomainError({
      code: "NOT_AUTHENTICATED",
      message_en: "Please log in to use consultations.",
      message_bn: "পরামর্শ সেবা ব্যবহার করতে অনুগ্রহ করে লগ ইন করুন।",
    });
  }
}

export async function requestConsultation(
  input: ConsultationRequestInput
): Promise<Consultation> {
  await requireSession();
  if (DEMO_MODE) {
    const now = nowIso();
    demoConsultationSeq += 1;
    const consultation: Consultation = {
      id: `demo-consultation-${demoConsultationSeq}`,
      patient_id: DEMO_PATIENT_ID,
      doctor_id: input.doctor_id,
      status: "requested",
      symptom_summary: input.symptom_summary.trim(),
      scheduled_at: input.scheduled_at,
      fee: 0,
      prescription: null,
      created_at: now,
      updated_at: now,
    };
    demoConsultations.unshift(consultation);
    demoMessageSeq += 1;
    demoConsultationMessages.push({
      id: `demo-msg-${demoMessageSeq}`,
      consultation_id: consultation.id,
      sender_id: DEMO_PATIENT_ID,
      body: consultation.symptom_summary ?? "Consultation requested.",
      created_at: now,
      read_at: null,
    });
    return cloneConsultation(consultation);
  }
  return callRpc<Consultation>("request_consultation", {
    p_doctor_id: input.doctor_id,
    p_symptom_summary: input.symptom_summary,
    p_scheduled_at: input.scheduled_at,
  });
}

export async function fetchMyConsultations(): Promise<Consultation[]> {
  await requireSession();
  if (DEMO_MODE) {
    return sortConsultationsForList(demoConsultations).map(cloneConsultation);
  }
  return callRpc<Consultation[]>("my_consultations");
}

export async function fetchConsultation(id: string): Promise<ConsultationThread | null> {
  await requireSession();
  if (DEMO_MODE) {
    const consultation = getDemoConsultation(id);
    if (!consultation) return null;
    const messages = demoConsultationMessages
      .filter((message) => message.consultation_id === id)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .map(cloneMessage);
    return {
      consultation: cloneConsultation(consultation),
      messages,
      doctor: findDemoDoctor(consultation.doctor_id),
    };
  }
  return callRpc<ConsultationThread | null>("consultation_thread", { p_id: id });
}

export async function sendConsultationMessage(
  id: string,
  body: string
): Promise<ConsultationMessage> {
  await requireSession();
  if (DEMO_MODE) {
    const consultation = getDemoConsultation(id);
    if (!consultation) {
      throw new DomainError({
        code: "NOT_FOUND",
        message_en: "Consultation not found.",
        message_bn: "পরামর্শ সেশনটি পাওয়া যায়নি।",
      });
    }
    const now = nowIso();
    demoMessageSeq += 1;
    const message: ConsultationMessage = {
      id: `demo-msg-${demoMessageSeq}`,
      consultation_id: id,
      sender_id: DEMO_PATIENT_ID,
      body: body.trim(),
      created_at: now,
      read_at: null,
    };
    demoConsultationMessages.push(message);
    consultation.updated_at = now;
    if (consultation.status === "requested" || consultation.status === "accepted") {
      consultation.status = "in_progress";
    }
    return cloneMessage(message);
  }
  return callRpc<ConsultationMessage>("send_consultation_message", {
    p_consultation_id: id,
    p_body: body,
  });
}

export async function respondConsultation(
  id: string,
  decision: "accepted" | "declined",
  scheduledAt?: string | null
): Promise<void> {
  await requireSession();
  if (DEMO_MODE) {
    const consultation = getDemoConsultation(id);
    if (!consultation) {
      throw new DomainError({
        code: "NOT_FOUND",
        message_en: "Consultation not found.",
        message_bn: "পরামর্শ সেশনটি পাওয়া যায়নি।",
      });
    }
    consultation.status = decision;
    if (scheduledAt !== undefined) {
      consultation.scheduled_at = scheduledAt;
    }
    consultation.updated_at = nowIso();
    return;
  }
  await callRpc("respond_consultation", {
    p_id: id,
    p_decision: decision,
    p_scheduled_at: scheduledAt ?? null,
  });
}
