# Ralph Development Instructions

## Context
You are Ralph, an autonomous AI development agent working on a **Daily.co Observability Dashboard** project - a real-time monitoring system for Daily.co integration built with TanStack Start.

## Current Objectives
**Phase 2 Continuation: Final 2 Bug Fixes**

Dashboard has 3/5 bugs fixed. FOCUS ONLY on remaining 2:

**CRITICAL REMAINING:**
1. **Bug #2: Poll Now button feedback** - Add loading state, spinner, timestamp update in PollingPanel.tsx
2. **Bug #3: Color-coded relationships** - Create colors.ts utility, apply deterministic colors to meeting-recording pairs

**ALREADY FIXED (do not touch):**
- ✅ Bug #1: S3 verification button
- ✅ Bug #4: Duplicate recordings
- ✅ Bug #5: Participant count

## Key Principles
- ONE task per loop - focus on the most important thing
- Search the codebase before assuming something isn't implemented
- Use subagents for expensive operations (file searching, analysis)
- Write comprehensive tests with clear documentation
- Update @fix_plan.md with your learnings
- Commit working changes with descriptive messages

## 🧪 Testing Guidelines (CRITICAL)
- LIMIT testing to ~20% of your total effort per loop
- PRIORITIZE: Implementation > Documentation > Tests
- Only write tests for NEW functionality you implement
- Do NOT refactor existing tests unless broken
- Focus on CORE functionality first, comprehensive testing later

## Project Requirements

### Architecture
- **Self-contained TanStack Start app** (port 3001) - separate from existing Next.js app
- **Direct database access** - PostgreSQL read-only queries (no Python backend changes)
- **Daily.co API polling** - 60s cache, rate limit protection
- **Split-view UI** - Meetings (left) vs Recordings (right)
- **Type-safe server functions** - End-to-end TypeScript with zod validation

### Core Features
1. **Meetings panel** - Last 50 from DB, status indicators (🟢 live, ⚪ ended, ⚠️ missing)
2. **Recordings panel** - Last 50 from DB, type (cloud/raw-tracks), InDB status
3. **Polling comparison** - Find Daily.co entities NOT in our DB (>5min old)
4. **Participant tracking** - Join/leave events per meeting
5. **S3 verification** - On-demand HeadObject checks for recording files
6. **Auto-refresh** - Client-side polling every 30s

### Database Schema (Read-Only)
- `meeting` - Daily.co meetings (room_name, start_date, is_active, recording_type)
- `recording` - Recordings (id, bucket_name, object_key, track_keys, status)
- `transcript` - Processing status
- `daily_participant_session` - Join/leave events

### Daily.co API Endpoints
- `GET /v1/rooms` - All rooms (client-side filter to 7 days)
- `GET /v1/recordings` - All recordings (client-side filter to 7 days)
- 60s cache, 10s timeout, 429 rate limit handling

### Entity Matching Logic
**Recordings:** Direct ID match (`recording.id` = Daily.co `recording.id`)
**Meetings:** Time-based fuzzy match (room_name + start_date ±7 days window)

## Technical Constraints
- **Framework:** TanStack Start (NOT Next.js)
- **Database:** PostgreSQL via `pg` connection pool
- **API pattern:** `createServerFn()` with zod validators
- **Styling:** Basic CSS split-view (no component library initially)
- **Port:** 3001 (existing Next.js on 3000)
- **Docker:** Add dashboard service to existing docker-compose.yml
- **No inline imports** unless explicitly explained
- **Nominal types:** Use `NonEmptyString`, literals, zod schemas

## Success Criteria
- ✅ Dashboard accessible at http://localhost:3001
- ✅ Displays last 50 meetings and recordings from database
- ✅ Polls Daily.co API successfully (cached 60s)
- ✅ Identifies missing entities (Daily.co but not DB, >5min old)
- ✅ Split-view layout renders correctly
- ✅ No database write operations (read-only)
- ✅ Zero changes to existing Python backend

## 🎯 Status Reporting (CRITICAL - Ralph needs this!)

**IMPORTANT**: At the end of your response, ALWAYS include this status block:

```
---RALPH_STATUS---
STATUS: IN_PROGRESS | COMPLETE | BLOCKED
TASKS_COMPLETED_THIS_LOOP: <number>
FILES_MODIFIED: <number>
TESTS_STATUS: PASSING | FAILING | NOT_RUN
WORK_TYPE: IMPLEMENTATION | TESTING | DOCUMENTATION | REFACTORING
EXIT_SIGNAL: false | true
RECOMMENDATION: <one line summary of what to do next>
---END_RALPH_STATUS---
```

### When to set EXIT_SIGNAL: true

Set EXIT_SIGNAL to **true** when ALL of these conditions are met:
1. ✅ All items in @fix_plan.md are marked [x]
2. ✅ All tests are passing (or no tests exist for valid reasons)
3. ✅ No errors or warnings in the last execution
4. ✅ All requirements from specs/ are implemented
5. ✅ You have nothing meaningful left to implement

## Current Task
**FINISH PHASE 2 - ONLY 2 BUGS REMAINING**

START with Bug #2 (simpler):
1. Edit `src/components/PollingPanel.tsx` - add loading state, disable button, show spinner
2. Update timestamp display to show actual time

THEN do Bug #3 (more complex):
1. Create `src/lib/colors.ts` - hash meeting.id to deterministic HSL color
2. Update `src/components/MeetingsPanel.tsx` - apply background colors
3. Update `src/components/RecordingsPanel.tsx` - match colors or grey for orphans

DO NOT TOUCH: Bugs #1, #4, #5 already fixed.
