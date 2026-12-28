import { z } from "zod";
import {
  EXPENSE_CATEGORIES,
  INTERVENTION_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from "./constants";
import { isIsoDate, isIsoDateTime } from "./dates";
import { parseEuros } from "./money";

const requiredText = (message: string) =>
  z.string({ error: message }).trim().min(1, message).max(200, "200 caractères au maximum.");

const optionalText = (max = 200) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères au maximum.`)
    .nullish()
    .transform((v) => v || null);

const optionalId = z
  .string()
  .nullish()
  .transform((v) => (v ? Number(v) : null))
  .refine((v) => v === null || (Number.isInteger(v) && v > 0), "Choix invalide.");

const AMOUNT_HINT = "Montant invalide. Exemple : 1250,50";

const optionalAmount = z
  .string()
  .nullish()
  .transform((v, ctx) => {
    if (!v?.trim()) return null;
    const cents = parseEuros(v);
    if (cents === null) ctx.addIssue({ code: "custom", message: AMOUNT_HINT });
    return cents;
  });

const requiredAmount = (missing: string) =>
  optionalAmount.transform((cents, ctx) => {
    if (cents === null || cents <= 0) {
      ctx.addIssue({ code: "custom", message: missing });
      return z.NEVER;
    }
    return cents;
  });

const isoDate = z.string().refine(isIsoDate, "Date invalide. Format : JJ/MM/AAAA");
const isoDateTime = z
  .string()
  .refine(isIsoDateTime, "Date ou heure invalide. Format : JJ/MM/AAAA");

export const expenseSchema = z
  .object({
    title: requiredText("Indiquez un intitulé."),
    amount: requiredAmount("Indiquez un montant supérieur à 0."),
    date: isoDate,
    category: z.enum(EXPENSE_CATEGORIES, "Choisissez une catégorie."),
    status: z.enum(PAYMENT_STATUSES, "Choisissez un statut."),
    paid: optionalAmount,
    paymentMethod: z
      .enum(PAYMENT_METHODS)
      .or(z.literal(""))
      .nullish()
      .transform((v) => v || null),
    contractorId: optionalId,
    newContractorName: optionalText(),
    interventionId: optionalId,
    notes: optionalText(5000),
  })
  .transform(({ amount, paid, ...rest }, ctx) => {
    let paidCents = rest.status === "paid" ? amount : 0;
    if (rest.status === "partial") {
      if (paid === null || paid <= 0 || paid >= amount) {
        ctx.addIssue({
          code: "custom",
          path: ["paid"],
          message: "Le montant déjà payé doit être compris entre 0 et le montant total.",
        });
        return z.NEVER;
      }
      paidCents = paid;
    }
    return { ...rest, amountCents: amount, paidCents };
  });

export const contractorSchema = z.object({
  name: requiredText("Indiquez un nom."),
  trade: optionalText(),
  phone: optionalText(40),
  email: z
    .email("Adresse e-mail invalide.")
    .or(z.literal(""))
    .nullish()
    .transform((v) => v || null),
  address: optionalText(500),
  notes: optionalText(5000),
});

export const scheduleSchema = z
  .object({ startsAt: isoDateTime, endsAt: isoDateTime })
  .refine((v) => v.endsAt > v.startsAt, {
    path: ["endsAt"],
    message: "La fin doit être après le début.",
  });

export const interventionSchema = z
  .object({
    title: requiredText("Indiquez un intitulé."),
    description: optionalText(5000),
    contractorId: optionalId,
    newContractorName: optionalText(),
    startsAt: isoDateTime,
    endsAt: isoDateTime,
    status: z.enum(INTERVENTION_STATUSES, "Choisissez un statut."),
    estimatedCostCents: optionalAmount,
    actualCostCents: optionalAmount,
    notes: optionalText(5000),
  })
  .refine((v) => v.endsAt > v.startsAt, {
    path: ["endsAt"],
    message: "La fin doit être après le début.",
  });

export const projectSchema = z.object({
  name: requiredText("Indiquez un nom."),
  initialBudgetCents: requiredAmount("Indiquez un budget supérieur à 0."),
});

export type ExpenseInput = z.output<typeof expenseSchema>;
export type ContractorInput = z.output<typeof contractorSchema>;
export type InterventionInput = z.output<typeof interventionSchema>;
export type ProjectInput = z.output<typeof projectSchema>;
