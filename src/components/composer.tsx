"use client";

import { CalendarPlus, Pencil, Plus, ReceiptEuro, UserPlus } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { saveProjectAction } from "@/actions/project";
import type { Contractor, Document, Expense, Intervention, Project } from "@/db/schema";
import { centsToInput } from "@/lib/money";
import { ContractorForm } from "./contractor-form";
import { DeleteExpense } from "./delete-expense";
import { ExpenseForm, type ExpensePreset } from "./expense-form";
import { Field, MoneyInput, type Option } from "./fields";
import { FormShell } from "./form-shell";
import { InterventionForm, type InterventionPreset } from "./intervention-form";
import { Modal } from "./modal";
import { Button, buttonClass } from "./ui";

type Target =
  | { kind: "choose" }
  | { kind: "project" }
  | { kind: "expense"; expense?: Expense; files?: Document[]; preset?: ExpensePreset }
  | { kind: "delete-expense"; expense: Expense; fileCount: number }
  | { kind: "intervention"; intervention?: Intervention; preset?: InterventionPreset }
  | { kind: "contractor"; contractor?: Contractor };

const ComposerContext = createContext<(target: Target) => void>(() => {});

/** Opens any add or edit form from anywhere in the application. */
export const useComposer = () => useContext(ComposerContext);

export function ComposerProvider({
  project,
  contractors,
  interventions,
  children,
}: {
  project: Project;
  contractors: Option[];
  interventions: Option[];
  children: ReactNode;
}) {
  const [target, setTarget] = useState<Target | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const close = () => setTarget(null);
  /** The page of a deleted item no longer exists. */
  const leaveTo = (list: string) => () => {
    close();
    if (pathname.startsWith(`${list}/`)) router.push(list);
  };

  const title = useMemo(() => {
    switch (target?.kind) {
      case "project": return "Mon projet";
      case "expense": return target.expense ? "Modifier la dépense" : "Nouvelle dépense";
      case "delete-expense": return "Supprimer la dépense ?";
      case "intervention": return target.intervention ? "Modifier l’intervention" : "Nouvelle intervention";
      case "contractor": return target.contractor ? "Modifier l’artisan" : "Nouvel artisan";
      default: return "Ajouter";
    }
  }, [target]);

  return (
    <ComposerContext value={setTarget}>
      {children}
      {target && (
        <Modal key={target.kind} title={title} onClose={close}>
          {target.kind === "choose" && (
            <div className="grid gap-2 p-5">
              <Button onClick={() => setTarget({ kind: "expense" })}>
                <ReceiptEuro className="size-4" aria-hidden /> Une dépense
              </Button>
              <Button onClick={() => setTarget({ kind: "intervention" })}>
                <CalendarPlus className="size-4" aria-hidden /> Une intervention
              </Button>
              <Button variant="secondary" onClick={() => setTarget({ kind: "contractor" })}>
                <UserPlus className="size-4" aria-hidden /> Un artisan
              </Button>
            </div>
          )}
          {target.kind === "expense" && (
            <ExpenseForm {...target} contractors={contractors} interventions={interventions} onDone={close} />
          )}
          {target.kind === "delete-expense" && <DeleteExpense {...target} onDone={close} />}
          {target.kind === "intervention" && (
            <InterventionForm {...target} contractors={contractors} onDone={close} onRemoved={leaveTo("/calendrier")} />
          )}
          {target.kind === "contractor" && (
            <ContractorForm {...target} onDone={close} onRemoved={leaveTo("/artisans")} />
          )}
          {target.kind === "project" && (
            <FormShell save={saveProjectAction} onDone={close}>
              {(errors) => (
                <>
                  <Field label="Nom du projet" errors={errors.name}>
                    {(c) => <input {...c} name="name" defaultValue={project.name} className="input" />}
                  </Field>
                  <Field label="Budget initial estimé" errors={errors.initialBudgetCents}>
                    {(c) => (
                      <MoneyInput {...c} name="initialBudgetCents" autoFocus defaultValue={centsToInput(project.initialBudgetCents)} />
                    )}
                  </Field>
                </>
              )}
            </FormShell>
          )}
        </Modal>
      )}
    </ComposerContext>
  );
}

const ADD = {
  expense: [ReceiptEuro, "Ajouter une dépense"],
  intervention: [CalendarPlus, "Ajouter une intervention"],
  contractor: [UserPlus, "Ajouter un artisan"],
} as const;

export function AddButton({
  target,
  variant,
}: {
  target: Extract<Target, { kind: keyof typeof ADD }>;
  variant?: "primary" | "secondary" | "quiet";
}) {
  const open = useComposer();
  const [Icon, label] = ADD[target.kind];
  return (
    <Button variant={variant} onClick={() => open(target)}>
      <Icon className="size-4" aria-hidden />
      {label}
    </Button>
  );
}

/** Opens the edit form, or any other target, from a server-rendered page. */
export function OpenButton({
  target,
  children = "Modifier",
  variant = "secondary",
}: {
  target: Target;
  children?: ReactNode;
  variant?: "primary" | "secondary" | "quiet";
}) {
  const open = useComposer();
  return (
    <button type="button" onClick={() => open(target)} className={buttonClass(variant)}>
      <Pencil className="size-4" aria-hidden />
      {children}
    </button>
  );
}

export function QuickAddButton({ className }: { className: string }) {
  const open = useComposer();
  return (
    <button type="button" aria-label="Ajouter" onClick={() => open({ kind: "choose" })} className={className}>
      <Plus className="size-6" aria-hidden />
    </button>
  );
}
