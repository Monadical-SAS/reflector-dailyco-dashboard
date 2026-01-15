import { useState } from 'react'
import type { Recording } from '~/server/recordings'
import { verifyRecordingS3Files } from '~/server/s3'
import { generateColorFromId, ORPHAN_COLOR } from '~/lib/colors'

interface RecordingsPanelProps {
  recordings: Recording[]
  highlightedMeetingId?: string | null
  onRecordingHover?: (recording: Recording) => void
}

export function RecordingsPanel({ recordings, highlightedMeetingId, onRecordingHover }: RecordingsPanelProps) {
  const [verificationResults, setVerificationResults] = useState<Record<string, any>>({})
  const [verifyingIds, setVerifyingIds] = useState<Set<string>>(new Set())

  // Group recordings by meeting_id, merge track_keys
  const groupedRecordings = recordings.reduce((acc, recording) => {
    const key = recording.meeting_id || recording.id
    if (!acc[key]) {
      acc[key] = {
        ...recording,
        recordingIds: [recording.id],
        allTracks: recording.track_keys || [],
      }
    } else {
      acc[key].recordingIds.push(recording.id)
      if (recording.track_keys) {
        acc[key].allTracks = [...acc[key].allTracks, ...recording.track_keys]
      }
    }
    return acc
  }, {} as Record<string, Recording & { recordingIds: string[]; allTracks: string[] }>)

  const groupedList = Object.values(groupedRecordings)

  const handleVerifyS3 = async (recordingId: string) => {
    setVerifyingIds((prev) => new Set(prev).add(recordingId))
    try {
      const result = await verifyRecordingS3Files({ data: recordingId })
      setVerificationResults((prev) => ({ ...prev, [recordingId]: result }))
    } catch (error) {
      console.error('S3 verification failed:', error)
      setVerificationResults((prev) => ({ ...prev, [recordingId]: { error: String(error) } }))
    } finally {
      setVerifyingIds((prev) => {
        const newSet = new Set(prev)
        newSet.delete(recordingId)
        return newSet
      })
    }
  }

  const getBackgroundColor = (recording: Recording) => {
    // If recording has a meeting_id, use the same color as the meeting
    // Otherwise, use grey for orphan recordings
    return recording.meeting_id
      ? generateColorFromId(recording.meeting_id)
      : ORPHAN_COLOR
  }

  return (
    <div className="recordings-list">
      {groupedList.length === 0 ? (
        <p className="empty-state">No recordings found in the last 7 days</p>
      ) : (
        <ul>
          {groupedList.map((recording) => {
            const verification = verificationResults[recording.id]
            const isVerifying = verifyingIds.has(recording.id)
            const backgroundColor = getBackgroundColor(recording)
            const isHighlighted = recording.meeting_id === highlightedMeetingId

            return (
              <li
                key={recording.id}
                className={`recording-item ${isHighlighted ? 'highlighted' : ''}`}
                style={{ backgroundColor }}
                onMouseEnter={() => onRecordingHover?.(recording)}
                onMouseLeave={() => onRecordingHover?.({ meeting_id: null } as Recording)}
              >
                <div className="recording-header">
                  <span className="recording-time">
                    {new Date(recording.recorded_at).toLocaleString()}
                  </span>
                  <span className="recording-room-name">
                    {recording.room_name || 'Unknown'}
                  </span>
                  <button
                    onClick={() => handleVerifyS3(recording.id)}
                    disabled={isVerifying}
                    className="verify-button"
                  >
                    {isVerifying ? 'Verifying...' : 'Verify S3'}
                  </button>
                </div>

                {verification && (
                  <div className="verification-results">
                    {verification.error ? (
                      <p className="error">Error: {verification.error}</p>
                    ) : (
                      <div>
                        <p>
                          <strong>Status:</strong>{' '}
                          {verification.allExist ? '✓ All files exist' : `⚠️ ${verification.missingCount} missing`}
                        </p>
                        <p>
                          <strong>Total files:</strong> {verification.totalFiles}
                          {' '}
                          <span style={{ color: '#666', fontSize: '0.9em' }}>
                            (DB entries: {verification.dbEntryCount || 1})
                          </span>
                        </p>
                        <details>
                          <summary>File details</summary>
                          <ul>
                            {verification.checks.map((check: any, idx: number) => (
                              <li key={idx}>
                                {check.exists ? '✓' : '❌'} {check.key}
                              </li>
                            ))}
                          </ul>
                        </details>
                      </div>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
