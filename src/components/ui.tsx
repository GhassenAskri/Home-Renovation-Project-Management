import {
  Ban,
  CalendarClock,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  Hammer,
  type LucideIcon,
} from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import {
  INTERVENTION_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type InterventionStatus,
  type PaymentStatus,
} from "@/lib/constants";

const VARIANTS = {
  primary: "bg-work text-white hover:bg-work-dark",
  secondary: "border border-line bg-surface text-ink hover:border-field",
  quiet: "text-work hover:bg-work-soft",
  danger: "text-bad hover:bg-bad-soft",
  dangerSolid: "bg-bad text-white hover:brightness-90",
};

export const buttonClass = (variant: keyof typeof VARIANTS = "primary") =>
  `inline-flex h-11 sm:h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-60 ${VARIANTS[variant]}`;

export function Button({
  variant,
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof VARIANTS }) {
  return <button type="button" className={`${buttonClass(variant)} ${className}`} {...props} />;
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`min-w-0 rounded-xl border border-line bg-surface p-4 sm:p-5 ${className}`}>
      {title && (
        <div className="mb-4 flex min-h-6 items-center justify-between gap-4">
          <h2 className="text-base font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 py-4 text-sm text-muted">
      <p className="max-w-prose">{children}</p>
      {action}
    </div>
  );
}

function Badge({ icon: Icon, tone, children }: { icon: LucideIcon; tone: string; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${tone}`}
    >
      <Icon className="size-3.5" aria-hidden />
      {children}
    </span>
  );
}

const PAYMENT_BADGES: Record<PaymentStatus, [LucideIcon, string]> = {
  paid: [CircleCheck, "bg-ok-soft text-ok"],
  partial: [CircleDashed, "bg-warn-soft text-warn"],
  unpaid: [CircleAlert, "bg-bad-soft text-bad"],
};

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const [icon, tone] = PAYMENT_BADGES[status];
  return (
    <Badge icon={icon} tone={tone}>
      {/* The full label is too wide for a table; the paid part is shown next to the amount. */}
      {status === "partial" ? "Partielle" : PAYMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

export const INTERVENTION_ICONS: Record<InterventionStatus, LucideIcon> = {
  planned: CalendarClock,
  in_progress: Hammer,
  completed: CircleCheck,
  cancelled: Ban,
};

export function InterventionBadge({ status }: { status: InterventionStatus }) {
  return (
    <Badge icon={INTERVENTION_ICONS[status]} tone={`swatch-${status}`}>
      {INTERVENTION_STATUS_LABELS[status]}
    </Badge>
  );
}
