// Aplica, em ordem, os arquivos .sql de db/migrations/ contra DATABASE_URL.
// Uso: node --env-file=.env.local db/migrate.mjs
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from 'pg'

const dir = path.dirname(fileURLToPath(import.meta.url))
const migrationsDir = path.join(dir, 'migrations')

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  console.error('DATABASE_URL não definido. Rode com --env-file=.env.local.')
  process.exit(1)
}

const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith('.sql'))
  .sort()

const client = new Client({ connectionString: databaseUrl })
await client.connect()

try {
  for (const file of files) {
    console.log(`Aplicando ${file}...`)
    const sql = readFileSync(path.join(migrationsDir, file), 'utf8')
    await client.query(sql)
    console.log(`OK: ${file}`)
  }
} finally {
  await client.end()
}
