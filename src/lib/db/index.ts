import { SCHEMA_STATEMENTS } from "./schema";

export type SqlValue = string | number | null;

export interface Db {
  all<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T[]>;
  first<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T | null>;
  run(sql: string, params?: SqlValue[]): Promise<void>;
  batch(statements: Array<{ sql: string; params?: SqlValue[] }>): Promise<void>;
}

const globalForDb = globalThis as unknown as {
  __guidmLocalDb?: Promise<Db>;
};

// Les liaisons D1 sont liées à la requête : on ne conserve jamais le wrapper
// (ni la promesse de migration) d'une requête à l'autre. Le drapeau évite de
// rejouer les DDL à chaque appel dans un même isolate.
let d1Migrated = false;

function getBuiltin(id: string): unknown {
  const processAny = process as unknown as {
    getBuiltinModule?: (name: string) => unknown;
  };
  try {
    return processAny.getBuiltinModule?.(id) ?? null;
  } catch {
    return null;
  }
}

async function createLocalDb(): Promise<Db> {
  const sqlite = getBuiltin("node:sqlite") as {
    DatabaseSync: new (path: string) => {
      prepare(sql: string): {
        all(...params: SqlValue[]): Record<string, unknown>[];
        run(...params: SqlValue[]): unknown;
      };
      exec(sql: string): void;
    };
  } | null;
  const fs = getBuiltin("node:fs") as {
    mkdirSync(path: string, options: { recursive: boolean }): void;
    existsSync(path: string): boolean;
  } | null;

  if (!sqlite || !fs) {
    throw new Error(
      "Aucune base de données disponible : D1 est absent et Node n'expose pas node:sqlite (Node 22.5 ou supérieur requis).",
    );
  }

  const dir = ".data";
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const file = `${dir}/guidm.db`;
  const db = new sqlite.DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  return {
    async all<T>(sql: string, params: SqlValue[] = []) {
      return db.prepare(sql).all(...params) as T[];
    },
    async first<T>(sql: string, params: SqlValue[] = []) {
      const rows = db.prepare(sql).all(...params) as T[];
      return rows[0] ?? null;
    },
    async run(sql: string, params: SqlValue[] = []) {
      db.prepare(sql).run(...params);
    },
    async batch(statements) {
      for (const statement of statements) {
        db.prepare(statement.sql).run(...(statement.params ?? []));
      }
    },
  };
}

async function createD1Db(): Promise<Db | null> {
  try {
    const mod = await import("@opennextjs/cloudflare");
    const context = (await mod.getCloudflareContext({ async: true })) as {
      env?: { DB?: unknown };
    };
    const d1 = context?.env?.DB as
      | {
          prepare(sql: string): {
            bind(...params: SqlValue[]): {
              all(): Promise<{ results?: unknown[] }>;
              run(): Promise<unknown>;
            };
          };
          batch(statements: unknown[]): Promise<unknown>;
        }
      | undefined;
    if (!d1) return null;

    return {
      async all<T>(sql: string, params: SqlValue[] = []) {
        const result = await d1.prepare(sql).bind(...params).all();
        return (result.results ?? []) as T[];
      },
      async first<T>(sql: string, params: SqlValue[] = []) {
        const result = await d1.prepare(sql).bind(...params).all();
        const rows = (result.results ?? []) as T[];
        return rows[0] ?? null;
      },
      async run(sql: string, params: SqlValue[] = []) {
        await d1.prepare(sql).bind(...params).run();
      },
      async batch(statements) {
        const prepared = statements.map((s) => d1.prepare(s.sql).bind(...(s.params ?? [])));
        await d1.batch(prepared);
      },
    };
  } catch {
    return null;
  }
}

async function migrate(db: Db): Promise<void> {
  for (const statement of SCHEMA_STATEMENTS) {
    await db.run(statement);
  }
}

export async function getDb(): Promise<Db> {
  const d1 = await createD1Db();
  if (d1) {
    if (!d1Migrated) {
      await migrate(d1);
      d1Migrated = true;
    }
    return d1;
  }

  if (!globalForDb.__guidmLocalDb) {
    globalForDb.__guidmLocalDb = (async () => {
      const db = await createLocalDb();
      await migrate(db);
      return db;
    })().catch((error) => {
      globalForDb.__guidmLocalDb = undefined;
      throw error;
    });
  }
  return globalForDb.__guidmLocalDb;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(): string {
  return crypto.randomUUID();
}
