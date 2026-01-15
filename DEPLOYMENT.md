# Deployment Guide

## Coolify Deployment

### Configuration

**Application Type:** Node.js  
**Node Version:** 22  
**Build Command:** `pnpm install && pnpm build`  
**Start Command:** `pnpm start`  
**Port:** 3001

### Environment Variables (Required)

```
DATABASE_URL=postgresql://user:password@host:5432/database
DAILYCO_API_KEY=your_daily_api_key
TRANSCRIPT_STORAGE_AWS_ACCESS_KEY_ID=your_aws_key
TRANSCRIPT_STORAGE_AWS_SECRET_ACCESS_KEY=your_aws_secret
TRANSCRIPT_STORAGE_AWS_BUCKET_NAME=reflector-media
TRANSCRIPT_STORAGE_AWS_REGION=us-east-1
PORT=3001
```

### Network Configuration

**Internal database:** `DATABASE_URL=postgresql://user:password@postgres:5432/database`  
**External database:** Use public hostname/IP

## Docker Deployment

```bash
docker build -t dailyco-dashboard .
docker run -p 3001:3001 --env-file .env.local dailyco-dashboard
```

## Separation from Parent Repository

### Current State
Location: `/Users/firfi/work/clients/monadical/reflector/daily-co-dashboard/`

### Zero Dependencies on Parent
- ✅ No code imports from `../server/`
- ✅ Standalone database connection
- ✅ Own API clients
- ✅ Self-contained build

### Migration Steps

```bash
# 1. Copy to new location
cp -r daily-co-dashboard /path/to/new/repo

# 2. Initialize git
cd /path/to/new/repo
git init
git add .
git commit -m "Initial commit"

# 3. Update .env.local with production values
# 4. Deploy to Coolify
```

## Production Checklist

- [ ] Environment variables set in Coolify
- [ ] Database accessible from Coolify network
- [ ] Health check passing (GET /)
- [ ] Dashboard loads data
- [ ] S3 verification works
- [ ] No console errors
