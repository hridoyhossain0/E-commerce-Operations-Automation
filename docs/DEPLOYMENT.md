# Deployment Guide — CommerceOps

## 1. Prerequisites

- **Node.js** ≥ 20.x (LTS)
- **npm** ≥ 10.x
- **Git** for version control
- **Vercel account** (free tier works for MVP)
- **Neon account** (free tier works for MVP)
- **Better Auth** (open source, no account needed)
- **Resend account** (optional, for email)
- **Stripe account** (optional, for billing)

---

## 2. Local Development Setup

### 2.1 Clone & Install
```bash
git clone <your-repo-url>
cd "E-commerce Operations Automation/front_end"
npm install
```

### 2.2 Environment Variables
```bash
cp .env.example .env
```

Edit `.env` with your values:
```env
# Database (Neon)
DATABASE_URL="postgresql://user:pass@ep-xxx.neon.tech/db?sslmode=require"

# Better Auth
BETTER_AUTH_SECRET="generate-with-openssl-rand-base64-32"
BETTER_AUTH_URL="http://localhost:3000"

# Optional: Email (Resend)
RESEND_API_KEY="re_xxxxxxxxxxxxx"

# Optional: AI (OpenAI/Anthropic for column mapping)
OPENAI_API_KEY="sk-xxxxxxxxxxxxx"
```

Generate a secure secret:
```bash
openssl rand -base64 32
```

### 2.3 Database Setup
```bash
# Generate Drizzle migrations from schema
npm run db:generate

# Apply migrations to Neon
npm run db:migrate

# (Optional) Seed sample data
npm run db:seed
```

### 2.4 Run Development Server
```bash
npm run dev
# Opens at http://localhost:3000
```

---

## 3. Vercel Deployment (Production)

### 3.1 Connect Repository
1. Push to GitHub/GitLab/Bitbucket
2. Import project in Vercel dashboard
3. Select `front_end` as root directory

### 3.2 Configure Environment Variables
In Vercel Project Settings → Environment Variables, add:

| Name | Value | Environment |
| :--- | :--- | :--- |
| `DATABASE_URL` | `postgresql://...` (Neon production URL) | Production, Preview |
| `BETTER_AUTH_SECRET` | Your 32+ char secret | Production, Preview |
| `BETTER_AUTH_URL` | `https://your-app.vercel.app` | Production |
| `BETTER_AUTH_URL` | `https://your-app-git-branch.vercel.app` | Preview |
| `RESEND_API_KEY` | `re_...` | Production, Preview |
| `OPENAI_API_KEY` | `sk_...` | Production, Preview |

### 3.3 Build & Deploy
```bash
# Vercel auto-detects Next.js and runs:
# Build Command: npm run build
# Output Directory: .next (or standalone)
# Install Command: npm install
```

### 3.4 Custom Domain (Optional)
1. Vercel Settings → Domains → Add domain
2. Configure DNS (CNAME to `cname.vercel-dns.com`)
3. Update `BETTER_AUTH_URL` to your custom domain

---

## 4. Neon Database Setup

