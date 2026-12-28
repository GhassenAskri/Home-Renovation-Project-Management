"use server";

import { getDb } from "@/db/client";
import { contractorSchema } from "@/lib/validation";
import { deleteContractor, saveContractor } from "@/server/contractors";
import { idSchema, invalid, run, type ActionResult } from "./result";

export async function saveContractorAction(id: number | null, form: FormData): Promise<ActionResult> {
  return run(() => {
    const parsed = contractorSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return invalid(parsed.error);
    const contractorId = id === null ? undefined : idSchema.parse(id);
    return { ok: true, id: saveContractor(getDb(), parsed.data, contractorId) };
  });
}

export async function deleteContractorAction(id: number): Promise<ActionResult> {
  return run(() => {
    deleteContractor(getDb(), idSchema.parse(id));
    return { ok: true };
  });
}
