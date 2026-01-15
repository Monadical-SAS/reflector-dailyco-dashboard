import { createServerFn } from '@tanstack/react-start'
import { S3Client, HeadObjectCommand } from '@aws-sdk/client-s3'
import { z } from 'zod'
import { query } from './db'

const s3Client = new S3Client({
  region: process.env.TRANSCRIPT_STORAGE_AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.TRANSCRIPT_STORAGE_AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.TRANSCRIPT_STORAGE_AWS_SECRET_ACCESS_KEY || '',
  },
})

const S3FileParamsSchema = z.object({
  bucket: z.string().min(1),
  key: z.string().min(1),
})

export const verifyS3File = createServerFn({ method: 'GET' })
  .inputValidator(S3FileParamsSchema)
  .handler(async ({ data: { bucket, key } }) => {
    try {
      const command = new HeadObjectCommand({ Bucket: bucket, Key: key })
      const response = await s3Client.send(command)

      return {
        exists: true,
        size: response.ContentLength,
        lastModified: response.LastModified?.toISOString(),
      }
    } catch (error: any) {
      if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        return { exists: false }
      }
      throw error
    }
  })

export const verifyRecordingS3Files = createServerFn({ method: 'POST' }).handler(
  async (ctx: any) => {
    const recordingId = z.string().parse(ctx.data)

    // Get ALL recordings for this meeting (to get all tracks)
    const rows = await query(`
      SELECT r.id, r.bucket_name, r.track_keys, m.daily_composed_video_s3_key, m.id as meeting_id
      FROM recording r
      LEFT JOIN meeting m ON r.meeting_id = m.id
      WHERE r.id = $1 OR (r.meeting_id IS NOT NULL AND r.meeting_id = (
        SELECT meeting_id FROM recording WHERE id = $1
      ))
    `, [recordingId])

    if (rows.length === 0) {
      throw new Error('Recording not found')
    }

    const firstRow = rows[0] as {
      bucket_name: string
      daily_composed_video_s3_key: string | null
    }
    const checks: Array<{ key: string; exists: boolean }> = []

    // Helper to check S3 file
    const checkS3File = async (bucket: string, key: string): Promise<boolean> => {
      try {
        const command = new HeadObjectCommand({ Bucket: bucket, Key: key })
        await s3Client.send(command)
        return true
      } catch (error: any) {
        if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
          return false
        }
        throw error
      }
    }

    // Check merged video (from meeting table) - only once
    if (firstRow.daily_composed_video_s3_key) {
      const exists = await checkS3File(firstRow.bucket_name, firstRow.daily_composed_video_s3_key)
      checks.push({ key: firstRow.daily_composed_video_s3_key, exists })
    }

    // Check all individual track files from ALL recordings
    for (const row of rows) {
      const trackKeys = (row as any).track_keys as string[] | null
      if (trackKeys && Array.isArray(trackKeys)) {
        for (const trackKey of trackKeys) {
          const exists = await checkS3File(firstRow.bucket_name, trackKey)
          checks.push({ key: trackKey, exists })
        }
      }
    }

    const allExist = checks.every(c => c.exists)
    const missingCount = checks.filter(c => !c.exists).length

    return {
      recordingId,
      allExist,
      missingCount,
      totalFiles: checks.length,
      dbEntryCount: rows.length,
      checks,
    }
  })
