# Security Documentation — CommerceOps

## 1. Authentication Security

### Better Auth Configuration
- **Password hashing**: Argon2 (default) or Bcrypt (fallback) — never plaintext
- **Session cookies**: httpOnly, SameSite=Lax, Secure (HTTPS only)
- **CSRF protection**: Built-in Better Auth middleware; tokens rotated on sign-in
- **Session timeout**: Configurable; default 30 days inactive, 24h absolute
- **Magic link flow**: Single-use tokens, 24h expiry, one-time only
- **OAuth (future)**: Supabase/Google/GitHub OAuth with same session security

### Environment Variables
| Variable | Required | Description |
| :--- | :--- | :--- |
| `BETTER_AUTH_SECRET` | Yes | Random 32+ char secret for session signing |
| `BETTER_AUTH_URL` | Yes | Your app base URL (must match deployed domain) |
| `NEXTAUTH_URL` | Yes (fallback) | Alternative auth URL |

### Do Not
- ❌ Never expose `BETTER_AUTH_SECRET` in client code
- ❌ Never hardcode authentication URLs
- ❌ Never disable CSRF protection for convenience

## 2. Tenant Isolation Security

### Row-Level Tenant Enforcement
- **Every query** to operational tables (`orders`, `inventory_items`, `exceptions`, `exception_rules`, `import_audit_logs`) must include `WHERE workspace_id = currentWorkspaceId`
- **Better Auth middleware** checks workspace membership before any DB operation
- **Never** write bare `select()` without workspace scoping — will fail auth check at runtime

### Middleware Pattern
```typescript
// All Server Actions and API routes should start with:
export const resolveException = createServerAction(async (input, { ctx }) => {
  const { workspaceId } = ctx.session; // Injected by Better Auth
  
  // Verify user is a member of this workspace
  const isMember = await db
    .select().from(workspaceMembers)
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .limit(1);
  
  if (isMember.length === 0) {
    return { success: false, error: "Permission denied — not a member of this workspace" };
  }
  
  // ✅ Proceed with workspace-scoped queries
});
```

### Do Not
- ❌ Never trust client-supplied `workspaceId` — always validate via Better Auth session
- ❌ Never write a query that filters only by client-provided IDs without workspace check
- ❌ Never skip the membership verification step "for performance"

## 3. Input Validation Security

### Zod Schemas
All API payloads and Server Action inputs must be validated with Zod schemas.

### Validation Guidelines
- **String fields**: `.min(1, "Required").max(255, "Too long")`; `.trim()`
- **Email fields**: `.email("Invalid email format")`
- **Numeric fields**: `.int().min(0).max(1000000)` — avoid floating point
- **UUID fields**: `.uuid("Invalid ID format")`
- **Enumerated fields**: `.refine(val => validValues.includes(val), "Invalid value")`
- **Arrays**: `.min(1, "At least one required").max(100, "Too many items")`

### Do Not
- ❌ Never skip Zod validation "because it's internal"
- ❌ Never use `any` type for input data without a cast + validation
- ❌ Never trust client-supplied `workspaceId`, `orderId`, or `userId` without verification

### Example Zod Schema
```typescript
import { z } from "zod";

export const resolveExceptionSchema = z.object({
  exceptionId: z.string().uuid("Invalid exception ID format"),
  resolutionNotes: z.string().max(500).optional(),
  resolvedByUserId: z.string().uuid().optional(),
});

type ResolveExceptionInput = z.infer<typeof resolveExceptionSchema>;

// Usage in Server Action
const parsed = resolveExceptionSchema.safeParse(input);
if (!parsed.success) {
  return { success: false, error: "Invalid input data" };
}
const validatedInput = parsed.data;
```

## 4. Data Sanitization

### XSS Prevention
- **Never** use `dangerouslySetInnerHTML` except with trusted content from the server
- **Escape** all user-generated content before rendering
- **Tailwind CSS v4** class names are sanitized by framework; avoid inline styles with user data

### SQL Injection Prevention
- **Use Drizzle ORM** `sql` tagged templates + parameterized queries — never concatenate strings
- **Never** write raw `SELECT * FROM orders WHERE id = ${clientId}` — always use `eq()` or parameterized `.where()`

### Do Not
- ❌ Never concatenate user input into raw SQL strings
- ❌ Never use `\`...${userInput}\`` in SQL queries

## 5. Secrets Management

