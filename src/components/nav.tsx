"use client";

import { CalendarDays, HardHat, LayoutDashboard, ReceiptEuro, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AddButton, QuickAddButton } from "./composer";

/** Add a section here and it appears in both the sidebar and the mobile bar. */
const SECTIONS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/depenses", label: "Dépenses", icon: ReceiptEuro },
  { href: "/artisans", label: "Artisans", icon: HardHat },
  { href: "/calendrier", label: "Calendrier", icon: CalendarDays },
];

export function Navigation({ projectName }: { projectName: string }) {
  const pathname = usePathname();
  const isCurrent = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r border-line bg-surface p-4 lg:flex">
        <p className="truncate px-3 pt-2 font-display text-lg font-semibold">{projectName}</p>
        <div className="grid gap-2">
          <AddButton target={{ kind: "expense" }} />
          <AddButton target={{ kind: "intervention" }} variant="secondary" />
        </div>
        <nav aria-label="Navigation principale" className="grid gap-1">
          {SECTIONS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isCurrent(href) ? "page" : undefined}
              className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted hover:bg-canvas hover:text-ink aria-[current=page]:bg-work-soft aria-[current=page]:text-work-dark"
            >
              <Icon className="size-4.5" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
      </aside>

      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 items-center border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {SECTIONS.map(({ href, label, icon: Icon }, i) => (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent(href) ? "page" : undefined}
            className={`grid h-16 content-center justify-items-center gap-1 text-xs font-medium text-muted aria-[current=page]:text-work ${i >= 2 ? "order-3" : "order-1"}`}
          >
            <Icon className="size-5" aria-hidden />
            {href === "/" ? "Accueil" : label}
          </Link>
        ))}
        <QuickAddButton className="order-2 grid size-12 place-items-center justify-self-center rounded-xl bg-work text-white" />
      </nav>
    </>
  );
}
