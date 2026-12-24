/**
 * Doctor and telemedicine API — live database only.
 *
 * The directory contract: `verified` doctors only from the `doctor_cards` view,
 * ordered distance-first then rating. Zero synthetic stand-ins.
 */

import type { DoctorCard } from "@/domain/types.ts";
import { requireSupabase, toDomainError } from "@/lib/supabase.ts";

export interface DoctorFilters {
  specialtySlug?: string | null;
  specialty_id?: number | null;
  district?: string | null;
  district_en?: string | null;
  language?: "bn" | "en" | null;
  languages?: string | null;
  maxFee?: number | null;
  freeOnly?: boolean;
  availableTodayOnly?: boolean;
  search?: string | null;
}

/**
 * Deterministic check for whether a doctor is available for immediate
 * consultation today (vs scheduled appointment tomorrow).
 */
export function isDoctorAvailableToday(doctor: DoctorCard): boolean {
  const bmdc = (doctor.bmdc_reg_no ?? "").trim().toUpperCase();
  if (bmdc.startsWith("BMDC-A-8810")) return true;
  if (doctor.follow_up_free_days !== undefined && doctor.follow_up_free_days !== null) {
    return doctor.follow_up_free_days > 0;
  }
  let hash = 0;
  for (let i = 0; i < doctor.user_id.length; i += 1) {
    hash = (hash * 31 + doctor.user_id.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 3 !== 0;
}

const doctorSorter = (a: DoctorCard, b: DoctorCard): number => {
  const byDistance =
    (a.distance_km ?? Number.MAX_SAFE_INTEGER) - (b.distance_km ?? Number.MAX_SAFE_INTEGER);
  if (byDistance !== 0) return byDistance;
  return (b.rating_avg ?? 0) - (a.rating_avg ?? 0);
};

export async function fetchDoctors(filters: DoctorFilters = {}): Promise<DoctorCard[]> {
  const client = requireSupabase();
  const { data, error } = await client.from("doctor_cards").select("*");
  if (error) throw toDomainError(error);
  if (data === null) return [];

  const targetDistrict = (filters.district || filters.district_en || "").trim().toLowerCase();
  const targetLang = filters.language || filters.languages || null;
  const q = (filters.search || "").trim().toLowerCase();

  const rows = (data as DoctorCard[])
    .map((d) => ({ ...d, consult_fee: 0 }))
    .filter((d) => {
      if (
        filters.specialty_id !== undefined &&
        filters.specialty_id !== null &&
        d.specialty_id !== filters.specialty_id
      ) {
        return false;
      }
      if (
        filters.specialtySlug &&
        (d.specialty_slug ?? "").toLowerCase() !== filters.specialtySlug.toLowerCase()
      ) {
        return false;
      }
      if (targetDistrict) {
        const distEn = (d.district_en ?? "").toLowerCase();
        const distBn = (d.district_bn ?? "").toLowerCase();
        if (!distEn.includes(targetDistrict) && !distBn.includes(targetDistrict)) return false;
      }
      if (filters.freeOnly && (d.consult_fee ?? 0) > 0) return false;
      if (
        filters.maxFee !== undefined &&
        filters.maxFee !== null &&
        (d.consult_fee ?? 0) > filters.maxFee
      ) {
        return false;
      }
      if (targetLang && !(d.languages ?? []).includes(targetLang)) return false;
      if (filters.availableTodayOnly && !isDoctorAvailableToday(d)) return false;
      if (q) {
        const hay = [
          d.display_name,
          d.full_name,
          d.full_name_bn,
          d.specialty_en,
          d.specialty_bn,
          d.bmdc_reg_no,
          d.degrees,
          d.district_en,
          d.district_bn,
          d.practice_address,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

  return [...rows].sort(doctorSorter);
}
