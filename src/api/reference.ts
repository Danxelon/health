/**
 * Reference geography & specialty API — reads real rows from Supabase.
 *
 * Replaces `DEMO_UPAZILAS` / `DEMO_SPECIALTIES` imports across pages so the
 * production bundle never ships `demo-data.ts` and IDs match Postgres foreign
 * keys (`upazilas.id`, `specialties.id`).
 *
 * Coordinates for distance calculations are looked up from `geo-bd.ts` by
 * matching district/upazila names when a database upazila doesn't expose lat/lng.
 */

import { supabase } from "@/lib/supabase.ts";
import { BD_DISTRICTS, BD_DIVISIONS, BD_UPAZILAS } from "@/lib/geo-bd.ts";

export interface RefDivision {
  id: number;
  name_en: string;
  name_bn: string;
}

export interface RefDistrict {
  id: number;
  division_id: number;
  name_en: string;
  name_bn: string;
}

export interface RefUpazila {
  id: number;
  name_en: string;
  name_bn: string;
  district_id: number;
  district_en: string;
  district_bn: string;
  division_id: number;
  division_en: string;
  division_bn: string;
  lat: number;
  lng: number;
}

export interface RefSpecialty {
  id: number;
  slug: string;
  name_en: string;
  name_bn: string;
  icon: string | null;
}

let cachedUpazilas: RefUpazila[] | null = null;
let cachedSpecialties: RefSpecialty[] | null = null;
let upazilasPromise: Promise<RefUpazila[]> | null = null;
let specialtiesPromise: Promise<RefSpecialty[]> | null = null;

function norm(s: string | null | undefined): string {
  return (s ?? "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function lookupCoords(
  upazilaEn: string,
  districtEn: string,
  divisionEn: string
): { lat: number; lng: number } {
  const uKey = norm(upazilaEn);
  const dKey = norm(districtEn);
  const divKey = norm(divisionEn);

  const byUp = BD_UPAZILAS.find(
    (u) => norm(u.name_en) === uKey && (norm(u.district_en) === dKey || !dKey)
  );
  if (byUp) return { lat: byUp.lat, lng: byUp.lng };

  const byDist = BD_DISTRICTS.find((d) => norm(d.name_en) === dKey);
  if (byDist) return { lat: byDist.lat, lng: byDist.lng };

  const byDiv = BD_DIVISIONS.find((d) => norm(d.name_en) === divKey);
  if (byDiv) return { lat: byDiv.lat, lng: byDiv.lng };

  // Fallback: Dhaka centre
  return { lat: 23.8103, lng: 90.4125 };
}

/**
 * Loads the real `divisions` / `districts` / `upazilas` hierarchy from Supabase
 * (cached per session). Falls back to empty array only if no client exists.
 */
export async function fetchUpazilas(): Promise<RefUpazila[]> {
  if (cachedUpazilas) return cachedUpazilas;
  if (upazilasPromise) return upazilasPromise;

  upazilasPromise = (async () => {
    if (!supabase) return [];
    const [divRes, distRes, upRes] = await Promise.all([
      supabase.from("divisions").select("id,name_en,name_bn").order("name_en"),
      supabase.from("districts").select("id,division_id,name_en,name_bn").order("name_en"),
      supabase.from("upazilas").select("id,district_id,name_en,name_bn").order("name_en"),
    ]);

    if (divRes.error) throw divRes.error;
    if (distRes.error) throw distRes.error;
    if (upRes.error) throw upRes.error;

    const divMap = new Map<number, RefDivision>();
    for (const d of (divRes.data ?? []) as RefDivision[]) divMap.set(d.id, d);

    const distMap = new Map<number, RefDistrict>();
    for (const d of (distRes.data ?? []) as RefDistrict[]) distMap.set(d.id, d);

    const rows: RefUpazila[] = ((upRes.data ?? []) as Array<{
      id: number;
      district_id: number;
      name_en: string;
      name_bn: string;
    }>).map((u) => {
      const dist = distMap.get(u.district_id);
      const div = dist ? divMap.get(dist.division_id) : undefined;
      const districtEn = dist?.name_en ?? "";
      const districtBn = dist?.name_bn ?? districtEn;
      const divisionEn = div?.name_en ?? "";
      const divisionBn = div?.name_bn ?? divisionEn;
      const coords = lookupCoords(u.name_en, districtEn, divisionEn);
      return {
        id: u.id,
        name_en: u.name_en,
        name_bn: u.name_bn || u.name_en,
        district_id: u.district_id,
        district_en: districtEn,
        district_bn: districtBn,
        division_id: div?.id ?? 0,
        division_en: divisionEn,
        division_bn: divisionBn,
        lat: coords.lat,
        lng: coords.lng,
      };
    });

    cachedUpazilas = rows;
    return rows;
  })();

  try {
    return await upazilasPromise;
  } finally {
    upazilasPromise = null;
  }
}

/**
 * Loads the real `specialties` lookup table from Supabase (cached per session).
 */
export async function fetchSpecialties(): Promise<RefSpecialty[]> {
  if (cachedSpecialties) return cachedSpecialties;
  if (specialtiesPromise) return specialtiesPromise;

  specialtiesPromise = (async () => {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("specialties")
      .select("id,slug,name_en,name_bn,icon")
      .order("id");
    if (error) throw error;
    const rows = (data ?? []) as RefSpecialty[];
    cachedSpecialties = rows;
    return rows;
  })();

  try {
    return await specialtiesPromise;
  } finally {
    specialtiesPromise = null;
  }
}
