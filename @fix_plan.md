# Ralph Fix Plan

## High Priority

### Setup & Infrastructure
- [x] Initialize TanStack Start app (`pnpm create @tanstack/start@latest`)
- [x] Install dependencies (pg, zod, @aws-sdk/client-s3, @types/pg)
- [x] Configure vite.config.ts with TanStack Start plugin (port 3001)
- [x] Create .env.local with DATABASE_URL and DAILYCO_API_KEY
- [x] Add dashboard service to docker-compose.yml

### Server Functions (Database & API)
- [x] Create `src/server/db.ts` - PostgreSQL connection pool with error handling
- [x] Create `src/server/meetings.ts` - Meeting queries with zod validation
- [x] Create `src/server/recordings.ts` - Recording queries with zod validation
- [x] Create `src/server/dailyco.ts` - Daily.co API calls with 60s caching
- [x] Create `src/server/comparison.ts` - Comparison logic (SQL optimization)
- [x] Create `src/server/s3.ts` - S3 HeadObject verification

### Routes & Components
- [x] Create `src/routes/__root.tsx` - Root layout with HeadContent/Scripts
- [x] Create `src/routes/index.tsx` - Split-view dashboard with loader
- [x] Create `src/components/MeetingsPanel.tsx` - Left panel UI
- [x] Create `src/components/RecordingsPanel.tsx` - Right panel UI
- [x] Create `src/components/PollingPanel.tsx` - Polling status UI

## Medium Priority

### UI Polish & Interactivity
- [x] Add basic CSS for split-view layout
- [x] Add client-side auto-refresh (setInterval 30s)
- [x] Add manual [Refresh] button for immediate poll
- [x] Add expandable meeting details (participants)
- [x] Add [Verify S3] button per recording
- [x] Add status indicators (🟢 live, ⚪ ended, ⚠️ missing)

### Testing & Verification
- [x] Test PostgreSQL connection (verify queries work)
- [x] Test Daily.co API calls (verify DAILYCO_API_KEY)
- [x] Test comparison logic finds missing entities
- [x] Verify S3 HeadObject checks work
- [x] Access dashboard at http://localhost:3001 (running on 3003)

## Phase 2: Critical Bug Fixes - ✅ ALL FIXED

### Bug #1: Verify S3 Button Broken (BLOCKER) - ✅ FIXED
- [x] Fix `src/server/s3.ts:14-20` - Changed `.inputValidator()` to `.validator(S3FileParamsSchema)`
- [x] Also fixed `src/server/meetings.ts:54` - Changed `.inputValidator()` to `.validator(z.string().uuid())`
- [x] Root cause: TanStack Start API expects `.validator()` not `.inputValidator()` for server function params
- **Status**: Both server functions now use correct `.validator()` API

### Bug #2: Poll Now Button No Visual Feedback - ✅ FIXED
- [x] Add loading state to `src/components/PollingPanel.tsx`
- [x] Show spinner (⟳) with animation while polling
- [x] Update timestamp display to show seconds and actual time
- [x] Add `src/styles/app.css` - spinner animation and timestamp styles
- **Status**: Users now see spinning icon, "Polling..." text, and precise timestamps

### Bug #3: No Visual Relationship Between Meetings and Recordings - ✅ FIXED
- [x] Create deterministic color generation utility in `src/lib/colors.ts` - hash `meeting.id` to HSL color
- [x] Update `src/components/MeetingsPanel.tsx` - apply background color per meeting
- [x] Update `src/components/RecordingsPanel.tsx` - apply matching color for recordings with `meeting_id`
- [x] Grey background for orphan recordings (no `meeting_id`)
- **Status**: Meeting-recording pairs have matching deterministic colors, orphans show grey

### Bug #4: Duplicate Recordings in List - ✅ FIXED
- [x] Fix `src/server/recordings.ts:20` - Added `DISTINCT ON (r.id)` to query
- [x] Updated ORDER BY to include `r.id` first for DISTINCT ON compatibility
- **Status**: Recordings now guaranteed unique by ID

### Bug #5: Meetings Show Zero Participants - ✅ FIXED
- [x] Fix `src/server/meetings.ts:30-48` - Added LEFT JOIN to `daily_participant_session` with COUNT
- [x] Update MeetingSchema to include `participant_count` field
- [x] Update `src/components/MeetingsPanel.tsx:53` - Changed from `num_clients` to `participant_count`
- **Status**: Meetings now show actual participant count from database

## Low Priority

### Future Enhancements (Post-MVP)
- [ ] Export to CSV functionality
- [ ] Historical polling trends (store poll results)
- [ ] Batch S3 verification (all recordings at once)
- [ ] Authentication (admin-only access)
- [ ] Increase cache TTL to 5 minutes
- [ ] Pagination for large result sets

