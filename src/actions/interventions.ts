"use server";

import { z } from "zod";
import { getDb } from "@/db/client";
import { INTERVENTION_STATUSES, type InterventionStatus } from "@/lib/constants";
import { interventionSchema, scheduleSchema } from "@/lib/validation";
import { deleteIntervention, saveIntervention, updateIntervention } from "@/server/interventions";
import { idSchema, invalid, run, type ActionResult } from "./result";

export async function saveInterventionAction(id: number | null, form: FormData): Promise<ActionResult> {
  return run(() => {
    const parsed = interventionSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return invalid(parsed.error);
    const interventionId = id === null ? undefined : idSchema.parse(id);
    return { ok: true, id: saveIntervention(getDb(), parsed.data, interventionId) };
  });
}

export async function rescheduleAction(
  id: number,
  schedule: { startsAt: string; endsAt: string },
): Promise<ActionResult> {
  return run(() => {
    const parsed = scheduleSchema.safeParse(schedule);
    if (!parsed.success) return invalid(parsed.error);
    updateIntervention(getDb(), idSchema.parse(id), parsed.data);
    return { ok: true };
  });
}

export async function setInterventionStatusAction(
  id: number,
  status: InterventionStatus,
): Promise<ActionResult> {
  return run(() => {
    updateIntervention(getDb(), idSchema.parse(id), {
      status: z.enum(INTERVENTION_STATUSES).parse(status),
    });
    return { ok: true };
  });
}

export async function deleteInterventionAction(id: number): Promise<ActionResult> {
  return run(() => {
    deleteIntervention(getDb(), idSchema.parse(id));
    return { ok: true };
  });
}
