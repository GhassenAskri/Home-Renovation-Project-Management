"use client";

import { Trash2, TriangleAlert } from "lucide-react";
import { useRef, useState, useTransition, type ReactNode } from "react";
import type { ActionResult } from "@/actions/result";
import { Button } from "./ui";

type Errors = Record<string, string[] | undefined>;

/**
 * Common behaviour of every form: keeps what was typed when saving fails, shows the errors,
 * asks before saving a likely duplicate or deleting, and closes on success.
 */
export function FormShell({
  save,
  remove,
  removeWarning,
  onDone,
  onRemoved = onDone,
  check,
  children,
}: {
  save: (form: FormData) => Promise<ActionResult>;
  remove?: () => Promise<ActionResult>;
  removeWarning?: string;
  onDone: () => void;
  onRemoved?: () => void;
  /** Checked in the browser before sending; returns a message to stop. */
  check?: (form: FormData) => string | null;
  children: (errors: Errors) => ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState<Extract<ActionResult, { ok: false }> | null>(null);
  const [confirmingRemoval, setConfirmingRemoval] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const send = (action: () => Promise<ActionResult>, done: () => void) =>
    startTransition(async () => {
      let result: ActionResult;
      try {
        result = await action();
      } catch {
        result = { ok: false, message: "Connexion impossible. Vos saisies sont conservées, réessayez." };
      }
      if (result.ok) return done();
      setFailure(result);
      if (result.fieldErrors) {
        requestAnimationFrame(() =>
          formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
        );
      }
    });

  const submit = (confirmDuplicate: boolean) => {
    if (pending) return;
    const form = new FormData(formRef.current!);
    const problem = check?.(form);
    if (problem) return setFailure({ ok: false, message: problem });
    if (confirmDuplicate) form.set("confirmDuplicate", "1");
    send(() => save(form), onDone);
  };

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
    >
      <div className="space-y-5 p-5">{children(failure?.fieldErrors ?? {})}</div>

      <div className="sticky bottom-0 border-t border-line bg-surface px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {failure && (
          <div
            role="alert"
            className={`mb-3 flex gap-2 rounded-lg p-3 text-sm ${failure.duplicate ? "bg-warn-soft text-warn" : "bg-bad-soft text-bad"}`}
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {failure.message}
          </div>
        )}
        {confirmingRemoval ? (
          <div className="space-y-3">
            <p className="text-sm">{removeWarning}</p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmingRemoval(false)}>Garder</Button>
              <Button variant="dangerSolid" disabled={pending} onClick={() => send(remove!, onRemoved)}>
                Supprimer
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {remove && (
              <Button variant="danger" className="-ml-3" onClick={() => setConfirmingRemoval(true)}>
                <Trash2 className="size-4" aria-hidden />
                Supprimer
              </Button>
            )}
            <div className="ml-auto">
              {failure?.duplicate ? (
                <Button disabled={pending} onClick={() => submit(true)}>Oui, l’enregistrer aussi</Button>
              ) : (
                <Button type="submit" disabled={pending}>
                  {pending ? "Enregistrement…" : "Enregistrer"}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
