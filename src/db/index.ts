import { Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

type SchemaDb = NeonDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  neonPool?: Pool;
  neonDb?: SchemaDb;
};

export function getPool(): Pool {
  if (!globalForDb.neonPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL environment variable is not set.");
    }
    globalForDb.neonPool = new Pool({ connectionString });
  }
  return globalForDb.neonPool;
}

export function getDb(): SchemaDb {
  if (!globalForDb.neonDb) {
    globalForDb.neonDb = drizzle(getPool(), { schema });
  }
  return globalForDb.neonDb;
}

export const db: SchemaDb = new Proxy({} as SchemaDb, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export const pool = new Proxy({} as Pool, {
  get(_target, prop, receiver) {
    const instance = getPool();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
