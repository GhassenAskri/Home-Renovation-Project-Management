"use server";

import { getDb } from "@/db/client";
import { formatDate } from "@/lib/dates";
import { formatEuros } from "@/lib/money";
import { expenseSchema } from "@/lib/validation";
import { checkFiles, deleteDocument, removeFiles, storeFiles } from "@/server/documents";
import { deleteExpense, findLikelyDuplicate, saveExpense } from "@/server/expenses";
import { idSchema, invalid, run, type ActionResult } from "./result";

export async function saveExpenseAction(id: number | null, form: FormData): Promise<ActionResult> {
  return run(async () => {
    const parsed = expenseSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return invalid(parsed.error);
    const expenseId = id === null ? undefined : idSchema.parse(id);
    const db = getDb();

    if (expenseId === undefined && form.get("confirmDuplicate") !== "1") {
      const twin = findLikelyDuplicate(db, parsed.data);
      if (twin) {
        return {
          ok: false,
          duplicate: true,
          message: `« ${twin.title} » existe déjà : ${formatEuros(twin.amountCents)} le ${formatDate(twin.date)}. Est-ce une autre dépense ?`,
        };
      }
    }

    // An untouched file input submits one empty, nameless file.
    const uploads = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    const stored = await storeFiles(await checkFiles(uploads));
    try {
      return { ok: true, id: saveExpense(db, parsed.data, expenseId, stored) };
    } catch (error) {
      await removeFiles(stored.map((f) => f.storedName));
      throw error;
    }
  });
}

export async function deleteExpenseAction(id: number): Promise<ActionResult> {
  return run(async () => {
    await removeFiles(deleteExpense(getDb(), idSchema.parse(id)));
    return { ok: true };
  });
}

export async function deleteDocumentAction(id: number): Promise<ActionResult> {
  return run(async () => {
    await deleteDocument(getDb(), idSchema.parse(id));
    return { ok: true };
  });
}