### Required Secrets
| Secret | Purpose | Storage |
| :--- | :--- | :--- |
| `BETTER_AUTH_SECRET` | Session signing, JWT | `.env` only — never commit to repo |
| `DATABASE_URL` | Neon PostgreSQL connection | `.env` only — neon.tech manages SSL |
| `RESEND_API_KEY` (optional) | Transactional email alerts | `.env` only |

### Do Not
- ❌ Never commit `.env` files to git
- ❌ Never expose secrets in error messages or logs
- ❌ Never hardcode API keys in client components
- ❌ Use Vercel dashboard → Project Settings → Environment Variables for production secrets

### .env.example (never real values)
```env
# These are placeholder examples — replace with real values
DATABASE_URL="postgresql://user:pass@ep-prod-123.neon.tech/db?sslmode=require"
BETTER_AUTH_SECRET="replace-with-32-random-chars-minimum"
BETTER_AUTH_URL="https://commerceops.vercel.app"
RESEND_API_KEY="re_1234567890abcdef"
```

## 6. Rate Limiting & DoS Protection

### API Rate Limits
| Operation | Limit | per |
| :--- | :--- | :--- |
| Write (POST/PUT/DELETE) | 100 requests | per minute per workspace |
| Read (GET list) | 300 requests | per minute per workspace |
| Read (GET single) | 500 requests | per minute per workspace |

### Rate Limit Headers
```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1704067200
```

### Do Not
- ❌ Never disable rate limiting "for better UX"
- ❌ Never expose raw rate limit counters to end users (show friendly toast instead)

## 7. Error Handling & Logging

### Error Response Format
```typescript
{ error: "Human-readable message"; code?: string; details?: any }
```

### Never Log These
- User passwords or session tokens
- Credit card numbers or full banking details
- Personal identifying information (PII) without redaction
- Stack traces in production user-facing errors

### Safe Logging Pattern
```typescript
import pino from "pino";
const logger = pino({ level: "info" });

// Safe — no sensitive data
logger.info("Exception resolved", { 
  exceptionId, 
  workspaceId, 
  resolvedBy: userId, 
  timestamp: new Date().toISOString() 
});

// ❌ Unsafe — never log these
logger.error("Error occurred", { errorStack, userEmail, creditCard });
```

## 8. Backup & Recovery

### Database Backups
- **Neon** automatically performs point-in-time recovery (PITR) with 7-day retention
- **Manual snapshots**: Optional; schedule via Neon dashboard
- **Export strategy**: Daily CSV export of audit logs to S3/Backblaze (optional, post-MVP)

### Application Recovery
- **Vercel**: Auto-rollbacks on failed deployments
- **Better Auth**: Session data stored in database; restore from Neon backup
- **Disaster recovery**: Neon point-in-time recovery to any moment in last 7 days

### Do Not
- ❌ Never assume data loss won't happen — test backup restoration periodically
- ❌ Never skip database schema migrations — always run both up and verify

## 9. Accessibility & Input Sanitization Cross-Reference

| Threat | Mitigation |
| :--- | :--- |
| **XSS** | Escape all user input; `dangerouslySetInnerHTML` only with trusted content |
| **SQL Injection** | Drizzle ORM parameterized queries only |
| **CSRF** | Better Auth built-in protection; validate Origin/Referer headers |
| **Path Traversal** | Validate and sanitize any file paths; never use user input in fs operations |
| **Command Injection** | Never pass user input to shell commands |
| **Prototype Pollution** | Use `Object.create(null)` for untrusted data; avoid `JSON.parse` on untrusted data |
| **Open Redirects** | Validate redirect URLs against allowed hosts; never redirect based on user input |

## 10. Security Checklist (Run Before Every Deploy)

- [ ] All API routes have Zod input validation
- [ ] All Server Actions have Zod input validation
- [ ] Better Auth session verified on every protected route
- [ ] `workspace_id` scoped on every operational DB query
- [ ] No `dangerouslySetInnerHTML` with user-generated content
- [ ] `BETTER_AUTH_SECRET` is set and not committed to repo
- [ ] `DATABASE_URL` uses `sslmode=require`
- [ ] Rate limiting middleware configured
- [ ] No secrets in `.env` or source code
- [ ] Error responses don't expose stack traces to end users
- [ ] Focus-visible states on all interactive elements (accessibility)
- [ ] `prefers-reduced-motion` media query respected
- [ ] Contrast ratio ≥ 4.5:1 for text (WCAG AA)