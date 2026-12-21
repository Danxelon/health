/**
 * Admin data — source for the Admin Control Center.
 *
 * Live: every function reads a real Supabase table and maps rows onto the
 * Admin.tsx view-models, throwing on transport/RLS errors so the caller can
 * react to a failed load.
 *
 * Demo: rows are built from the bundled deterministic demo dataset (and the
 * shared in-memory article/bulletin stores), so every queue is non-empty even
 * with no backend configured.
 */

import { demoArticleSnapshot } from "@/api/articles.ts";
import { demoNationalUpdatesSnapshot } from "@/api/health-updates.ts";
import { DEMO_DOCTORS } from "@/lib/demo-data.ts";
import { DEMO_MODE, supabase } from "@/lib/supabase.ts";

export interface AdminDoctorRow {
  id: string;
  name: string;
  nameBn: string;
  bmdc: string;
  specialty: string;
  specialtyBn: string;
  degrees: string;
  hospital: string;
  experience: number;
  phone: string;
  appliedAt: string;
  appliedAtBn?: string;
  status: "pending" | "verified" | "rejected";
  dateOfBirth: string;
  age: number;
}

export interface AdminUpdateRow {
  id: string;
  title: string;
  titleBn: string;
  body: string;
  bodyBn: string;
  kind: "alert" | "campaign" | "notice";
  source: string;
  effectiveFrom: string;
  effectiveFromBn?: string;
  expiresAt: string;
}

export interface AdminArticleRow {
  id: string;
  title: string;
  titleBn: string;
  excerpt?: string;
  excerptBn?: string;
  doctorName: string;
  doctorNameBn?: string;
  bmdc: string;
  specialty: string;
  specialtyBn?: string;
  publishedAt: string;
  publishedAtBn?: string;
  views: number;
  status: "published" | "flagged";
}

export interface AdminComplaintRow {
  id: string;
  ticketNo: string;
  subject: string;
  subjectBn: string;
  targetType: "doctor" | "donor" | "blood_bank" | "platform";
  targetName: string;
  severity: 1 | 2 | 3;
  status: "open" | "in_review" | "resolved";
  slaClock: string;
  slaClockBn?: string;
  slaClockEn?: string;
  slaHours: number;
  submittedBy: string;
  submittedAt: string;
  submittedAtBn?: string;
  description: string;
  descriptionBn?: string;
}

function toNum(v: unknown, fallback: number): number {
  const n = typeof v === "string" ? Number(v) : (v as number);
  return Number.isFinite(n) ? (n as number) : fallback;
}

function fmtDate(v: unknown): string {
  if (!v) return "";
  try {
    return new Date(v as string).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(v);
  }
}

