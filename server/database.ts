import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

export function connectDatabase() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is required.')
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 5000 })
  return { db: drizzle(pool), close: () => pool.end() }
}
