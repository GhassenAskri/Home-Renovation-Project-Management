"use client";

import { useState } from "react";
import { deleteInterventionAction, saveInterventionAction } from "@/actions/interventions";
import type { Intervention } from "@/db/schema";
import { INTERVENTION_STATUS_LABELS, INTERVENTION_STATUSES } from "@/lib/constants";
import { addDays, addMinutes, isIsoDateTime, minutesBetween, todayLocal } from "@/lib/dates";
import { centsToInput } from "@/lib/money";
import { ChoiceChips, ContractorField, DateInput, Field, MoneyInput, type Option } from "./fields";
import { FormShell } from "./form-shell";

const HALF_HOURS = Array.from({ length: 48 }, (_, i) =>
  `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`,
);

export type InterventionPreset = Partial<Pick<Intervention, "startsAt" | "endsAt" | "contractorId">>;

export function InterventionForm({
  intervention,
  preset,
  contractors,
  onDone,
  onRemoved,
}: {
  intervention?: Intervention;
  preset?: InterventionPreset;
  contractors: Option[];
  onDone: () => void;
  onRemoved: () => void;
}) {
  const initial = intervention ?? preset;
  const [start, setStart] = useState(initial?.startsAt ?? `${addDays(todayLocal(), 1)}T08:00`);
  const [end, setEnd] = useState(() => initial?.endsAt ?? addMinutes(start, 9 * 60));

  /** Moving the start keeps the duration. */
  const moveStart = (next: string) => {
    if ([start, end, next].every(isIsoDateTime)) {
      setEnd(addMinutes(next, minutesBetween(start, end)));
    }
    setStart(next);
  };

  return (
    <FormShell
      save={(form) => saveInterventionAction(intervention?.id ?? null, form)}
      remove={intervention && (() => deleteInterventionAction(intervention.id))}
      removeWarning="Supprimer cette intervention ? Les dépenses liées sont conservées. C’est définitif."
      onDone={onDone}
      onRemoved={onRemoved}
    >
      {(errors) => (
        <>
          <Field label="Intitulé" errors={errors.title}>
            {(c) => (
              <input {...c} name="title" defaultValue={intervention?.title} autoFocus autoComplete="off" className="input" />
            )}
          </Field>

          <DateTimeField label="Début" name="startsAt" value={start} onChange={moveStart} errors={errors.startsAt} />
          <DateTimeField label="Fin" name="endsAt" value={end} onChange={setEnd} errors={errors.endsAt} />

          <ContractorField
            label="Artisan"
            options={contractors}
            defaultValue={initial?.contractorId}
            errors={errors.contractorId}
          />

          <ChoiceChips
            legend="Statut"
            name="status"
            options={INTERVENTION_STATUSES}
            labels={INTERVENTION_STATUS_LABELS}
            defaultValue={intervention?.status ?? "planned"}
            errors={errors.status}
          />

          <details open={Boolean(intervention)}>
            <summary className="w-fit rounded py-1 text-sm font-medium text-work">Coûts et détails</summary>
            <div className="mt-4 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Coût estimé" optional errors={errors.estimatedCostCents}>
                  {(c) => (
                    <MoneyInput {...c} name="estimatedCostCents" defaultValue={centsToInput(intervention?.estimatedCostCents)} />
                  )}
                </Field>
                <Field
                  label="Coût réel"
                  optional
                  errors={errors.actualCostCents}
                  hint="Laissez vide pour utiliser le total des dépenses liées."
                >
                  {(c) => (
                    <MoneyInput {...c} name="actualCostCents" defaultValue={centsToInput(intervention?.actualCostCents)} />
                  )}
                </Field>
              </div>
              <Field label="Description" optional errors={errors.description}>
                {(c) => <textarea {...c} name="description" rows={3} defaultValue={intervention?.description ?? ""} className="input" />}
              </Field>
              <Field label="Notes" optional errors={errors.notes}>
                {(c) => <textarea {...c} name="notes" rows={3} defaultValue={intervention?.notes ?? ""} className="input" />}
              </Field>
            </div>
          </details>
        </>
      )}
    </FormShell>
  );
}

function DateTimeField({
  label,
  name,
  value,
  onChange,
  errors,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  errors?: string[];
}) {
  // The date part may be half-typed text; the time is always the last five characters.
  const date = value.slice(0, -6);
  const time = value.slice(-5);
  const times = HALF_HOURS.includes(time) ? HALF_HOURS : [...HALF_HOURS, time].sort();
  return (
    <Field label={label} errors={errors}>
      {(c) => (
        <div className="grid grid-cols-[1fr_7rem] gap-2">
          <DateInput {...c} value={date} onChange={(next) => onChange(`${next}T${time}`)} />
          <select
            aria-label={`${label}, heure`}
            value={time}
            onChange={(e) => onChange(`${date}T${e.target.value}`)}
            className="input tabular-nums"
          >
            {times.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input type="hidden" name={name} value={value} />
        </div>
      )}
    </Field>
  );
}
