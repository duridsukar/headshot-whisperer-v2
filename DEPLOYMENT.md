# Deployment Guide - Headshot Whisperer

## Overview

This guide covers deploying Headshot Whisperer to Vercel. The application uses:
- **Frontend:** React + Vite (deployed to Vercel CDN)
- **Backend:** Express.js running as serverless functions
- **Database:** In-memory (with email collection to JSON)

---

## Deployment Architecture

```
GitHub (Source Control)
    ↓
Vercel (Deployment)
    ├── Frontend (SPA routing)
    ├── API Routes (/api/*)
    └── Environment Variables
```

---

## Pre-Deployment Checklist

### 1. Code Quality
- [x] All sensitive data excluded (.env.local, data/emails.json)
- [x] .gitignore properly configured
- [x] Package.json scripts defined
- [x] TypeScript compiles without errors
- [x] ESLint/Prettier configured

### 2. Environment Setup
- [ ] Set `GEMINI_API_KEY` in Vercel environment variables
- [ ] Verify `API_PORT` environment variable
- [ ] Check build command: `npm run build`
- [ ] Check start command: `npm run dev` (local) or Vercel deployment

### 3. GitHub Repository
- [ ] Code pushed to main branch
- [ ] SSH keys configured for git
- [ ] GitHub token or SSH authentication working

### 4. Vercel Account
- [ ] Vercel account created
- [ ] Project created in Vercel
- [ ] GitHub integration authorized

---

## Step-by-Step Deployment

### Step 1: Verify Git Status

```bash
cd /Users/duridsukar/Claude\ AI/projects/headshot-app/the-app

# Check clean working directory
git status

# Verify commit
git log --oneline -1

# Expected output:
# 3ed8584 MVP Ready: Headshot Whisperer...
```

### Step 2: Push to GitHub

**Option A: Using SSH (Recommended)**
```bash
# Change remote to SSH
git remote set-url origin git@github.com:duridsukar/Headshot-Whisperer.git

# Push code
git push -u origin main

# Verify push succeeded
git branch -v
```

**Option B: Using Personal Access Token**
```bash
# When prompted for password, paste GitHub Personal Access Token
# Token format: ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

git push -u origin main
```

### Step 3: Connect to Vercel

#### Method 1: Vercel CLI (Recommended)
```bash
# Install Vercel CLI
npm install -g vercel

# Navigate to project
cd /Users/duridsukar/Claude\ AI/projects/headshot-app/the-app

# Deploy
vercel

# Follow prompts:
# - Link to existing project: (select your project)
# - Build settings: Confirm defaults
# - Environment variables: Add GEMINI_API_KEY
```

#### Method 2: Vercel Dashboard
1. Go to https://vercel.com/dashboard
2. Click "Add New" → "Project"
3. Select "Import Git Repository"
4. Search for "Headshot-Whisperer"
5. Configure:
   - **Framework:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
6. Add Environment Variables:
   ```
   GEMINI_API_KEY = <your_api_key>
   API_PORT = 3001
   NODE_ENV = production
   ```
7. Click "Deploy"

### Step 4: Environment Variables in Vercel

1. Go to Project Settings → Environment Variables
2. Add the following:
   ```
   GEMINI_API_KEY    | your_gemini_api_key_here        | Production
   API_PORT          | 3001                             | Production
   NODE_ENV          | production                        | Production
   VITE_API_URL      | https://yourdomain.vercel.app    | Production
   ```

### Step 5: Verify Deployment

1. Vercel Dashboard shows "Ready" status
2. Test live domain: `https://<project>.vercel.app`
3. Check API routes: `https://<project>.vercel.app/api/health`
4. Test rate limiting: Multiple requests within 15 seconds
5. Test email collection: Submit email in modal

---

## Post-Deployment Steps

### 1. Domain Configuration
```bash
# Add custom domain in Vercel Dashboard
# DNS Settings → nameservers or CNAME record

# Point domain to Vercel:
# For Namecheap/GoDaddy: Add CNAME to vercel.app domain
# For CloudFlare: Add CNAME with Vercel nameservers
```

### 2. Monitoring
- Enable Vercel Analytics
- Set up error tracking (Sentry optional)
- Monitor rate limiting effectiveness

### 3. API Health Check
Test these endpoints:

