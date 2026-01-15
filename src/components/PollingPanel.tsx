interface PollingPanelProps {
  polling: {
    dailyMeetingsCount: number
    dailyRecordingsCount: number
    missingMeetingsCount: number
    missingRecordingsCount: number
    missingMeetings: any[]
    missingRecordings: any[]
    polledAt: string
  }
  onRefresh: () => Promise<void>
  isRefreshing: boolean
}

export function PollingPanel({ polling, onRefresh, isRefreshing }: PollingPanelProps) {
  const timeSincePolled = () => {
    const polledTime = new Date(polling.polledAt)
    const now = new Date()
    const diffMs = now.getTime() - polledTime.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffSecs = Math.floor((diffMs % 60000) / 1000)

    if (diffMins === 0 && diffSecs < 5) return 'just now'
    if (diffMins === 0) return `${diffSecs} seconds ago`
    if (diffMins === 1) return '1 minute ago'
    return `${diffMins} minutes ago`
  }

  const formatTimestamp = () => {
    return new Date(polling.polledAt).toLocaleTimeString()
  }

  return (
    <div className="polling-panel">
      <div className="polling-summary">
        <p>
          <strong>Last polled:</strong> {timeSincePolled()}
          <span className="timestamp-detail"> ({formatTimestamp()})</span>
        </p>
        <p><strong>Daily.co:</strong> {polling.dailyMeetingsCount} rooms, {polling.dailyRecordingsCount} recordings</p>
        <p><strong>Our DB:</strong> (counts from queries)</p>
        {(polling.missingMeetingsCount > 0 || polling.missingRecordingsCount > 0) && (
          <p className="warning">
            ⚠️ <strong>Missing:</strong> {polling.missingMeetingsCount} meetings, {polling.missingRecordingsCount} recordings
          </p>
        )}
        <button onClick={onRefresh} disabled={isRefreshing} className="poll-button">
          {isRefreshing ? (
            <>
              <span className="spinner">⟳</span> Polling...
            </>
          ) : (
            'Poll Now'
          )}
        </button>
      </div>

      {polling.missingMeetings.length > 0 && (
        <div className="missing-meetings">
          <h3>Missing Meetings (in Daily.co but not DB)</h3>
          <ul>
            {polling.missingMeetings.map((meeting: any, idx: number) => (
              <li key={idx}>
                {meeting.name} - Created: {new Date(meeting.created_at).toLocaleString()}
              </li>
            ))}
          </ul>
        </div>
      )}

      {polling.missingRecordings.length > 0 && (
        <div className="missing-recordings">
          <h3>Missing Recordings (in Daily.co but not DB)</h3>
          <ul>
            {polling.missingRecordings.map((recording: any, idx: number) => (
              <li key={idx}>
                {recording.room_name} - Started: {new Date(recording.start_ts).toLocaleString()}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
