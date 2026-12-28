"use client";

import { deleteContractorAction, saveContractorAction } from "@/actions/contractors";
import type { Contractor } from "@/db/schema";
import { TRADE_SUGGESTIONS } from "@/lib/constants";
import { Field } from "./fields";
import { FormShell } from "./form-shell";

export function ContractorForm({
  contractor,
  onDone,
  onRemoved,
}: {
  contractor?: Contractor;
  onDone: () => void;
  onRemoved: () => void;
}) {
  return (
    <FormShell
      save={(form) => saveContractorAction(contractor?.id ?? null, form)}
      remove={contractor && (() => deleteContractorAction(contractor.id))}
      removeWarning="Supprimer cet artisan ? Ses dépenses et interventions sont conservées, sans artisan. C’est définitif."
      onDone={onDone}
      onRemoved={onRemoved}
    >
      {(errors) => (
        <>
          <Field label="Nom ou entreprise" errors={errors.name}>
            {(c) => <input {...c} name="name" defaultValue={contractor?.name} autoFocus autoComplete="off" className="input" />}
          </Field>
          <Field label="Type de travaux" optional errors={errors.trade}>
            {(c) => (
              <>
                <input {...c} name="trade" list="trades" defaultValue={contractor?.trade ?? ""} autoComplete="off" className="input" />
                <datalist id="trades">
                  {TRADE_SUGGESTIONS.map((t) => <option key={t} value={t} />)}
                </datalist>
              </>
            )}
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Téléphone" optional errors={errors.phone}>
              {(c) => <input {...c} name="phone" type="tel" defaultValue={contractor?.phone ?? ""} autoComplete="off" className="input" />}
            </Field>
            <Field label="E-mail" optional errors={errors.email}>
              {(c) => <input {...c} name="email" type="email" defaultValue={contractor?.email ?? ""} autoComplete="off" className="input" />}
            </Field>
          </div>
          <Field label="Adresse" optional errors={errors.address}>
            {(c) => <textarea {...c} name="address" rows={2} defaultValue={contractor?.address ?? ""} className="input" />}
          </Field>
          <Field label="Notes" optional errors={errors.notes}>
            {(c) => <textarea {...c} name="notes" rows={3} defaultValue={contractor?.notes ?? ""} className="input" />}
          </Field>
        </>
      )}
    </FormShell>
  );
}
