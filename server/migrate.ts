import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { connectDatabase } from './database'

const { db, close } = connectDatabase()
try {
  await migrate(db, { migrationsFolder: './drizzle' })
  console.log('PITLANE migrations applied.')
} finally {
  await close()
}
