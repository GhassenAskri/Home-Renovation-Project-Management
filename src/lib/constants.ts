export const EXPENSE_CATEGORIES = [
  "plumbing",
  "electricity",
  "masonry",
  "roofing",
  "materials",
  "furniture",
  "other",
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  plumbing: "Plomberie",
  electricity: "Électricité",
  masonry: "Maçonnerie",
  roofing: "Toiture",
  materials: "Matériaux",
  furniture: "Mobilier",
  other: "Autre",
};

export const PAYMENT_STATUSES = ["paid", "partial", "unpaid"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  paid: "Payée",
  partial: "Partiellement payée",
  unpaid: "À payer",
};

export const PAYMENT_METHODS = ["card", "transfer", "check", "cash", "debit", "other"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card: "Carte bancaire",
  transfer: "Virement",
  check: "Chèque",
  cash: "Espèces",
  debit: "Prélèvement",
  other: "Autre",
};

export const INTERVENTION_STATUSES = ["planned", "in_progress", "completed", "cancelled"] as const;
export type InterventionStatus = (typeof INTERVENTION_STATUSES)[number];
export const INTERVENTION_STATUS_LABELS: Record<InterventionStatus, string> = {
  planned: "Planifiée",
  in_progress: "En cours",
  completed: "Terminée",
  cancelled: "Annulée",
};

export const DOCUMENT_KINDS = ["invoice", "quote", "contract", "technical", "photo"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

/** Suggestions only: the type of work is free text. */
export const TRADE_SUGGESTIONS = [
  "Plomberie",
  "Électricité",
  "Maçonnerie",
  "Toiture",
  "Menuiserie",
  "Peinture",
  "Carrelage",
  "Isolation",
  "Chauffage",
  "Architecte",
  "Fournisseur de matériaux",
];
