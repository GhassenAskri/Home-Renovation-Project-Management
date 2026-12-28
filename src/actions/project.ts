"use server";

import { getDb } from "@/db/client";
import { projectSchema } from "@/lib/validation";
import { saveProject } from "@/server/project";
import { invalid, run, type ActionResult } from "./result";

export async function saveProjectAction(form: FormData): Promise<ActionResult> {
  return run(() => {
    const parsed = projectSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return invalid(parsed.error);
    saveProject(getDb(), parsed.data);
    return { ok: true };
  });
}
