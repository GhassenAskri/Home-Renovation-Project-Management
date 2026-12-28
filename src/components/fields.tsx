"use client";

import { CalendarDays } from "lucide-react";
import { useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { formatDate, isIsoDate, parseFrenchDate } from "@/lib/dates";

type Control = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

export function Field({
  label,
  hint,
  errors,
  optional,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  errors?: string[];
  optional?: boolean;
  className?: string;
  children: (control: Control) => ReactNode;
}) {
  const id = useId();
  const note = errors?.[0] ?? hint;
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-muted"> (facultatif)</span>}
      </label>
      {children({
        id,
        "aria-invalid": errors ? true : undefined,
        "aria-describedby": note ? `${id}-note` : undefined,
      })}
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-xs ${errors ? "text-bad" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export function MoneyInput(props: ComponentProps<"input">) {
  return (
    <div className="relative">
      <input {...props} inputMode="decimal" autoComplete="off" className="input pr-8 tabular-nums" />
      <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm text-muted" aria-hidden>
        €
      </span>
    </div>
  );
}

/**
 * Always JJ/MM/AAAA. A plain date input follows the browser's language instead, so it is only
 * used here for its calendar. The value is "YYYY-MM-DD", or the raw text while it is not a date,
 * so that validation refuses what is on screen instead of keeping an older date silently.
 */
export function DateInput({
  name,
  value,
  onChange,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange"> & {
  value: string;
  onChange: (value: string) => void;
}) {
  const display = (v: string) => (isIsoDate(v) ? formatDate(v) : v);
  const [text, setText] = useState(display(value));
  const [shown, setShown] = useState(value);
  const picker = useRef<HTMLInputElement>(null);

  // The value changed from outside (reset, or a linked field).
  if (value !== shown) {
    setShown(value);
    setText(display(value));
  }

  const emit = (next: string) => {
    setShown(next);
    onChange(next);
  };
  const type = (next: string) => {
    // Adds the slashes while typing digits, but leaves deletions alone.
    const typing = next.length > text.length && next.startsWith(text);
    const formatted = typing && /^(\d{2}|\d{2}\/\d{2})$/.test(next) ? `${next}/` : next;
    setText(formatted);
    emit(parseFrenchDate(formatted) ?? formatted);
  };

  return (
    <div className="relative">
      <input
        {...props}
        value={text}
        onChange={(e) => type(e.target.value)}
        inputMode="numeric"
        autoComplete="off"
        placeholder="JJ/MM/AAAA"
        maxLength={10}
        className="input pr-11 tabular-nums"
      />
      {name && <input type="hidden" name={name} value={value} />}
      <input
        ref={picker}
        type="date"
        tabIndex={-1}
        aria-hidden
        value={isIsoDate(value) ? value : ""}
        onChange={(e) => {
          if (!e.target.value) return;
          setText(formatDate(e.target.value));
          emit(e.target.value);
        }}
        className="pointer-events-none absolute right-0 bottom-0 h-px w-10 opacity-0"
      />
      <button
        type="button"
        aria-label="Ouvrir le calendrier"
        onClick={() => picker.current?.showPicker()}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-muted hover:text-work"
      >
        <CalendarDays className="size-4" aria-hidden />
      </button>
    </div>
  );
}

/** One-tap choice, faster than a drop-down for short lists. */
export function ChoiceChips<T extends string>({
  legend,
  name,
  options,
  labels,
  defaultValue,
  onChange,
  errors,
}: {
  legend: string;
  name: string;
  options: readonly T[];
  labels: Record<T, string>;
  defaultValue?: T;
  onChange?: (value: T) => void;
  errors?: string[];
}) {
  const id = useId();
  return (
    <fieldset aria-describedby={errors ? id : undefined}>
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="flex h-11 cursor-pointer items-center rounded-lg border border-field px-3 text-sm hover:border-work has-checked:border-work has-checked:bg-work has-checked:font-medium has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-work sm:h-9"
          >
            <input
              type="radio"
              name={name}
              value={option}
              defaultChecked={option === defaultValue}
              onChange={() => onChange?.(option)}
              className="sr-only"
            />
            {labels[option]}
          </label>
        ))}
      </div>
      {errors && <p id={id} className="mt-1.5 text-xs text-bad">{errors[0]}</p>}
    </fieldset>
  );
}

export type Option = { id: number; label: string };

const NEW = "new";

/** Picks a contractor, or creates one by name without leaving the form. */
export function ContractorField({
  options,
  defaultValue,
  errors,
  label = "Artisan ou fournisseur",
}: {
  options: Option[];
  defaultValue?: number | null;
  errors?: string[];
  label?: string;
}) {
  const [choice, setChoice] = useState(String(defaultValue ?? ""));
  return (
    <Field label={label} optional errors={errors}>
      {(control) => (
        <div className="space-y-2">
          <select {...control} className="input" value={choice} onChange={(e) => setChoice(e.target.value)}>
            <option value="">Aucun</option>
            <option value={NEW}>+ Nouveau…</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>{o.label}</option>
            ))}
          </select>
          <input type="hidden" name="contractorId" value={choice === NEW ? "" : choice} />
          {choice === NEW && (
            <input
              name="newContractorName"
              aria-label="Nom du nouvel artisan ou fournisseur"
              placeholder="Nom ou entreprise"
              autoFocus
              required
              className="input"
            />
          )}
        </div>
      )}
    </Field>
  );
}
