/**
 * National health updates — the right-rail advisory feed.
 *
 * Real source is the `national_updates` table (admins publish, anon reads).
 * An empty rail means no active bulletins — never editorialised stand-ins.
 *
 * In DEMO_MODE the bundled DEMO_UPDATES seed lives in a module-level array,
 * so publishing and deleting bulletins are real, in-memory mutations visible
 * to every screen in the same session (including the admin queue).
 */

import type { NationalHealthUpdate } from "@/domain/types.ts";
import { DEMO_UPDATES } from "@/lib/demo-data.ts";
import { DEMO_MODE, requireSupabase, toDomainError } from "@/lib/supabase.ts";

/** Mutable demo bulletin store — seeded once from the deterministic dataset. */
const demoUpdates: NationalHealthUpdate[] = DEMO_UPDATES.map((update) => ({ ...update }));

/** Snapshot for other demo-only surfaces (e.g. the Admin Control Center). */
export function demoNationalUpdatesSnapshot(): NationalHealthUpdate[] {
  return demoUpdates.map((update) => ({ ...update }));
}

export async function fetchNationalUpdates(): Promise<NationalHealthUpdate[]> {
  const now = new Date();

  if (DEMO_MODE) {
    return demoUpdates
      .filter(
        (u) =>
          new Date(u.effective_from) <= now &&
          (u.expires_at === null || new Date(u.expires_at) > now)
      )
      .sort((a, b) => (a.effective_from < b.effective_from ? 1 : -1))
      .map((u) => ({ ...u }));
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from("national_updates")
    .select("*")
    .lte("effective_from", now.toISOString())
    .order("effective_from", { ascending: false });
  if (error) throw toDomainError(error);
  return ((data ?? []) as NationalHealthUpdate[]).filter(
    (u) => u.expires_at === null || new Date(u.expires_at) > now
  );
}

export async function publishNationalUpdate(
  update: Omit<NationalHealthUpdate, "id">
): Promise<NationalHealthUpdate> {
  if (DEMO_MODE) {
    const created: NationalHealthUpdate = {
      ...update,
      id: `demo-upd-${Date.now()}-${demoUpdates.length}`,
    };
    demoUpdates.push(created);
    return { ...created };
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from("national_updates")
    .insert([update])
    .select()
    .single();

  if (error) throw toDomainError(error);
  return data as NationalHealthUpdate;
}

export async function deleteNationalUpdate(id: string): Promise<void> {
  if (DEMO_MODE) {
    const index = demoUpdates.findIndex((u) => u.id === id);
    if (index >= 0) demoUpdates.splice(index, 1);
    return;
  }

  const client = requireSupabase();
  const { error } = await client.from("national_updates").delete().eq("id", id);
  if (error) throw toDomainError(error);
}