function fmtDateBn(v: unknown): string {
  if (!v) return "";
  try {
    return new Date(v as string).toLocaleDateString("bn-BD", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(v);
  }
}

/** Realistic complaint queue for the no-backend demo (no complaints seed exists). */
const DEMO_ADMIN_COMPLAINTS: readonly AdminComplaintRow[] = (() => {
  const ago = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString();
  const due = (hours: number): string => new Date(Date.now() + hours * 3_600_000).toISOString();
  return [
    {
      id: "demo-cmp-1",
      ticketNo: "JR-DEMO01",
      subject: "Scheduled consultation was not honoured",
      subjectBn: "নির্ধারিত পরামর্শে ডাক্তার উপস্থিত ছিলেন না",
      targetType: "doctor",
      targetName: DEMO_DOCTORS[0]?.full_name ?? "Dr. Mohammad Abdur Rahman",
      severity: 2,
      status: "open",
      slaClock: fmtDate(due(48)),
      slaClockBn: fmtDateBn(due(48)),
      slaClockEn: fmtDate(due(48)),
      slaHours: 72,
      submittedBy: "Demo citizen",
      submittedAt: fmtDate(ago(6)),
      submittedAtBn: fmtDateBn(ago(6)),
      description: "Appointment was confirmed, but the doctor did not join the consultation call.",
      descriptionBn: "অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছিল, কিন্তু ডাক্তার পরামর্শ কলে যোগ দেননি।",
    },
    {
      id: "demo-cmp-2",
      ticketNo: "JR-DEMO02",
      subject: "Blood bank phone number not answering",
      subjectBn: "ব্লাড ব্যাংকের ফোন নম্বরে কেউ উত্তর দিচ্ছেন না",
      targetType: "blood_bank",
      targetName: "Sandhani Blood Bank",
      severity: 1,
      status: "in_review",
      slaClock: fmtDate(due(12)),
      slaClockBn: fmtDateBn(due(12)),
      slaClockEn: fmtDate(due(12)),
      slaHours: 24,
      submittedBy: "Demo citizen",
      submittedAt: fmtDate(ago(11)),
      submittedAtBn: fmtDateBn(ago(11)),
      description: "Urgent O- request; the listed blood bank contact was unreachable for hours.",
      descriptionBn: "জরুরি O- রক্তের অনুরোধ; ব্লাড ব্যাংকের নম্বরে ঘণ্টার পর ঘণ্টা কেউ উত্তর দেননি।",
    },
    {
      id: "demo-cmp-3",
      ticketNo: "JR-DEMO03",
      subject: "Article contains an outdated dosage note",
      subjectBn: "প্রবন্ধে পুরনো ডোজ তথ্য রয়েছে",
      targetType: "platform",
      targetName: "Article moderation",
      severity: 3,
      status: "resolved",
      slaClock: fmtDate(due(120)),
      slaClockBn: fmtDateBn(due(120)),
      slaClockEn: fmtDate(due(120)),
      slaHours: 168,
      submittedBy: "Demo reviewer",
      submittedAt: fmtDate(ago(52)),
      submittedAtBn: fmtDateBn(ago(52)),
      description: "Reported a stale dosage line; editorial team corrected the article.",
      descriptionBn: "পুরনো ডোজের তথ্য রিপোর্ট করা হয়; সম্পাদকীয় দল প্রবন্ধটি সংশোধন করেছে।",
    },
    {
      id: "demo-cmp-4",
      ticketNo: "JR-DEMO04",
      subject: "Donor profile marked unavailable incorrectly",
      subjectBn: "দাতার প্রোফাইল ভুল করে অনুপলব্ধ দেখানো হচ্ছে",
      targetType: "donor",
      targetName: "Demo donor",
      severity: 2,
      status: "open",
      slaClock: fmtDate(due(60)),
      slaClockBn: fmtDateBn(due(60)),
      slaClockEn: fmtDate(due(60)),
      slaHours: 72,
      submittedBy: "Demo citizen",
      submittedAt: fmtDate(ago(3)),
      submittedAtBn: fmtDateBn(ago(3)),
      description: "A verified donor appears unavailable even after updating their status.",
      descriptionBn: "স্ট্যাটাস আপডেটের পরেও একজন যাচাইকৃত দাতা অনুপলব্ধ দেখাচ্ছেন।",
    },
  ];
})();

/** Doctors queue: doctors + bilingual profile names + specialty names. */
export async function fetchAdminDoctors(): Promise<{
  pending: AdminDoctorRow[];
  verified: AdminDoctorRow[];
}> {
  if (DEMO_MODE) {
    const rows: AdminDoctorRow[] = DEMO_DOCTORS.map((d, i) => {
      const status: AdminDoctorRow["status"] =
        i < 2 ? "pending" : i === 2 ? "rejected" : i % 11 === 0 ? "pending" : "verified";
      const appliedAt = new Date(Date.now() - ((i % 30) + 1) * 86_400_000).toISOString();
      return {
        id: d.user_id,
        name: d.full_name,
        nameBn: d.full_name_bn,
        bmdc: d.bmdc_reg_no ?? "BMDC-pending",
        specialty: d.specialty_en ?? "General Medicine",
        specialtyBn: d.specialty_bn ?? "সাধারণ মেডিসিন",
        degrees: d.degrees ?? "MBBS",
        hospital: d.practice_address ?? "",
        experience: d.experience_years ?? 0,
        phone: d.phone ?? "",
        appliedAt: fmtDate(appliedAt),
        appliedAtBn: fmtDateBn(appliedAt),
        status,
        dateOfBirth: d.date_of_birth,
        age: d.age,
      };
    });
    return {
      pending: rows.filter((d) => d.status !== "verified"),
      verified: rows.filter((d) => d.status === "verified"),
    };
  }

  if (!supabase) throw new Error("no-backend");
  const { data, error } = await supabase
    .from("doctors")
    .select(
      "user_id,bmdc_reg_no,degrees,experience_years,practice_address,verification,created_at,verified_at,profiles!inner(full_name,full_name_bn,phone,date_of_birth,age),specialties(name_en,name_bn)"
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  const rows = (data ?? []) as unknown as Array<Record<string, unknown>>;
  const map = (r: Record<string, unknown>): AdminDoctorRow => {
    const p = (r["profiles"] ?? {}) as Record<string, unknown>;
    const s = (r["specialties"] ?? {}) as Record<string, unknown>;
    const verification = String(r["verification"] ?? "pending");
    const degrees = Array.isArray(r["degrees"])
      ? (r["degrees"] as string[]).join(", ")
      : String(r["degrees"] ?? "");
    const dob = String(p["date_of_birth"] ?? "1990-01-01");
    return {
      id: String(r["user_id"] ?? ""),
      name: String(p["full_name"] ?? "Doctor"),
      nameBn: String(p["full_name_bn"] ?? p["full_name"] ?? "ডাক্তার"),
      bmdc: String(r["bmdc_reg_no"] ?? ""),
      specialty: String(s["name_en"] ?? "General Medicine"),
      specialtyBn: String(s["name_bn"] ?? s["name_en"] ?? "জেনারেল মেডিসিন"),
      degrees,
      hospital: String(r["practice_address"] ?? ""),
      experience: toNum(r["experience_years"], 0),
      phone: String(p["phone"] ?? ""),
      appliedAt: fmtDate(r["verified_at"] ?? r["created_at"]),
      status:
        verification === "verified"
          ? "verified"
          : verification === "rejected"
            ? "rejected"
            : "pending",
      dateOfBirth: dob,
      age: toNum(p["age"], 0),
    };
  };
  const all = rows.map(map).filter((d) => d.id);
  return {
    pending: all.filter((d) => d.status === "pending" || d.status === "rejected"),
    verified: all.filter((d) => d.status === "verified"),
  };
}

/** National bulletins straight from national_updates. */
export async function fetchAdminUpdates(): Promise<AdminUpdateRow[]> {
  if (DEMO_MODE) {
    return demoNationalUpdatesSnapshot()
      .sort((a, b) => (a.effective_from < b.effective_from ? 1 : -1))
      .map((u) => ({
        id: u.id,
        title: u.title,
        titleBn: u.title_bn ?? u.title,
        body: u.body ?? "",
        bodyBn: u.body_bn ?? u.body ?? "",
        kind: u.kind,
        source: u.source ?? "DGHS",
        effectiveFrom: fmtDate(u.effective_from),
        effectiveFromBn: fmtDateBn(u.effective_from),
        expiresAt: u.expires_at ? fmtDate(u.expires_at) : "",
      }));
  }

  if (!supabase) throw new Error("no-backend");
  const { data, error } = await supabase
    .from("national_updates")
    .select("id,title,title_bn,body,body_bn,kind,source,effective_from,expires_at")
    .order("effective_from", { ascending: false })
    .limit(50);
  if (error) throw error;
  return ((data ?? []) as Array<Record<string, unknown>>).map((u) => ({
    id: String(u["id"] ?? ""),
    title: String(u["title"] ?? ""),
    titleBn: String(u["title_bn"] ?? u["title"] ?? ""),
    body: String(u["body"] ?? ""),
    bodyBn: String(u["body_bn"] ?? u["body"] ?? ""),
    kind: (["alert", "campaign", "notice"] as const).includes(
      u["kind"] as "alert"
    )
      ? (u["kind"] as "alert" | "campaign" | "notice")
      : "notice",
    source: String(u["source"] ?? "DGHS"),
    effectiveFrom: fmtDate(u["effective_from"]),
    expiresAt: u["expires_at"] ? fmtDate(u["expires_at"]) : "",
  }));
}

/** Moderation queue: published articles + verified author names. */
export async function fetchAdminArticles(): Promise<AdminArticleRow[]> {
  if (DEMO_MODE) {
    return demoArticleSnapshot()
      .sort((a, b) => ((a.published_at ?? "") < (b.published_at ?? "") ? 1 : -1))
      .map((a) => ({
        id: a.id,
        title: a.title,
        titleBn: a.title_bn ?? a.title,
        excerpt: a.excerpt ?? "",
        excerptBn: a.excerpt_bn ?? a.excerpt ?? "",
        doctorName: a.author_name ?? "Verified Doctor",
        doctorNameBn: a.author_name_bn ?? a.author_name ?? "",
        bmdc: a.bmdc_reg_no ?? a.author_bmdc ?? "",
        specialty: a.specialty_en ?? "",
        specialtyBn: a.specialty_bn ?? "",
        publishedAt: fmtDate(a.published_at),
        publishedAtBn: fmtDateBn(a.published_at),
        views: a.view_count,
        status: a.flagged_review ? "flagged" : "published",
      }));
  }

  if (!supabase) throw new Error("no-backend");
  const { data, error } = await supabase
    .from("articles")
    .select("id,title,title_bn,excerpt,excerpt_bn,status,flagged_review,published_at,view_count,author_id")
    .order("published_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  const articles = (data ?? []) as Array<Record<string, unknown>>;
  const authorIds = [...new Set(articles.map((a) => String(a["author_id"] ?? "")).filter(Boolean))];
  let authorMap = new Map<string, Record<string, unknown>>();
  if (authorIds.length > 0) {
    const { data: docs } = await supabase
      .from("doctors")
      .select("user_id,bmdc_reg_no,profiles!inner(full_name,full_name_bn),specialties(name_en,name_bn)")
      .in("user_id", authorIds);
    for (const d of ((docs ?? []) as Array<Record<string, unknown>>)) {
      authorMap.set(String(d["user_id"]), d);
    }
  }
  return articles.map((a) => {
    const auth = authorMap.get(String(a["author_id"] ?? "")) ?? {};
    const p = (auth["profiles"] ?? {}) as Record<string, unknown>;
    const s = (auth["specialties"] ?? {}) as Record<string, unknown>;
    const flagged = a["flagged_review"] === true || a["status"] !== "published";
    return {
      id: String(a["id"] ?? ""),
      title: String(a["title"] ?? ""),
      titleBn: String(a["title_bn"] ?? a["title"] ?? ""),
      excerpt: String(a["excerpt"] ?? ""),
      excerptBn: String(a["excerpt_bn"] ?? a["excerpt"] ?? ""),
      doctorName: String(p["full_name"] ?? "Verified Doctor"),
      doctorNameBn: String(p["full_name_bn"] ?? p["full_name"] ?? ""),
      bmdc: String(auth["bmdc_reg_no"] ?? ""),
      specialty: String(s["name_en"] ?? ""),
      specialtyBn: String(s["name_bn"] ?? s["name_en"] ?? ""),
      publishedAt: fmtDate(a["published_at"]),
      views: toNum(a["view_count"], 0),
      status: flagged ? "flagged" : "published",
    };
  });
}

/** Complaints queue for the SLA monitor. */
export async function fetchAdminComplaints(): Promise<AdminComplaintRow[]> {
  if (DEMO_MODE) {
    return DEMO_ADMIN_COMPLAINTS.map((c) => ({ ...c }));
  }

  if (!supabase) throw new Error("no-backend");
  const { data, error } = await supabase
    .from("complaints")
    .select("id,subject,description,severity,status,target_type,created_at,sla_due_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return ((data ?? []) as Array<Record<string, unknown>>).map((c, i) => {
    const rawTarget = String(c["target_type"] ?? "platform");
    // DB complaint_target enum has no 'donor' — complainant type 'user' means a donor in the UI.
    const normalizedTarget = rawTarget === "user" ? "donor" : rawTarget;
    const targetType = (["doctor", "donor", "blood_bank", "platform"] as const).includes(
      normalizedTarget as "doctor"
    )
      ? (normalizedTarget as AdminComplaintRow["targetType"])
      : "platform";
    const status = String(c["status"] ?? "open");
    const sev = toNum(c["severity"], 2);
    return {
      id: String(c["id"] ?? `cmp-${i}`),
      ticketNo: `JR-${String(c["id"] ?? "").slice(0, 4).toUpperCase() || "DB"}`,
      subject: String(c["subject"] ?? ""),
      subjectBn: String(c["subject"] ?? ""),
      targetType,
      targetName: rawTarget,
      severity: (sev === 1 ? 1 : sev === 3 ? 3 : 2) as 1 | 2 | 3,
      status:
        status === "resolved" ? "resolved" : status === "in_review" ? "in_review" : "open",
      slaClock: c["sla_due_at"] ? fmtDate(c["sla_due_at"]) : "",
      slaHours: sev === 1 ? 24 : sev === 3 ? 168 : 72,
      submittedBy: "Database",
      submittedAt: fmtDate(c["created_at"]),
      description: String(c["description"] ?? ""),
      descriptionBn: String(c["description"] ?? ""),
    };
  });
}
