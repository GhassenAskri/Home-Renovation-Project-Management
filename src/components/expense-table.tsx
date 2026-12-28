"use client";

import { ArrowDown, ArrowUp, Download, Paperclip, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import type { Document } from "@/db/schema";
import { CATEGORY_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { formatEuros } from "@/lib/money";
import type { ExpenseRow, ExpenseSort } from "@/server/expenses";
import { useComposer } from "./composer";
import { PaymentBadge } from "./ui";

export type ExpenseGroup = { title: string; totalCents: number; rows: ExpenseRow[] };
type Sorting = { by: ExpenseSort; direction: "asc" | "desc"; hrefs: Record<ExpenseSort, string> };

/** A table where there is room for it, a list otherwise. Pass `groups` or `rows`. */
export function ExpenseTable({
  rows = [],
  groups,
  sorting,
  hideContractor = false,
  compact = false,
}: {
  rows?: ExpenseRow[];
  groups?: ExpenseGroup[];
  sorting?: Sorting;
  hideContractor?: boolean;
  /** Leaves out contractor and files, for a narrow panel. */
  compact?: boolean;
}) {
  const open = useComposer();
  const edit = (row: ExpenseRow) => open({ kind: "expense", expense: row.expense, files: row.files });
  const showContractor = !hideContractor && !compact;
  const columns = 6 + Number(showContractor) + Number(!compact);
  const sections = groups ?? [{ title: "", totalCents: 0, rows }];

  return (
    <div className="@container">
      <table className={`hidden w-full text-sm ${compact ? "@2xl:table" : "@4xl:table"}`}>
        <thead>
          <tr className="border-b border-line text-left text-muted">
            <Th sorting={sorting} by="date">Date</Th>
            <Th sorting={sorting} by="title">Intitulé</Th>
            <Th sorting={sorting} by="category">Catégorie</Th>
            {showContractor && <Th sorting={sorting} by="contractor">Artisan</Th>}
            <Th sorting={sorting} by="status">Paiement</Th>
            {!compact && <th className="px-2 py-2 font-medium">Facture</th>}
            <Th sorting={sorting} by="amount" right>Montant</Th>
            <th className="w-0"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {sections.map((group) => (
            <Fragment key={group.title}>
              {group.title && (
                <tr className="border-b border-line bg-canvas">
                  <th colSpan={columns - 2} scope="rowgroup" className="px-2 py-2.5 text-left font-semibold">
                    {group.title}
                  </th>
                  <td className="px-2 py-2.5 text-right font-semibold tabular-nums">{formatEuros(group.totalCents)}</td>
                  <td />
                </tr>
              )}
              {group.rows.map((row) => (
                <tr key={row.expense.id} className="border-b border-line last:border-0 hover:bg-canvas/70">
                  <td className="px-2 py-3 whitespace-nowrap tabular-nums">{formatDate(row.expense.date)}</td>
                  <td className="max-w-72 px-2 py-3">
                    <button type="button" onClick={() => edit(row)} className="max-w-full rounded text-left font-medium hover:text-work hover:underline">
                      {row.expense.title}
                    </button>
                    {row.interventionTitle && (
                      <Link href={`/calendrier/${row.expense.interventionId}`} className="block truncate text-xs text-muted hover:underline">
                        {row.interventionTitle}
                      </Link>
                    )}
                  </td>
                  <td className="px-2 py-3">{CATEGORY_LABELS[row.expense.category]}</td>
                  {showContractor && (
                    <td className="px-2 py-3">
                      {row.contractorName && (
                        <Link href={`/artisans/${row.expense.contractorId}`} className="hover:text-work hover:underline">
                          {row.contractorName}
                        </Link>
                      )}
                    </td>
                  )}
                  <td className="px-2 py-3"><PaymentBadge status={row.expense.status} /></td>
                  {!compact && <td className="px-2 py-1"><Files files={row.files} /></td>}
                  <td className="px-2 py-3 text-right"><Amount row={row} /></td>
                  <td className="py-1"><RowActions row={row} onEdit={() => edit(row)} /></td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>

      <div className={compact ? "@2xl:hidden" : "@4xl:hidden"}>
        {sections.map((group) => (
          <section key={group.title}>
            {group.title && (
              <h3 className="mt-3 flex justify-between gap-4 rounded-lg bg-canvas px-3 py-2 text-sm font-semibold">
                {group.title}
                <span className="tabular-nums">{formatEuros(group.totalCents)}</span>
              </h3>
            )}
            <ul className="divide-y divide-line">
              {group.rows.map((row) => (
                <li key={row.expense.id} className="py-3">
                  <button type="button" onClick={() => edit(row)} className="flex w-full justify-between gap-4 rounded text-left text-sm">
                    <span className="min-w-0">
                      <span className="block font-medium">{row.expense.title}</span>
                      <span className="block text-xs text-muted">
                        {[formatDate(row.expense.date), CATEGORY_LABELS[row.expense.category], !hideContractor && row.contractorName]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </span>
                    <Amount row={row} />
                  </button>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <PaymentBadge status={row.expense.status} />
                    <RowActions row={row} onEdit={() => edit(row)} />
                  </div>
                  <Files files={row.files} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function RowActions({ row: { expense, files }, onEdit }: { row: ExpenseRow; onEdit: () => void }) {
  const open = useComposer();
  const style = "grid size-11 place-items-center rounded-lg text-muted @4xl:size-9";
  return (
    <div className="flex justify-end">
      <button
        type="button"
        title="Modifier"
        aria-label={`Modifier ${expense.title}`}
        onClick={onEdit}
        className={`${style} hover:bg-work-soft hover:text-work`}
      >
        <Pencil className="size-4" aria-hidden />
      </button>
      <button
        type="button"
        title="Supprimer"
        aria-label={`Supprimer ${expense.title}`}
        onClick={() => open({ kind: "delete-expense", expense, fileCount: files.length })}
        className={`${style} hover:bg-bad-soft hover:text-bad`}
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </div>
  );
}

function Amount({ row: { expense } }: { row: ExpenseRow }) {
  return (
    <span className="shrink-0 text-right whitespace-nowrap tabular-nums">
      <span className="block font-medium">{formatEuros(expense.amountCents)}</span>
      {expense.status === "partial" && (
        <span className="block text-xs text-muted">dont {formatEuros(expense.paidCents)} payés</span>
      )}
    </span>
  );
}

function Files({ files }: { files: Document[] }) {
  return (
    <ul>
      {files.map((f) => (
        <li key={f.id} className="flex items-center">
          <a
            href={`/api/documents/${f.id}`}
            target="_blank"
            rel="noreferrer"
            className="flex h-9 min-w-0 items-center gap-1.5 rounded text-work hover:underline"
          >
            <Paperclip className="size-3.5 shrink-0" aria-hidden />
            <span className="max-w-28 truncate text-xs">{f.fileName}</span>
          </a>
          <a
            href={`/api/documents/${f.id}?download=1`}
            aria-label={`Télécharger ${f.fileName}`}
            className="grid size-9 shrink-0 place-items-center rounded text-muted hover:text-work"
          >
            <Download className="size-3.5" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}

function Th({
  sorting,
  by,
  right = false,
  children,
}: {
  sorting?: Sorting;
  by: ExpenseSort;
  right?: boolean;
  children: string;
}) {
  const active = sorting?.by === by;
  const Arrow = sorting?.direction === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      className={`px-2 py-2 font-medium ${right ? "text-right" : ""}`}
      aria-sort={active ? (sorting.direction === "asc" ? "ascending" : "descending") : undefined}
    >
      {sorting ? (
        <Link href={sorting.hrefs[by]} scroll={false} className={`inline-flex items-center gap-1 rounded hover:text-ink ${active ? "text-ink" : ""}`}>
          {children}
          {active && <Arrow className="size-3.5" aria-hidden />}
        </Link>
      ) : (
        children
      )}
    </th>
  );
}
