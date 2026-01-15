import { createServerFn } from '@tanstack/react-start'
import { query } from './db'
import { getDailyMeetings, getDailyRecordings } from './dailyco'

export const findMissingMeetings = createServerFn({ method: 'GET' }).handler(
  async () => {
    const dailyMeetings = await getDailyMeetings()
    const dailyRoomNames = dailyMeetings.map(m => m.name)

    // Optimized: Use SQL to check which Daily.co rooms are in DB
    const rows = await query<{ room_name: string }>(`
      SELECT room_name FROM meeting
      WHERE platform = 'daily'
        AND start_date > NOW() - INTERVAL '7 days'
        AND room_name = ANY($1)
    `, [dailyRoomNames])

    const ourRoomNames = new Set(rows.map(m => m.room_name))

    // Filter out items newer than 5 minutes (webhook latency tolerance)
    const fiveMinutesAgo = Date.now() - (5 * 60 * 1000)
    return dailyMeetings.filter(dm =>
      !ourRoomNames.has(dm.name) &&
      new Date(dm.created_at).getTime() < fiveMinutesAgo
    )
  }
)

export const findMissingRecordings = createServerFn({ method: 'GET' }).handler(
  async () => {
    const dailyRecordings = await getDailyRecordings()
    const dailyRecordingIds = dailyRecordings.map(r => r.id)

    // Optimized: Use SQL with ANY() for bulk check
    const rows = await query<{ id: string }>(`
      SELECT id FROM recording
      WHERE recorded_at > NOW() - INTERVAL '7 days'
        AND id = ANY($1)
    `, [dailyRecordingIds])

    const ourRecordingIds = new Set(rows.map(r => r.id))

    // Filter out items newer than 5 minutes (webhook latency tolerance)
    const fiveMinutesAgo = Date.now() - (5 * 60 * 1000)
    return dailyRecordings.filter(dr =>
      !ourRecordingIds.has(dr.id) &&
      dr.start_ts < fiveMinutesAgo
    )
  }
)

export const getPollingStatus = createServerFn({ method: 'GET' }).handler(
  async () => {
    try {
      const [dailyMeetings, dailyRecordings, missingMeetings, missingRecordings] =
        await Promise.all([
          getDailyMeetings(),
          getDailyRecordings(),
          findMissingMeetings(),
          findMissingRecordings(),
        ])

      return {
        dailyMeetingsCount: dailyMeetings.length,
        dailyRecordingsCount: dailyRecordings.length,
        missingMeetingsCount: missingMeetings.length,
        missingRecordingsCount: missingRecordings.length,
        missingMeetings,
        missingRecordings,
        polledAt: new Date().toISOString(),
        error: null,
      }
    } catch (error) {
      console.error('Daily.co API polling failed:', error)
      return {
        dailyMeetingsCount: 0,
        dailyRecordingsCount: 0,
        missingMeetingsCount: 0,
        missingRecordingsCount: 0,
        missingMeetings: [],
        missingRecordings: [],
        polledAt: new Date().toISOString(),
        error: String(error),
      }
    }
  }
)
