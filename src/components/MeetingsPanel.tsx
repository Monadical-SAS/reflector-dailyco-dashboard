import { useState } from 'react'
import type { Meeting, Participant } from '~/server/meetings'
import { getMeetingParticipants } from '~/server/meetings'
import { generateColorFromId } from '~/lib/colors'

interface MeetingsPanelProps {
  meetings: Meeting[]
  highlightedMeetingId?: string | null
  onMeetingHover?: (meetingId: string | null) => void
}

export function MeetingsPanel({ meetings, highlightedMeetingId, onMeetingHover }: MeetingsPanelProps) {
  const [expandedMeetingId, setExpandedMeetingId] = useState<string | null>(null)
  const [participants, setParticipants] = useState<Participant[]>([])
  const [loadingParticipants, setLoadingParticipants] = useState(false)

  const handleToggleMeeting = async (meetingId: string) => {
    if (expandedMeetingId === meetingId) {
      setExpandedMeetingId(null)
      setParticipants([])
    } else {
      setExpandedMeetingId(meetingId)
      setLoadingParticipants(true)
      try {
        const data = await getMeetingParticipants({ data: meetingId })
        setParticipants(data)
      } catch (error) {
        console.error('Failed to load participants:', error)
      } finally {
        setLoadingParticipants(false)
      }
    }
  }

  return (
    <div className="meetings-list">
      {meetings.length === 0 ? (
        <p className="empty-state">No meetings found in the last 7 days</p>
      ) : (
        <ul>
          {meetings.map((meeting) => {
            const backgroundColor = generateColorFromId(meeting.id)
            const isHighlighted = highlightedMeetingId === meeting.id

            return (
              <li
                key={meeting.id}
                className={`meeting-item ${isHighlighted ? 'highlighted' : ''}`}
                style={{ backgroundColor }}
                onMouseEnter={() => onMeetingHover?.(meeting.id)}
                onMouseLeave={() => onMeetingHover?.(null)}
              >
                <div
                  className="meeting-header"
                  onClick={() => handleToggleMeeting(meeting.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <span className="meeting-status">
                    {meeting.is_active ? '🟢' : '⚪'}
                  </span>
                  <span className="meeting-room-name">{meeting.room_name}</span>
                  <span className="meeting-clients">
                    ({meeting.participant_count} participants)
                  </span>
                </div>

                {expandedMeetingId === meeting.id && (
                  <div className="meeting-details">
                    {loadingParticipants ? (
                      <p>Loading participants...</p>
                    ) : participants.length === 0 ? (
                      <p>No participants found</p>
                    ) : (
                      <table className="participants-table">
                        <thead>
                          <tr>
                            <th>User Name</th>
                            <th>Joined At</th>
                            <th>Left At</th>
                            <th>Duration</th>
                          </tr>
                        </thead>
                        <tbody>
                          {participants.map((p, idx) => (
                            <tr key={idx}>
                              <td>{p.user_name}</td>
                              <td>{new Date(p.joined_at).toLocaleString()}</td>
                              <td>{p.left_at ? new Date(p.left_at).toLocaleString() : 'Still in meeting'}</td>
                              <td>{p.duration || 'N/A'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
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
