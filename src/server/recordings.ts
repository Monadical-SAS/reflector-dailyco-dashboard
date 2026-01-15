import { createServerFn } from '@tanstack/react-start'
import { query } from './db'
import { z } from 'zod'

const RecordingSchema = z.object({
  id: z.string(),
  bucket_name: z.string(),
  object_key: z.string(),
  track_keys: z.array(z.string()).nullable(),
  recorded_at: z.string(),
  status: z.string(),
  meeting_id: z.string().nullable(),
  room_name: z.string().nullable(),
})

export type Recording = z.infer<typeof RecordingSchema>

export const fetchRecentRecordings = createServerFn({ method: 'GET' }).handler(
  async () => {
    const rows = await query(`
      SELECT
        r.id, r.bucket_name, r.object_key, r.track_keys, r.recorded_at::text, r.status,
        r.meeting_id, m.room_name
      FROM recording r
      LEFT JOIN meeting m ON r.meeting_id = m.id
      WHERE r.recorded_at > NOW() - INTERVAL '7 days'
      ORDER BY m.room_name DESC
      LIMIT 100
    `)
    return z.array(RecordingSchema).parse(rows)
  }
)
