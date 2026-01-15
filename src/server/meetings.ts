import { createServerFn } from '@tanstack/react-start'
import { query } from './db'
import { z } from 'zod'

const MeetingSchema = z.object({
  id: z.string(),
  room_name: z.string(),
  start_date: z.string(),
  end_date: z.string().nullable(),
  is_active: z.boolean(),
  num_clients: z.number(),
  participant_count: z.number(),
  recording_type: z.string(),
  daily_composed_video_s3_key: z.string().nullable(),
})

const ParticipantSchema = z.object({
  user_id: z.string().nullable(),
  user_name: z.string(),
  joined_at: z.string(),
  left_at: z.string().nullable(),
  duration: z.string().nullable(),
})

export type Meeting = z.infer<typeof MeetingSchema>
export type Participant = z.infer<typeof ParticipantSchema>

export const fetchRecentMeetings = createServerFn({ method: 'GET' }).handler(
  async () => {
    const rows = await query(`
      SELECT
        m.id,
        m.room_name,
        m.start_date::text,
        m.end_date::text,
        m.is_active,
        m.num_clients,
        COALESCE(COUNT(dps.id), 0)::int AS participant_count,
        m.recording_type,
        m.daily_composed_video_s3_key
      FROM meeting m
      LEFT JOIN daily_participant_session dps ON m.id = dps.meeting_id
      WHERE m.platform = 'daily'
        AND m.start_date > NOW() - INTERVAL '7 days'
      GROUP BY m.id, m.room_name, m.start_date, m.end_date, m.is_active,
               m.num_clients, m.recording_type, m.daily_composed_video_s3_key
      ORDER BY m.room_name DESC
      LIMIT 50
    `)
    return z.array(MeetingSchema).parse(rows)
  }
)

export const getMeetingParticipants = createServerFn({ method: 'POST' }).handler(
  async (ctx: any) => {
    const meetingId = z.string().uuid().parse(ctx.data)
    const rows = await query(`
      SELECT user_id, user_name, joined_at::text, left_at::text,
             (left_at - joined_at)::text as duration
      FROM daily_participant_session
      WHERE meeting_id = $1
      ORDER BY joined_at ASC
    `, [meetingId])
    return z.array(ParticipantSchema).parse(rows)
  })
