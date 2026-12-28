import type { Db } from "@/db/client";
import { project, type Project } from "@/db/schema";
import type { ProjectInput } from "@/lib/validation";

const DEFAULT: Project = { id: 1, name: "Ma maison", initialBudgetCents: null };

export const getProject = (db: Db): Project => db.select().from(project).get() ?? DEFAULT;

export function saveProject(db: Db, input: ProjectInput) {
  db.insert(project)
    .values({ id: 1, ...input })
    .onConflictDoUpdate({ target: project.id, set: input })
    .run();
}
