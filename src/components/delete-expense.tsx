"use client";

import { useState, useTransition } from "react";
import { deleteExpenseAction } from "@/actions/expenses";
import type { Expense } from "@/db/schema";
import { formatDate } from "@/lib/dates";
import { formatEuros } from "@/lib/money";
import { Button } from "./ui";

export function DeleteExpense({
  expense,
  fileCount,
  onDone,
}: {
  expense: Expense;
  fileCount: number;
  onDone: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const remove = () =>
    startTransition(async () => {
      const result = await deleteExpenseAction(expense.id).catch(() => null);
      if (result?.ok) onDone();
      else setError(result?.message ?? "Connexion impossible. Réessayez.");
    });

  return (
    <div className="space-y-5 p-5">
      <div className="space-y-2 text-sm">
        <p className="text-base font-medium">{expense.title}</p>
        <p className="text-muted">
          {formatEuros(expense.amountCents)}, le {formatDate(expense.date)}
        </p>
        <p>
          {fileCount === 0
            ? "La suppression est définitive."
            : `La suppression est définitive, ${fileCount === 1 ? "facture jointe comprise" : "factures jointes comprises"}.`}
        </p>
      </div>
      {error && <p role="alert" className="rounded-lg bg-bad-soft p-3 text-sm text-bad">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>Garder</Button>
        <Button variant="dangerSolid" disabled={pending} onClick={remove}>
          {pending ? "Suppression…" : "Supprimer"}
        </Button>
      </div>
    </div>
  );
}
