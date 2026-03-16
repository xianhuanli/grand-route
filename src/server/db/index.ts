import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

type DatabaseClient = ReturnType<typeof drizzle>;

let dbInstance: DatabaseClient | null = null;

function createDb() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set. Please configure it before running database queries.');
  }

  const sql = neon(databaseUrl);
  return drizzle({ client: sql });
}

export function getDb() {
  dbInstance ??= createDb();
  return dbInstance;
}

export const db = new Proxy({} as DatabaseClient, {
  get(_target, property, receiver) {
    return Reflect.get(getDb(), property, receiver);
  },
});
