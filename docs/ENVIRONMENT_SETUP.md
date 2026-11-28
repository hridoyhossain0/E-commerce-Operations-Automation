# Environment Setup Guide — CommerceOps

## 1. Required Accounts & Services

| Service | Purpose | Free Tier | Sign Up |
| :--- | :--- | :--- | :--- |
| **GitHub** | Source control | Unlimited private repos | github.com |
| **Vercel** | Hosting + Serverless | Hobby: 100 GB bandwidth | vercel.com |
| **Neon** | Serverless PostgreSQL | Free: 0.5 GB, 190h compute | neon.tech |
| **Resend** | Transactional email | 3,000 emails/mo | resend.com |
| **Stripe** | Billing (M10+) | Pay per transaction | stripe.com |
| **OpenAI/Anthropic** | AI column mapping (optional) | Pay per use | platform.openai.com |

---

## 2. Local Development Environment

### 2.1 Prerequisites
```bash
# Verify versions
node --version   # ≥ 20.0.0
npm --version    # ≥ 10.0.0
git --version    # Any recent version
```

### 2.2 IDE Setup (VS Code Recommended)

**Extensions:**
- `esbenp.prettier-vscode` — Format on save
- `dbaeumer.vscode-eslint` — ESLint integration
- `bradlc.vscode-tailwindcss` — Tailwind IntelliSense
- `prisma.prisma` — Drizzle syntax highlighting (works for Drizzle too)
- `ms-playwright.playwright` — E2E test runner

**Settings (`settings.json`):**
```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit"
  },
  "typescript.tsdk": "node_modules/typescript/lib",
  "tailwindCSS.experimental.classRegex": [
    ["cva\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"],
    ["cn\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"]
  ]
}
```

---

## 3. Project Initialization

### 3.1 Clone Repository
```bash
git clone <your-repo-url>
cd "E-commerce Operations Automation/front_end"
```

### 3.2 Install Dependencies
```bash
npm install
```

### 3.3 Environment Configuration
```bash
cp .env.example .env
```

**Edit `.env` with your credentials:**
```env
# ===========================================
# DATABASE (Neon) - REQUIRED
# ===========================================
DATABASE_URL="postgresql://user:pass@ep-xxx.neon.tech/db?sslmode=require"

# ===========================================
# BETTER AUTH - REQUIRED
# ===========================================
# Generate with: openssl rand -base64 32
BETTER_AUTH_SECRET="your-32-char-minimum-secret-here"
BETTER_AUTH_URL="http://localhost:3000"

# ===========================================
# EMAIL (Resend) - OPTIONAL
# ===========================================
RESEND_API_KEY="re_xxxxxxxxxxxxx"

# ===========================================
# AI (OpenAI) - OPTIONAL
# ===========================================
OPENAI_API_KEY="sk-xxxxxxxxxxxxx"

# ===========================================
# STRIPE - OPTIONAL (M10+)
# ===========================================
STRIPE_SECRET_KEY="sk_test_xxxxxxxxxxxxx"
STRIPE_WEBHOOK_SECRET="whsec_xxxxxxxxxxxxx"
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_xxxxxxxxxxxxx"
```

### 3.4 Generate Secure Secrets
```bash
# Better Auth secret (32+ chars)
openssl rand -base64 32

# Or use Node
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

---

## 4. Neon Database Setup

### 4.1 Create Neon Project
1. Go to [console.neon.tech](https://console.neon.tech)
2. Click "Create Project"
3. Name: `commerceops-dev` (or your choice)
4. Region: Choose closest to you (e.g., `us-east-1`, `eu-central-1`)
5. PostgreSQL version: `16` (default)
6. Click "Create Project"

### 4.2 Get Connection String
1. In Neon dashboard, click "Connect"
2. Select "Pooled connection" (for serverless)
3. Copy the connection string
4. Paste into `.env` as `DATABASE_URL`

**Format:**
```
postgresql://<user>:<password>@<endpoint>/<database>?sslmode=require
```

### 4.3 Create Development Branch (Optional)
```bash
# Via Neon CLI (if installed)
neon branches create --name dev-<your-name> --project <project-id>
```

---

## 5. Database Migration

### 5.1 Generate Migration
```bash
npm run db:generate
# Creates migration file in src/server/db/migrations/
```

### 5.2 Apply Migration
```bash
npm run db:migrate
# Applies to Neon database
```

### 5.3 Verify Schema
```bash
npm run db:studio
# Opens Drizzle Studio at http://localhost:4983
# Browse tables, run queries, verify data
```

### 5.4 Seed Sample Data (After M3)
```bash
npm run db:seed
# Loads 50 sample orders with planted exceptions
```

---

## 6. Better Auth Configuration

### 6.1 Verify Auth Config
Check `src/server/auth/index.ts` exists with:
- Email/password enabled
- Magic link enabled
- Organization/workspace plugin enabled
- `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` from env

### 6.2 Test Auth Locally
```bash
npm run dev
# Open http://localhost:3000
# Should redirect to /login
# Register new account → creates workspace automatically
```

---

## 7. Vercel Setup (For Deployment)

### 7.1 Install Vercel CLI
```bash
npm i -g vercel
```

### 7.2 Login & Link Project
```bash
vercel login
vercel link
# Select existing project or create new
```

### 7.3 Pull Environment Variables
```bash
vercel env pull .env.local
# Downloads production env vars to .env.local
# DO NOT commit .env.local
```

---

## 8. Resend Email Setup (Optional)

### 8.1 Create Account
1. Go to [resend.com](https://resend.com)
2. Sign up with GitHub/email
3. Verify email address

### 8.2 Verify Domain (Production)
1. Domains → Add Domain
2. Add DNS records as instructed
3. Wait for verification

### 8.3 Create API Key
1. API Keys → Create Key
2. Name: `commerceops-dev`
3. Copy key → Add to `.env` as `RESEND_API_KEY`

### 8.4 Test Email
```bash
# In Node REPL or test script
const { Resend } = require("resend");
const resend = new Resend(process.env.RESEND_API_KEY);
await resend.emails.send({
  from: "onboarding@resend.dev", // Test domain
  to: "your-email@example.com",
  subject: "Test from CommerceOps",
  html: "<p>It works!</p>",
});
```

---

## 9. Stripe Setup (M10+ - Optional for Now)

### 9.1 Create Account
1. Go to [stripe.com](https://stripe.com)
2. Activate test mode (toggle in dashboard)

### 9.2 Get API Keys
1. Developers → API Keys
2. Copy `Publishable key` → `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
3. Copy `Secret key` → `STRIPE_SECRET_KEY`

