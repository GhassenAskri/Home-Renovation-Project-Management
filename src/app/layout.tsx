import type { Metadata, Viewport } from "next";
import { ComposerProvider } from "@/components/composer";
import { Navigation } from "@/components/nav";
import { getDb } from "@/db/client";
import { formatDate } from "@/lib/dates";
import { listContractors } from "@/server/contractors";
import { listInterventions } from "@/server/interventions";
import { getProject } from "@/server/project";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Suivi de chantier", template: "%s · Suivi de chantier" },
  description: "Budget, dépenses, artisans et interventions de la rénovation.",
};
export const viewport: Viewport = { themeColor: "#f3f5f7", viewportFit: "cover" };

// Figures always come from the database, never from a build-time copy.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const db = getDb();
  const project = getProject(db);
  return (
    <html lang="fr">
      <body className="font-sans antialiased">
        <ComposerProvider
          project={project}
          contractors={listContractors(db).map(({ contractor: c }) => ({
            id: c.id,
            label: c.trade ? `${c.name} (${c.trade})` : c.name,
          }))}
          interventions={listInterventions(db)
            .reverse()
            .map(({ intervention: i }) => ({ id: i.id, label: `${i.title}, ${formatDate(i.startsAt)}` }))}
        >
          <div className="lg:flex">
            <Navigation projectName={project.name} />
            <main className="mx-auto w-full max-w-7xl min-w-0 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12">
              {children}
            </main>
          </div>
        </ComposerProvider>
      </body>
    </html>
  );
}
