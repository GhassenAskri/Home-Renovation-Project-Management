import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { dataDir, type Db } from "@/db/client";
import { documents } from "@/db/schema";
import type { DocumentKind } from "@/lib/constants";
import { detectMime, MAX_FILE_SIZE } from "@/lib/files";
import type { Tx } from "./contractors";
import { NotFoundError, UserError } from "./errors";

const uploadsDir = () => path.join(dataDir(), "uploads");
export const documentPath = (storedName: string) => path.join(uploadsDir(), storedName);

type Links = { expenseId?: number; contractorId?: number; interventionId?: number };
type CheckedFile = { name: string; bytes: Uint8Array; mimeType: string };

/** Reads and checks every file first, so that a bad one stops the save before anything is written. */
export async function checkFiles(files: File[]): Promise<CheckedFile[]> {
  return Promise.all(
    files.map(async (file) => {
      if (file.size > MAX_FILE_SIZE) throw new UserError(`« ${file.name} » dépasse 10 Mo.`);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const mimeType = detectMime(bytes);
      if (!mimeType)
        throw new UserError(`« ${file.name} » n’est pas un PDF ou une image (JPG, PNG, WebP, HEIC).`);
      return { name: file.name.slice(0, 200), bytes, mimeType };
    }),
  );
}

/** Stored names are random: a name chosen by the sender never becomes a path. */
export async function storeFiles(files: CheckedFile[]) {
  await fs.mkdir(uploadsDir(), { recursive: true });
  const stored: (CheckedFile & { storedName: string })[] = [];
  try {
    for (const file of files) {
      const storedName = randomUUID();
      stored.push({ ...file, storedName });
      await fs.writeFile(documentPath(storedName), file.bytes);
    }
  } catch (error) {
    await removeFiles(stored.map((f) => f.storedName));
    throw error;
  }
  return stored;
}
export type StoredFile = Awaited<ReturnType<typeof storeFiles>>[number];

export function recordDocuments(tx: Tx, files: StoredFile[], kind: DocumentKind, links: Links) {
  if (files.length === 0) return;
  tx.insert(documents)
    .values(
      files.map((f) => ({
        kind,
        fileName: f.name,
        storedName: f.storedName,
        mimeType: f.mimeType,
        sizeBytes: f.bytes.length,
        ...links,
      })),
    )
    .run();
}

export async function removeFiles(storedNames: string[]) {
  await Promise.all(storedNames.map((name) => fs.rm(documentPath(name), { force: true })));
}

export const getDocument = (db: Db, id: number) =>
  db.select().from(documents).where(eq(documents.id, id)).get();

export async function deleteDocument(db: Db, id: number) {
  const doc = db.delete(documents).where(eq(documents.id, id)).returning().get();
  if (!doc) throw new NotFoundError();
  await removeFiles([doc.storedName]);
}
