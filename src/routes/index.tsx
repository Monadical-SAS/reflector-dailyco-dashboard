import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { fetchRecentMeetings } from '~/server/meetings'
import { fetchRecentRecordings } from '~/server/recordings'
import { getPollingStatus } from '~/server/comparison'
import { MeetingsPanel } from '~/components/MeetingsPanel'
import { RecordingsPanel } from '~/components/RecordingsPanel'
import { PollingPanel } from '~/components/PollingPanel'

export const Route = createFileRoute('/')({
  loader: async () => {
    // Fetch all data in parallel
    const [meetings, recordings, polling] = await Promise.all([
      fetchRecentMeetings(),
      fetchRecentRecordings(),
      getPollingStatus(),
    ])
    return { meetings, recordings, polling }
  },
  component: Dashboard,
})

function Dashboard() {
  const { meetings, recordings, polling: initialPolling } = Route.useLoaderData()
  const [polling, setPolling] = useState(initialPolling)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [highlightedMeetingId, setHighlightedMeetingId] = useState<string | null>(null)

  // Auto-refresh polling every 30s
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const updated = await getPollingStatus()
        setPolling(updated)
      } catch (error) {
        console.error('Auto-refresh failed:', error)
      }
    }, 30000)

    return () => clearInterval(interval)
  }, [])

  // Manual refresh handler
  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      const updated = await getPollingStatus()
      setPolling(updated)
    } catch (error) {
      console.error('Manual refresh failed:', error)
    } finally {
      setIsRefreshing(false)
    }
  }

  return (
    <div className="dashboard-container">
      <div className="split-view">
        <div className="left-panel">
          <h2>Recent Meetings (Last 50 from DB)</h2>
          <MeetingsPanel
            meetings={meetings}
            highlightedMeetingId={highlightedMeetingId}
            onMeetingHover={setHighlightedMeetingId}
          />

          <h2>Polling Status</h2>
          <PollingPanel polling={polling} onRefresh={handleRefresh} isRefreshing={isRefreshing} />
        </div>

        <div className="right-panel">
          <h2>Recent Recordings (Last 50 from DB)</h2>
          <RecordingsPanel
            recordings={recordings}
            highlightedMeetingId={highlightedMeetingId}
            onRecordingHover={(recording) => setHighlightedMeetingId(recording.meeting_id)}
          />
        </div>
      </div>
    </div>
  )
}