```bash
# Health check
curl https://<domain>/api/health

# Rate limiting
for i in {1..150}; do
  curl https://<domain>/api/health &
done
# Should reject ~50 requests with 429 status

# Email submission (valid)
curl -X POST https://<domain>/api/emails \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}'

# Email submission (invalid)
curl -X POST https://<domain>/api/emails \
  -H "Content-Type: application/json" \
  -d '{"email": "invalid-email"}'
# Should return 400 status
```

### 4. Security Verification
- [ ] CORS headers present
- [ ] Rate limiting active
- [ ] Email validation working
- [ ] Sensitive data not exposed
- [ ] Error messages don't leak internals

---

## Rollback Procedures

### Quick Rollback to Previous Deployment

**Option 1: Vercel Dashboard**
1. Go to Deployments tab
2. Find previous deployment
3. Click "Promote to Production"

**Option 2: Using Git**
```bash
# Identify previous commit
git log --oneline

# Revert to previous commit
git revert HEAD

# Push change
git push origin main

# Vercel auto-deploys on push
```

### Manual Rollback (Emergency)
```bash
# Stop current deployment in Vercel Dashboard
# Manually trigger build of previous commit
# Or delete current deployment and re-push

git checkout <commit-hash>
git push -f origin main  # DANGEROUS - use only in emergency
```

---

## Continuous Deployment (CD)

Vercel automatically deploys when:
1. Code is pushed to `main` branch
2. Pull requests are created (preview deployment)
3. Scheduled deployments (if configured)

### Disable Auto-Deploy
Vercel Dashboard → Settings → Git Integrations → Uncheck "Deploy on every push"

---

## Troubleshooting

### Build Fails: "npm ERR! 404"
```bash
# Delete package-lock.json and reinstall
rm package-lock.json
npm install
git add package-lock.json
git commit -m "Update lock file"
git push origin main
```

### Environment Variable Not Found
1. Verify variable set in Vercel Dashboard
2. Redeploy after adding variable: Settings → Deployments → Trigger Build
3. Check build logs for variable reference

### API Routes Return 404
```
Issue: vercel.json routing incorrect
Fix:
  1. Verify vercel.json present
  2. Check build output includes /api routes
  3. Test locally: npm run dev
  4. Check Vercel Build Logs for errors
```

### Rate Limiting Not Working
```
Issue: Rate limiter may not work across serverless instances
Fix:
  1. Use Vercel KV (Redis) for distributed rate limiting
  2. Add to package.json: npm install @vercel/kv
  3. Update rateLimit.ts to use Vercel KV
  4. Configure KV in Vercel Dashboard
```

### Email Data Lost
```
Issue: Emails stored in memory, lost on redeploy
Fix:
  1. Add database: Vercel Postgres or MongoDB
  2. Update waitlist.ts to use database
  3. Migrate data management away from in-memory
```

---

## Production Checklist

- [ ] .env.local not committed
- [ ] data/emails.json not committed
- [ ] GEMINI_API_KEY set in Vercel (not hardcoded)
- [ ] API_PORT configured
- [ ] Build command: `npm run build`
- [ ] Output directory: `dist`
- [ ] CORS headers configured
- [ ] Rate limiting active
- [ ] Error boundary implemented
- [ ] 404 page routing to index.html
- [ ] Analytics tracking enabled
- [ ] SEO metadata set
- [ ] Robots.txt configured
- [ ] Sitemap.xml accessible

---

## Monitoring & Maintenance

### Daily
- Check Vercel dashboard for errors
- Monitor deployment status

### Weekly
- Review analytics
- Check error logs
- Test API endpoints

### Monthly
- Review rate limiting statistics
- Update dependencies: `npm update`
- Run security audit: `npm audit`
- Backup email data

---

## Advanced Configuration

### Custom Domain
```json
{
  "env": {
    "VITE_API_URL": "@api_url"
  }
}
```

### Performance Optimization
- Enable Vercel Image Optimization
- Configure cache headers
- Use Vercel Analytics

### Security Headers
Already configured in next.config.js / vercel.json:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`

---

## Support & Resources

- **Vercel Docs:** https://vercel.com/docs
- **React + Vite:** https://vitejs.dev/
- **Express.js:** https://expressjs.com/
- **Gemini API:** https://ai.google.dev/

---

**Last Updated:** November 16, 2025
**Status:** Ready for Production Deployment
**Next Steps:** Push to GitHub → Connect to Vercel → Deploy
