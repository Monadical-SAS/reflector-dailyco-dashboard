# Daily.co Dashboard - Claude Code Instructions

## Critical: Never Block CLI

**NEVER run `pnpm dev` or any long-running dev server without `run_in_background: true`**

Always use:
```bash
pnpm dev 2>&1
# with run_in_background: true in Bash tool
```

## Quick Start

### Dashboard already built:
```bash
cd /Users/firfi/work/clients/monadical/reflector/daily-co-dashboard

# Ensure PostgreSQL running
cd .. && docker compose up -d postgres

# Start dashboard (background only!)
cd daily-co-dashboard
pnpm dev  # MUST use run_in_background: true in Claude Code

# Access: http://localhost:3001/ (or 3002, 3003 if port busy)
```

### Rebuild from scratch with Ralph:
**See RALPH.md** for complete step-by-step guide including:
- Ralph import process
- Supervision checklist
- Post-Ralph schema fixes (6 required fixes)
- Troubleshooting

## Development Commands

**Start dev server:**
```bash
pnpm dev  # MUST use run_in_background: true
```

**Check if running:**
```bash
curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/
# Should return: 200
```

**Kill dev servers:**
```bash
pkill -9 -f "daily-co-dashboard.*vite"
```

**Find active port:**
```bash
ps aux | grep "[v]ite.*daily-co"
# Or check: lsof -i :3001
```

## Schema Fixes Applied (Post-Ralph)

**1. PostgreSQL Date Casting** (`src/server/meetings.ts`, `recordings.ts`):
- PostgreSQL returns Date objects → Cast to `::text` in SELECT
- Fix: `start_date::text`, `end_date::text`, `recorded_at::text`

**2. Time Filters** (`src/server/comparison.ts`):
- Ralph uses `created_at` (doesn't exist)
- Fix: Use `start_date` (meetings) or `recorded_at` (recordings)

**3. Daily.co API Schema** (`src/server/dailyco.ts`):
- API doesn't return `type` field
- Fix: `type: z.enum(['cloud', 'raw-tracks']).optional()`

**4. S3 Validator** (`src/server/s3.ts`):
- Ralph uses wrong TanStack Start API
- Fix: `.validator(z.string())` not `.inputValidator()`

**5. Dark Mode Text Color** (`src/styles/app.css`):
- `dark:text-gray-200` too light
- Fix: `dark:text-white`

## Architecture

**Type:** TanStack Start (React 19, Vite 7)
**Database:** Direct PostgreSQL access (read-only)
**API:** Daily.co REST API (60s cache)
**Port:** 3001 (auto-increments if busy)

**Key Files:**
- `src/server/*.ts` - Server functions (6 files)
- `src/components/*.tsx` - UI panels (3 files)
- `src/routes/index.tsx` - Main dashboard
- `.env.local` - Environment vars (NOT committed)

## Environment Variables

Required in `.env.local`:
```bash
DATABASE_URL=postgresql://user:password@localhost:5432/reflector
DAILYCO_API_KEY=<from parent server/.env>
TRANSCRIPT_STORAGE_AWS_ACCESS_KEY_ID=<from parent>
TRANSCRIPT_STORAGE_AWS_SECRET_ACCESS_KEY=<from parent>
TRANSCRIPT_STORAGE_AWS_BUCKET_NAME=reflector-media
TRANSCRIPT_STORAGE_AWS_REGION=us-east-1
PORT=3001
```

## Common Errors

**"Expected string, received date"**
→ Add `::text` cast to timestamp columns in SQL

**"Required" on Daily.co recording.type**
→ Make `type` field `.optional()` in schema

**"column created_at does not exist"**
→ Use `start_date` or `recorded_at` instead

**"Required" on S3 verification**
→ Use `.validator(z.string())` API

**Text too light/hard to read**
→ Use `dark:text-white` not `dark:text-gray-200`

**CLI blocked/frozen**
→ You ran `pnpm dev` without `run_in_background: true`

## Features Verified Working

- ✅ Recent Meetings (last 50 from DB, 7-day window)
- ✅ Recent Recordings (last 50 from DB, 7-day window)
- ✅ Polling Status (Daily.co API, 60s cache)
- ✅ Missing entity detection (5min webhook latency tolerance)
- ✅ Auto-refresh (30s client-side interval)
- ✅ Verify S3 buttons (on-demand HeadObject checks)
- ✅ Split-view layout (meetings left, recordings right)
- ✅ Status indicators (🟢 live, ⚪ ended, ⚠️ missing)

## Testing Checklist

```bash
# 1. PostgreSQL connection
PGPASSWORD=<password> psql -U reflector -d reflector -h localhost -p 5432 -c "SELECT 1"

# 2. Dashboard loads
curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/
# Should return: 200

# 3. Meetings query works
curl -s http://localhost:3001/ | grep -c "meeting-item"
# Should return: >0

# 4. Recordings query works
curl -s http://localhost:3001/ | grep -c "recording-item"
# Should return: >0

# 5. No errors in console
# Check browser console for Zod validation or DB errors
```

## Related Documentation

- **RALPH.md** - Complete Ralph supervision guide with all post-Ralph fixes
- **PRD.md** - Original requirements document
- **@fix_plan.md** - Ralph task tracking (auto-generated)

## Parent Project Integration

**Location:** `/Users/firfi/work/clients/monadical/reflector/daily-co-dashboard/`
**Parent:** `/Users/firfi/work/clients/monadical/reflector/` (main Python backend)
**Docker:** Can add to parent `docker-compose.yml` (see PRD.md for service config)

**Shares with parent:**
- PostgreSQL database (localhost:5432, reflector DB)
- Daily.co API key (same account)
- S3 credentials (same bucket)

**Independent:**
- Separate git repo
- Own dependencies (pnpm)
- Own dev server (port 3001)
- No Python code changes needed
