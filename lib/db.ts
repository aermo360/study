import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/db/schema";

export type Db = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { studyDb?: Db };

/** Połączenie tworzone przy pierwszym użyciu, nie przy imporcie (build obrazu nie ma DATABASE_URL). */
function getDb(): Db {
  if (!globalForDb.studyDb) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    globalForDb.studyDb = drizzle({ client: new Pool({ connectionString, max: 5 }), schema });
  }
  return globalForDb.studyDb;
}

export const db: Db = new Proxy({} as Db, {
  get(_target, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
