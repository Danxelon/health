/**
 * Blood Bank Directory API — reads live `blood_banks` and `blood_bank_stock`
 * from Supabase when populated. Falls back cleanly to flagging `isLive: false`
 * with the verified institutional reference directory so hotlines remain
 * reachable if the database stock table has not been populated yet.
 */

import { supabase } from "@/lib/supabase.ts";
import { BLOOD_GROUPS, type BloodGroup } from "@/domain/types.ts";
import { VERIFIED_BLOOD_BANKS, type BloodBank } from "@/domain/blood-banks.ts";
import { BD_DISTRICTS, BD_DIVISIONS } from "@/lib/geo-bd.ts";

function coordsForDistrict(districtEn: string, divisionEn: string): { lat: number; lng: number } {
  const dKey = districtEn.trim().toLowerCase();
  const divKey = divisionEn.trim().toLowerCase();
  const dist = BD_DISTRICTS.find((d) => d.name_en.toLowerCase() === dKey);
  if (dist) return { lat: dist.lat, lng: dist.lng };
  const div = BD_DIVISIONS.find((d) => d.name_en.toLowerCase() === divKey);
  if (div) return { lat: div.lat, lng: div.lng };
  return { lat: 23.8103, lng: 90.4125 };
}

export interface BloodBanksResult {
  banks: BloodBank[];
  isLive: boolean;
}

function emptyStocks(): Record<BloodGroup, number> {
  return {
    "A+": 0,
    "A-": 0,
    "B+": 0,
    "B-": 0,
    "AB+": 0,
    "AB-": 0,
    "O+": 0,
    "O-": 0,
  };
}

/**
 * Fetches blood banks and their current whole_blood inventory from Supabase.
 * When the table is empty (not yet seeded), returns the verified static
 * reference directory with `isLive: false` so the UI honestly labels it.
 */
export async function fetchBloodBanks(): Promise<BloodBanksResult> {
  if (!supabase) {
    return { banks: [...VERIFIED_BLOOD_BANKS], isLive: false };
  }

  try {
    const { data: bankRows, error: bankErr } = await supabase
      .from("blood_banks")
      .select("id,name,upazila_id,phone,verified,opening_hours,created_at,upazilas(name_en,name_bn,districts(name_en,name_bn,divisions(name_en,name_bn)))")
      .eq("verified", true);

    if (bankErr || !bankRows || bankRows.length === 0) {
      return { banks: [...VERIFIED_BLOOD_BANKS], isLive: false };
    }

    const bankIds = bankRows.map((b) => String((b as Record<string, unknown>)["id"]));
    const { data: stockRows } = await supabase
      .from("blood_bank_stock")
      .select("bank_id,blood_group,component,units,updated_at")
      .in("bank_id", bankIds)
      .eq("component", "whole_blood");

    const stockMap = new Map<string, { stocks: Record<BloodGroup, number>; updatedAt: string }>();
    for (const s of (stockRows ?? []) as Array<Record<string, unknown>>) {
      const bankId = String(s["bank_id"] ?? "");
      const group = String(s["blood_group"] ?? "") as BloodGroup;
      if (!BLOOD_GROUPS.includes(group)) continue;
      const entry = stockMap.get(bankId) ?? { stocks: emptyStocks(), updatedAt: String(s["updated_at"] ?? new Date().toISOString()) };
      entry.stocks[group] = Number(s["units"] ?? 0);
      const ts = String(s["updated_at"] ?? "");
      if (ts && ts > entry.updatedAt) entry.updatedAt = ts;
      stockMap.set(bankId, entry);
    }

    const banks: BloodBank[] = (bankRows as Array<Record<string, unknown>>).map((b) => {
      const id = String(b["id"]);
      const up = (b["upazilas"] ?? {}) as Record<string, unknown>;
      const dist = (up["districts"] ?? {}) as Record<string, unknown>;
      const div = (dist["divisions"] ?? {}) as Record<string, unknown>;
      const stockInfo = stockMap.get(id);
      const name = String(b["name"] ?? "");
      const distEn = String(dist["name_en"] ?? "Dhaka");
      const distBn = String(dist["name_bn"] ?? distEn);
      const divEn = String(div["name_en"] ?? "Dhaka");
      const divBn = String(div["name_bn"] ?? divEn);
      const upEn = String(up["name_en"] ?? "");
      const upBn = String(up["name_bn"] ?? upEn);
      const phone = String(b["phone"] ?? "");
      const hours = String(b["opening_hours"] ?? "24/7");
      const coords = coordsForDistrict(distEn, divEn);

      return {
        id,
        name_en: name,
        name_bn: name,
        division_en: divEn,
        division_bn: divBn,
        district_en: distEn,
        district_bn: distBn,
        address_en: [upEn, distEn].filter(Boolean).join(", "),
        address_bn: [upBn, distBn].filter(Boolean).join(", "),
        lat: coords.lat,
        lng: coords.lng,
        hotline: phone,
        operating_hours_en: hours,
        operating_hours_bn: hours,
        verified: Boolean(b["verified"]),
        stocks: stockInfo?.stocks ?? emptyStocks(),
        updated_at: stockInfo?.updatedAt ?? String(b["created_at"] ?? new Date().toISOString()),
      };
    });

    return { banks, isLive: true };
  } catch {
    return { banks: [...VERIFIED_BLOOD_BANKS], isLive: false };
  }
}
