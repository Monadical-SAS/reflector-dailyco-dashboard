import { Pool } from 'pg'

let pool: Pool | null = null

export function getDb() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    })

    // Handle connection errors to prevent crashes
    pool.on('error', (err) => {
      console.error('Unexpected database error:', err)
    })

    // Graceful shutdown
    const shutdown = async () => {
      if (pool) {
        await pool.end()
        pool = null
      }
    }

    process.on('SIGTERM', shutdown)
    process.on('SIGINT', shutdown)
  }
  return pool
}

export async function query<T>(sql: string, params: any[] = []): Promise<T[]> {
  const db = getDb()
  try {
    const result = await db.query(sql, params)
    return result.rows as T[]
  } catch (error) {
    console.error('Database query error:', error)
    throw error
  }
}