### 4.1 Create Project
1. Sign up at [neon.tech](https://neon.tech)
2. Create project → select region closest to Vercel (e.g., `us-east-1`)
3. Copy connection string (with `?sslmode=require`)

### 4.2 Branching Strategy
| Branch | Purpose |
| :--- | :--- |
| `main` / `production` | Production data |
| `staging` | Staging/preview data |
| `dev-<feature>` | Per-developer or per-PR branches |

### 4.3 Connection Pooling
Neon provides PgBouncer pooling automatically. Use the pooled connection string for serverless:
```
postgresql://user:pass@ep-xxx-pooler.neon.tech/db?sslmode=require
```

### 4.4 Backup & Recovery
- **Point-in-time recovery**: 7-day retention (automatic)
- **Manual snapshots**: Create before major migrations
- **Restore**: Neon dashboard → Branches → Restore point

---

## 5. Better Auth Configuration

### 5.1 Required Settings
```typescript
// src/server/auth/index.ts
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg" }),
  emailAndPassword: { enabled: true },
  magicLink: { enabled: true, expiresIn: 86400 }, // 24h
  socialProviders: {
    // github: { clientId: ..., clientSecret: ... }, // Optional
    // google: { clientId: ..., clientSecret: ... }, // Optional
  },
  organization: {
    enabled: true,
    createOrganizationOnSignUp: true,
    organizationLimit: 3, // Adjust per tier
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // 1 day
  },
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
});
```

### 5.2 OAuth Providers (Future)
Add to Vercel env vars:
- `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`

Configure redirect URIs:
- `https://your-app.vercel.app/api/auth/callback/github`
- `https://your-app.vercel.app/api/auth/callback/google`

---

## 6. Resend Email Setup (Optional)

### 6.1 Create Account
1. Sign up at [resend.com](https://resend.com)
2. Verify domain (or use `onboarding@resend.dev` for testing)
3. Create API key

### 6.2 Add to Environment
```env
RESEND_API_KEY="re_xxxxxxxxxxxxx"
```

### 6.3 Usage in Server Actions
```typescript
import { Resend } from "resend";
const resend = new Resend(process.env.RESEND_API_KEY);

await resend.emails.send({
  from: "CommerceOps <alerts@yourdomain.com>",
  to: userEmail,
  subject: "Critical Exception Alert",
  html: "<p>...</p>",
});
```

---

## 7. Stripe Billing Setup (M10+)

### 7.1 Create Products & Prices
| Tier | Monthly Price | Stripe Price ID |
| :--- | :--- | :--- |
| Free | $0 | N/A (no subscription) |
| Starter | $12 | `price_starter_monthly` |
| Growth | $29 | `price_growth_monthly` |
| Pro | $59 | `price_pro_monthly` |

### 7.2 Webhook Endpoint
```
https://your-app.vercel.app/api/webhooks/stripe
```

Events to listen:
- `checkout.session.completed`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_failed`

### 7.3 Environment Variables
```env
STRIPE_SECRET_KEY="sk_live_..." / "sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..." / "pk_test_..."
```

---

## 8. Build & TypeScript Commands

```bash
# Type check
npm run typecheck
# or
npx tsc --noEmit

# Lint
npm run lint

# Build (production)
npm run build

# Preview production build locally
npm run start

# Database commands
npm run db:generate    # Generate migration from schema
npm run db:migrate     # Apply migrations
npm run db:studio      # Open Drizzle Studio
npm run db:seed        # Seed sample data
```

---

## 9. Environment Variable Reference

| Variable | Required | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | ✅ | Neon PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | ✅ | 32+ char random string |
| `BETTER_AUTH_URL` | ✅ | Your app's base URL |
| `RESEND_API_KEY` | ❌ | Transactional email |
| `OPENAI_API_KEY` | ❌ | AI column mapping/drafts |
| `STRIPE_SECRET_KEY` | ❌ | Billing (M10+) |
| `STRIPE_WEBHOOK_SECRET` | ❌ | Webhook verification |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | ❌ | Client-side Stripe |

---

## 10. Health Checks & Monitoring

### 10.1 Health Endpoint
```typescript
// src/app/api/health/route.ts
export async function GET() {
  try {
    // Check DB connection
    await db.execute(sql`SELECT 1`);
    return Response.json({ status: "healthy", timestamp: new Date().toISOString() });
  } catch (e) {
    return Response.json({ status: "unhealthy", error: String(e) }, { status: 503 });
  }
}
```

### 10.2 Vercel Analytics
Enable in Vercel dashboard → Analytics (free tier includes basic metrics).

### 10.3 Error Tracking (Sentry - Optional)
```bash
npm install @sentry/nextjs
npx @sentry/wizard -i nextjs
```

---

## 11. Rollback Procedure

### 11.1 Vercel Instant Rollback
1. Vercel Dashboard → Deployments
2. Find last working deployment
3. Click "..." → "Promote to Production"

### 11.2 Database Rollback (Neon)
1. Neon Dashboard → Branches
2. Select `production` branch
3. Click "Restore" → Choose point-in-time before bad migration
4. Creates new branch → Update `DATABASE_URL` to new branch

### 11.3 Code Rollback
```bash
git revert <bad-commit>
git push origin main
# Vercel auto-deploys revert
```

---

## 12. Performance Checklist (Pre-Launch)

- [ ] `npm run build` completes without errors
- [ ] Lighthouse score ≥ 90 (Performance, Accessibility, Best Practices, SEO)
- [ ] Database queries < 100ms (check Neon query insights)
- [ ] Page load < 2s on 3G throttle
- [ ] No console errors in production
- [ ] All environment variables set in Vercel
- [ ] Rate limiting tested
- [ ] Error boundaries catch and report gracefully

---

## 13. Troubleshooting

| Issue | Solution |
| :--- | :--- |
| "Cannot find module '@/server/db'" | Check `tsconfig.json` paths: `"@/*": ["./src/*"]` |
| Better Auth "Invalid secret" | Ensure `BETTER_AUTH_SECRET` matches in `.env` and Vercel |
| Neon "connection refused" | Use pooled connection string; check IP allowlist (0.0.0.0/0 for Vercel) |
| "workspace_id column not found" | Run `npm run db:migrate` after schema changes |
| CSV import timeout | Increase Vercel function timeout (max 60s on Hobby); use chunked processing |
| Hydration mismatch | Ensure server/client render same; check `useEffect` for client-only code |

---

## 14. Cost Estimate (Monthly)

| Service | Free Tier | Paid Tier (Est.) |
| :--- | :--- | :--- |
| **Vercel** | $0 (Hobby) | $20/mo (Pro) |
| **Neon** | $0 (Free tier: 0.5 GB, 190h compute) | $19/mo (Scale: 10 GB) |
| **Better Auth** | $0 (Open source) | $0 |
| **Resend** | $0 (3,000 emails/mo) | $20/mo (50,000) |
| **Stripe** | $0 (2.9% + 30¢ per transaction) | Same |
| **OpenAI** | $0 (pay-as-you-go) | ~$5-10/mo for column mapping |
| **Total (MVP)** | **$0** | **~$44-64/mo** |

---

*Last updated: $(date)*