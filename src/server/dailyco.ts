import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

const DailyMeetingSchema = z.object({
  id: z.string(),
  name: z.string(),
  created_at: z.string(),
  start_time: z.number().optional(),
  duration: z.number().optional(),
  config: z.object({
    enable_recording: z.string().optional(),
  }).optional(),
})

const DailyRecordingSchema = z.object({
  id: z.string(),
  room_name: z.string(),
  start_ts: z.number(),
  duration: z.number(),
  type: z.enum(['cloud', 'raw-tracks']).optional(),
  s3_key: z.string().optional(),
})

export type DailyMeeting = z.infer<typeof DailyMeetingSchema>
export type DailyRecording = z.infer<typeof DailyRecordingSchema>

// In-memory cache with max size and TTL cleanup
const MAX_CACHE_SIZE = 100
const cache = new Map<string, { data: any; expires: number }>()

function getCached<T>(key: string): T | null {
  const cached = cache.get(key)
  if (cached && cached.expires > Date.now()) {
    return cached.data
  }
  cache.delete(key)
  return null
}

function setCache(key: string, data: any, ttlMs: number = 60000) {
  // Enforce max size (FIFO eviction)
  if (cache.size >= MAX_CACHE_SIZE) {
    const firstKey = cache.keys().next().value
    cache.delete(firstKey)
  }
  cache.set(key, { data, expires: Date.now() + ttlMs })
}

// Periodic cleanup every 5 minutes
setInterval(() => {
  const now = Date.now()
  for (const [key, value] of cache.entries()) {
    if (value.expires <= now) cache.delete(key)
  }
}, 5 * 60 * 1000)

async function callDailyAPI<T>(endpoint: string, schema: z.ZodType<T>): Promise<T> {
  const cacheKey = `daily:${endpoint}`
  const cached = getCached<T>(cacheKey)
  if (cached) return cached

  const apiKey = process.env.DAILYCO_API_KEY
  if (!apiKey) {
    throw new Error('DAILYCO_API_KEY environment variable not set')
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10000) // 10s timeout

  try {
    const response = await fetch(`https://api.daily.co/v1${endpoint}`, {
      headers: { 'Authorization': `Bearer ${apiKey}` },
      signal: controller.signal,
    })

    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After') || '60'
      throw new Error(`Rate limited. Retry after ${retryAfter}s`)
    }

    if (!response.ok) {
      const body = await response.text()
      throw new Error(`Daily.co API error: ${response.status} - ${body}`)
    }

    const json = await response.json()
    const validated = schema.parse(json)

    setCache(cacheKey, validated, 60000) // Cache for 60s
    return validated
  } finally {
    clearTimeout(timeout)
  }
}

export const getDailyMeetings = createServerFn({ method: 'GET' }).handler(
  async () => {
    // WARNING: Daily.co /rooms API returns ALL rooms (no time filtering)
    // Cached for 60s to prevent rate limiting
    const response = await callDailyAPI(
      '/rooms',
      z.object({ data: z.array(DailyMeetingSchema) })
    )

    // Client-side filter to last 7 days
    const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000)
    return response.data.filter(r => new Date(r.created_at).getTime() > sevenDaysAgo)
  }
)

export const getDailyRecordings = createServerFn({ method: 'GET' }).handler(
  async () => {
    // WARNING: Daily.co /recordings API returns ALL recordings
    // Cached for 60s to prevent rate limiting
    const response = await callDailyAPI(
      '/recordings',
      z.object({ data: z.array(DailyRecordingSchema) })
    )

    const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000)
    return response.data.filter(r => r.start_ts > sevenDaysAgo)
  }
)
