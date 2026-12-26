import "server-only";
import type { Branch } from "@/lib/branches";
import { badRequest, notFound } from "./http";
import { from, newId, nowIso, unwrap } from "./supabase";
import { TABLES } from "./types";
import type { Schema } from "./validate";

/** School branches: edited in the admin, shown on the map, contacts, footer. */

export const BRANCH_SCHEMA: Schema = {
  city: { type: "string", minLength: 2, maxLength: 80 },
  address: { type: "string", minLength: 2, maxLength: 200 },
  name: { type: "string", optional: true, nullable: true, maxLength: 80 },
  phone: { type: "string", optional: true, nullable: true, maxLength: 60 },
  mapUrl: { type: "httpUrl", optional: true, nullable: true, maxLength: 1000 },
  lat: { type: "number", optional: true, nullable: true, min: -90, max: 90 },
  lon: { type: "number", optional: true, nullable: true, min: -180, max: 180 },
  order: { type: "int", optional: true },
  isActive: { type: "boolean", optional: true },
};

export type BranchInput = Partial<Omit<Branch, "id" | "createdAt" | "updatedAt">>;

/** Half a coordinate would put the pin in the ocean. */
function assertCoordinatePair(input: BranchInput): void {
  if ((input.lat == null) !== (input.lon == null)) {
    throw badRequest("lat and lon must be set together");
  }
}

async function assertExists(id: string): Promise<void> {
  const found = unwrap<{ id: string } | null>(
    await from(TABLES.branches).select("id").eq("id", id).maybeSingle(),
    "branches.assertExists"
  );
  if (!found) throw notFound(`No branch with id ${id}`);
}

/** Public listing: visible only, in display order. */
export async function findPublicBranches(): Promise<Branch[]> {
  return unwrap<Branch[]>(
    await from(TABLES.branches)
      .select("*")
      .eq("isActive", true)
      .order("order", { ascending: true })
      .order("createdAt", { ascending: true }),
    "branches.findPublic"
  );
}

/** Admin listing: hidden ones included. */
export async function findAllBranches(): Promise<Branch[]> {
  return unwrap<Branch[]>(
    await from(TABLES.branches)
      .select("*")
      .order("order", { ascending: true })
      .order("createdAt", { ascending: true }),
    "branches.findAll"
  );
}

export async function createBranch(input: BranchInput): Promise<Branch> {
  assertCoordinatePair(input);
  const now = nowIso();
  return unwrap<Branch>(
    await from(TABLES.branches)
      .insert({ id: newId(), ...input, createdAt: now, updatedAt: now })
      .select()
      .single(),
    "branches.create"
  );
}

export async function updateBranch(id: string, input: BranchInput): Promise<Branch> {
  assertCoordinatePair(input);
  await assertExists(id);
  return unwrap<Branch>(
    await from(TABLES.branches)
      .update({ ...input, updatedAt: nowIso() })
      .eq("id", id)
      .select()
      .single(),
    "branches.update"
  );
}

export async function removeBranch(id: string): Promise<Branch> {
  await assertExists(id);
  return unwrap<Branch>(
    await from(TABLES.branches).delete().eq("id", id).select().single(),
    "branches.remove"
  );
}
