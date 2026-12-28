import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

export const dataDir = () => path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR ?? "./data");

/** better-sqlite3 13 needs Node-API 10 (Node 22.14). On older versions it crashes the process. */
function assertNodeVersion() {
  if (Number(process.versions.napi) < 10) {
    throw new Error(
      `Node.js ${process.versions.node} est trop ancien : installez la version 22.14 ou plus récente (https://nodejs.org).`,
    );
  }
}

export function openDatabase(file: string) {
  assertNodeVersion();
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.resolve("./drizzle") });
  return db;
}

export type Db = ReturnType<typeof openDatabase>;

// Survives hot reloads in development.
const cache = globalThis as unknown as { renovationDb?: Db };

/** Opens the database on first use and applies pending migrations. */
export function getDb(): Db {
  if (!cache.renovationDb) {
    fs.mkdirSync(dataDir(), { recursive: true });
    cache.renovationDb = openDatabase(path.join(dataDir(), "renovation.db"));
  }
  return cache.renovationDb;
}
