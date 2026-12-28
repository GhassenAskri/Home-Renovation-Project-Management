import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

export const dataDir = () => path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR ?? "./data");

export function openDatabase(file: string) {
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
