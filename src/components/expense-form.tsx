"use client";

import { Paperclip, Trash2 } from "lucide-react";
import { useState } from "react";
import { deleteDocumentAction, deleteExpenseAction, saveExpenseAction } from "@/actions/expenses";
import type { Document, Expense } from "@/db/schema";
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUSES,
  type PaymentStatus,
} from "@/lib/constants";
import { todayLocal } from "@/lib/dates";
import { ACCEPTED_FILES, MAX_FILE_SIZE, MAX_UPLOAD_TOTAL } from "@/lib/files";
import { centsToInput } from "@/lib/money";
import { ChoiceChips, ContractorField, DateInput, Field, MoneyInput, type Option } from "./fields";
import { FormShell } from "./form-shell";

function checkFiles(form: FormData): string | null {
  const sizes = form.getAll("files").map((f) => (f instanceof File ? f.size : 0));
  if (sizes.some((s) => s > MAX_FILE_SIZE)) return "Chaque fichier doit faire moins de 10 Mo.";
  if (sizes.reduce((a, b) => a + b, 0) > MAX_UPLOAD_TOTAL)
    return "Les fichiers dépassent 20 Mo au total. Ajoutez-les en plusieurs fois.";
  return null;
}

export type ExpensePreset = Partial<Pick<Expense, "contractorId" | "interventionId">>;

export function ExpenseForm({
  expense,
  files = [],
  preset,
  contractors,
  interventions,
  onDone,
}: {
  expense?: Expense;
  files?: Document[];
  preset?: ExpensePreset;
  contractors: Option[];
  interventions: Option[];
  onDone: () => void;
}) {
  const initial = expense ?? preset;
  const [status, setStatus] = useState<PaymentStatus>(expense?.status ?? "paid");
  const [date, setDate] = useState(expense?.date ?? todayLocal());

  return (
    <FormShell
      save={(form) => saveExpenseAction(expense?.id ?? null, form)}
      remove={expense && (() => deleteExpenseAction(expense.id))}
      removeWarning="Supprimer cette dépense et ses factures jointes ? C’est définitif."
      check={checkFiles}
      onDone={onDone}
    >
      {(errors) => (
        <>
          <Field label="Intitulé" errors={errors.title}>
            {(c) => (
              <input {...c} name="title" defaultValue={expense?.title} autoFocus autoComplete="off" className="input" />
            )}
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Montant total" errors={errors.amount}>
              {(c) => <MoneyInput {...c} name="amount" defaultValue={centsToInput(expense?.amountCents)} />}
            </Field>
            <Field
              label={status === "unpaid" ? "Date de la facture" : "Date de paiement"}
              errors={errors.date}
            >
              {(c) => <DateInput {...c} name="date" value={date} onChange={setDate} />}
            </Field>
          </div>

          <ChoiceChips
            legend="Catégorie"
            name="category"
            options={EXPENSE_CATEGORIES}
            labels={CATEGORY_LABELS}
            defaultValue={expense?.category}
            errors={errors.category}
          />

          <ChoiceChips
            legend="Paiement"
            name="status"
            options={PAYMENT_STATUSES}
            labels={PAYMENT_STATUS_LABELS}
            defaultValue={status}
            onChange={setStatus}
            errors={errors.status}
          />
          {status === "partial" && (
            <Field label="Montant déjà payé" errors={errors.paid} hint="Seule cette part compte dans le total dépensé.">
              {(c) => (
                <MoneyInput
                  {...c}
                  name="paid"
                  defaultValue={expense?.status === "partial" ? centsToInput(expense.paidCents) : ""}
                />
              )}
            </Field>
          )}

          <ContractorField options={contractors} defaultValue={initial?.contractorId} errors={errors.contractorId} />

          <Field label="Facture ou reçu" optional hint="PDF ou image, 10 Mo au maximum par fichier.">
            {(c) => (
              <input
                {...c}
                type="file"
                name="files"
                multiple
                accept={ACCEPTED_FILES}
                className="block w-full rounded-lg border border-dashed border-field p-2 text-sm text-muted file:mr-3 file:h-9 file:rounded-md file:border-0 file:bg-work-soft file:px-3 file:font-medium file:text-work"
              />
            )}
          </Field>
          <AttachedFiles files={files} />

          <details open={Boolean(initial?.interventionId || expense?.paymentMethod || expense?.notes)}>
            <summary className="w-fit rounded py-1 text-sm font-medium text-work">Plus de détails</summary>
            <div className="mt-4 space-y-5">
              <Field label="Moyen de paiement" optional errors={errors.paymentMethod}>
                {(c) => (
                  <select {...c} name="paymentMethod" defaultValue={expense?.paymentMethod ?? ""} className="input">
                    <option value="">Non précisé</option>
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Intervention liée" optional errors={errors.interventionId}>
                {(c) => (
                  <select {...c} name="interventionId" defaultValue={initial?.interventionId ?? ""} className="input">
                    <option value="">Aucune</option>
                    {interventions.map((i) => (
                      <option key={i.id} value={i.id}>{i.label}</option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Notes" optional errors={errors.notes}>
                {(c) => <textarea {...c} name="notes" rows={3} defaultValue={expense?.notes ?? ""} className="input" />}
              </Field>
            </div>
          </details>
        </>
      )}
    </FormShell>
  );
}

function AttachedFiles({ files }: { files: Document[] }) {
  const [removed, setRemoved] = useState<number[]>([]);
  const [confirming, setConfirming] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const left = files.filter((f) => !removed.includes(f.id));

  const remove = async (id: number) => {
    const result = await deleteDocumentAction(id).catch(() => null);
    if (result?.ok) setRemoved((r) => [...r, id]);
    else setError(result?.message ?? "La suppression a échoué. Réessayez.");
    setConfirming(null);
  };

  if (left.length === 0) return null;
  return (
    <ul className="space-y-1" aria-label="Fichiers joints">
      {left.map((file) => (
        <li key={file.id} className="flex items-center gap-2 text-sm">
          <Paperclip className="size-4 shrink-0 text-muted" aria-hidden />
          <a href={`/api/documents/${file.id}`} target="_blank" rel="noreferrer" className="min-w-0 truncate text-work hover:underline">
            {file.fileName}
          </a>
          {confirming === file.id ? (
            <button type="button" onClick={() => remove(file.id)} className="ml-auto h-10 rounded-md bg-bad px-3 text-xs font-medium whitespace-nowrap text-white">
              Supprimer définitivement
            </button>
          ) : (
            <button
              type="button"
              aria-label={`Supprimer ${file.fileName}`}
              onClick={() => setConfirming(file.id)}
              className="ml-auto grid size-10 shrink-0 place-items-center rounded-md text-muted hover:bg-bad-soft hover:text-bad"
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          )}
        </li>
      ))}
      {error && <li role="alert" className="text-xs text-bad">{error}</li>}
    </ul>
  );
}