### 9.3 Create Products & Prices
```bash
# Via Stripe CLI (recommended)
stripe login
stripe products create --name="Starter" --description="Up to 1,000 orders/mo"
stripe prices create --product=prod_xxx --unit-amount=1200 --currency=usd --recurring[interval]=month
# Repeat for Growth ($29), Pro ($59)
```

### 9.4 Configure Webhook
1. Developers → Webhooks → Add endpoint
2. URL: `https://your-app.vercel.app/api/webhooks/stripe`
3. Events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`
4. Copy signing secret → `STRIPE_WEBHOOK_SECRET`

---

## 10. OpenAI/Anthropic Setup (Optional - AI Column Mapping)

### 10.1 OpenAI
1. Go to [platform.openai.com](https://platform.openai.com)
2. Create API key
3. Add to `.env` as `OPENAI_API_KEY`

### 10.2 Anthropic (Alternative)
1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Create API key
3. Add to `.env` as `ANTHROPIC_API_KEY`

---

## 11. Verification Checklist

Run through each item before starting development:

- [ ] Node.js ≥ 20 installed
- [ ] npm ≥ 10 installed
- [ ] Git configured with your identity
- [ ] Repository cloned
- [ ] `npm install` completes without errors
- [ ] `.env` created from `.env.example`
- [ ] `DATABASE_URL` points to Neon project
- [ ] `BETTER_AUTH_SECRET` is 32+ random characters
- [ ] `BETTER_AUTH_URL` = `http://localhost:3000`
- [ ] `npm run db:generate` succeeds
- [ ] `npm run db:migrate` succeeds
- [ ] `npm run db:studio` opens and shows tables
- [ ] `npm run dev` starts without errors
- [ ] `http://localhost:3000` loads (redirects to login)
- [ ] Can register new account
- [ ] Workspace created on signup
- [ ] Can sign in/out

---

## 12. Troubleshooting

| Issue | Solution |
| :--- | :--- |
| `npm install` fails with peer deps | `npm install --legacy-peer-deps` |
| `DATABASE_URL` connection refused | Use pooled connection string; check Neon IP allowlist (0.0.0.0/0) |
| `BETTER_AUTH_SECRET` error | Must be 32+ chars; regenerate with `openssl rand -base64 32` |
| Migration fails | Check Neon dashboard for existing tables; drop and re-run if dev |
| `npm run dev` port in use | `PORT=3001 npm run dev` or kill process on 3000 |
| TypeScript errors in `node_modules` | Delete `node_modules`, `package-lock.json`, re-run `npm install` |
| Tailwind styles not applying | Ensure `@import "tailwindcss";` in `globals.css`; restart dev server |
| Auth redirect loop | Check `BETTER_AUTH_URL` matches exactly (no trailing slash) |

---

## 13. Useful Commands Reference

```bash
# Development
npm run dev              # Start dev server (Turbopack)
npm run build            # Production build
npm run start            # Preview production build
npm run lint             # ESLint
npm run typecheck        # TypeScript check

# Database
npm run db:generate      # Generate migration from schema
npm run db:migrate       # Apply migrations
npm run db:studio        # Open Drizzle Studio
npm run db:seed          # Seed sample data
npm run db:push          # Push schema directly (dev only)

# Testing
npm run test             # Vitest (unit + integration)
npm run test:watch       # Vitest watch mode
npm run test:coverage    # Coverage report
npm run test:e2e         # Playwright E2E
npm run test:a11y        # Accessibility tests

# Vercel
vercel dev               # Local Vercel simulation
vercel deploy            # Deploy preview
vercel --prod            # Deploy production

# Neon
neon branches list       # List branches
neon sql "SELECT * FROM orders"  # Run query
```

---

*Last updated: $(date)*