"use client";

import { useState, useTransition } from "react";
import { setInterventionStatusAction } from "@/actions/interventions";
import { INTERVENTION_STATUS_LABELS, INTERVENTION_STATUSES, type InterventionStatus } from "@/lib/constants";
import { Field } from "./fields";

export function StatusSelect({ id, status }: { id: number; status: InterventionStatus }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <Field label="Statut" errors={error ? [error] : undefined} className="w-48">
      {(c) => (
        <select
          {...c}
          className="input"
          value={status}
          disabled={pending}
          onChange={(e) => {
            const next = e.target.value as InterventionStatus;
            startTransition(async () => {
              const result = await setInterventionStatusAction(id, next).catch(() => null);
              setError(result?.ok ? undefined : (result?.message ?? "Connexion impossible. Réessayez."));
            });
          }}
        >
          {INTERVENTION_STATUSES.map((s) => (
            <option key={s} value={s}>{INTERVENTION_STATUS_LABELS[s]}</option>
          ))}
        </select>
      )}
    </Field>
  );
}
