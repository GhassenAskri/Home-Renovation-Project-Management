"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUSES,
} from "@/lib/constants";
import { isIsoDate } from "@/lib/dates";
import { DateInput, Field } from "./fields";
import { Button } from "./ui";

const FILTERS = ["categorie", "statut", "du", "au"];

/** Filters live in the address, so a filtered view can be bookmarked and survives "back". */
export function ExpenseFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [dates, setDates] = useState({ du: params.get("du") ?? "", au: params.get("au") ?? "" });

  const apply = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    startTransition(() => router.replace(`${pathname}?${next}`, { scroll: false }));
  };
  const setDate = (key: "du" | "au") => (value: string) => {
    setDates((d) => ({ ...d, [key]: value }));
    if (!value || isIsoDate(value)) apply({ [key]: value });
  };

  return (
    <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]" aria-busy={pending}>
      <Field label="Catégorie">
        {(c) => (
          <select {...c} className="input" value={params.get("categorie") ?? ""} onChange={(e) => apply({ categorie: e.target.value })}>
            <option value="">Toutes</option>
            {EXPENSE_CATEGORIES.map((v) => <option key={v} value={v}>{CATEGORY_LABELS[v]}</option>)}
          </select>
        )}
      </Field>
      <Field label="Paiement">
        {(c) => (
          <select {...c} className="input" value={params.get("statut") ?? ""} onChange={(e) => apply({ statut: e.target.value })}>
            <option value="">Tous</option>
            {PAYMENT_STATUSES.map((v) => <option key={v} value={v}>{PAYMENT_STATUS_LABELS[v]}</option>)}
          </select>
        )}
      </Field>
      <Field label="Du">{(c) => <DateInput {...c} value={dates.du} onChange={setDate("du")} />}</Field>
      <Field label="Au">{(c) => <DateInput {...c} value={dates.au} onChange={setDate("au")} />}</Field>
      {FILTERS.some((f) => params.has(f)) && (
        <Button
          variant="quiet"
          className="col-span-2 lg:col-span-1"
          onClick={() => {
            setDates({ du: "", au: "" });
            apply(Object.fromEntries(FILTERS.map((f) => [f, ""])));
          }}
        >
          Effacer les filtres
        </Button>
      )}
    </div>
  );
}