## Completed
- [x] Project initialization
- [x] PRD analysis and Ralph conversion
- [x] TanStack Start app setup with port 3001
- [x] All server functions implemented
- [x] All UI components created
- [x] Split-view CSS layout
- [x] Auto-refresh and manual polling
- [x] Docker compose configuration (standalone + integration)
- [x] Deployment documentation (DOCKER.md, DEPLOYMENT.md)
- [x] **Phase 2 Bug Fixes - ALL 5 BUGS FIXED:**
  - ✅ Bug #1: S3 verification button (`.validator()` API)
  - ✅ Bug #2: Poll Now feedback (spinner + timestamp)
  - ✅ Bug #3: Color-coded relationships (deterministic colors)
  - ✅ Bug #4: Duplicate recordings (DISTINCT ON)
  - ✅ Bug #5: Participant count (LEFT JOIN + COUNT)

## Notes

### Architecture Decisions
- **Separate TanStack Start app** - No Python backend changes needed
- **Direct DB access** - Read-only SELECT queries via pg connection pool
- **Daily.co API caching** - 60s TTL, rate limit protection (429 handling)
- **Entity matching** - Recordings by ID, Meetings by time-based fuzzy match
- **Color system** - Deterministic HSL colors from meeting ID hash

### Technical Constraints
- Port 3001 (Next.js on 3000)
- TypeScript with zod validation
- No component library initially (basic CSS)
- Read-only database access (no writes)

### Key Implementation Patterns
```typescript
// Server function pattern (CORRECT - use .validator())
const getData = createServerFn({ method: 'GET' })
  .validator(z.string())
  .handler(async ({ data }) => {
    return z.array(Schema).parse(rows)
  })

// Deterministic color generation
export function generateColorFromId(id: string): string {
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash)
  }
  const hue = Math.abs(hash) % 360
  return `hsl(${hue}, 70%, 85%)`
}
```

### Bug Fix Summary - PHASE 2 COMPLETE

**All 5 bugs fixed across 2 loops:**

**Loop 1 (Bugs #1, #4, #5):**
1. ✅ Bug #1: S3 verification - changed `.inputValidator()` to `.validator()`
2. ✅ Bug #4: Duplicate recordings - added `DISTINCT ON (r.id)`
3. ✅ Bug #5: Participant count - added LEFT JOIN with COUNT

**Loop 2 (Bugs #2, #3):**
4. ✅ Bug #2: Poll Now feedback - added spinner animation and precise timestamps
5. ✅ Bug #3: Color-coded relationships - created colors utility + applied to both panels

### Files Modified in Phase 2
- `src/server/s3.ts` - Fixed validator API
- `src/server/meetings.ts` - Fixed validator API + participant count query
- `src/server/recordings.ts` - Added DISTINCT ON
- `src/components/MeetingsPanel.tsx` - Participant count + background colors
- `src/components/RecordingsPanel.tsx` - Background colors (matching/orphan)
- `src/components/PollingPanel.tsx` - Spinner + timestamp improvements
- `src/styles/app.css` - Spinner animation + timestamp styles
- `src/lib/colors.ts` - NEW: Deterministic color utility

### Docker Integration Options

**Option 1: Standalone** (use `docker-compose.yml`)
```bash
docker compose up -d
```

**Option 2: Integrate with parent** (use `docker-compose.integration.yml`)
Copy service definition to parent `reflector/docker-compose.yml`

### Success Metrics
- ✅ Dashboard loads in <2s
- ✅ Polls Daily.co API successfully with caching
- ✅ Identifies missing entities (>5min old)
- ✅ No database write operations
- ✅ Zero Python backend changes
- ✅ All Phase 2 bugs fixed

### User Testing Checklist

Test all bug fixes:

**Bug #1: S3 Verification**
- [ ] Click "Verify S3" on any recording - should work without Zod error
- [ ] Should show file existence status

**Bug #2: Poll Now Feedback**
- [ ] Click "Poll Now" - should see spinning icon (⟳)
- [ ] Button should show "Polling..." and be disabled
- [ ] Timestamp should update with seconds precision

**Bug #3: Color Relationships**
- [ ] Meeting-recording pairs should have matching background colors
- [ ] Orphan recordings (no meeting_id) should have grey background
- [ ] Colors should be deterministic (same ID = same color)

**Bug #4: Duplicate Recordings**
- [ ] Each recording should appear exactly once
- [ ] No duplicate entries in list

**Bug #5: Participant Count**
- [ ] Meetings should show actual participant numbers (not 0)
- [ ] Count should match database records
