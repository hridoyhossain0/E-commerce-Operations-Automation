# Development Guidelines — CommerceOps

## 1. Code Style & Conventions

### TypeScript
- **Strict mode**: Enabled in `tsconfig.json` — never disable
- **No `any`**: Use `unknown` + type guards, or proper generics
- **Explicit returns**: For all exported functions and Server Actions
- **Zod for validation**: All external input validated at boundary

### React/Next.js
- **Server Components by default**: Only add `'use client'` when interactivity required
- **Client Components**: Minimal, focused, at leaf nodes
- **Props interface**: Named `ComponentNameProps`
- **Event handlers**: `handleEventName` convention
- **Refs**: `useRef` for DOM, `forwardRef` for reusable components

### File Naming
| Type | Convention | Example |
| :--- | :--- | :--- |
| Components | PascalCase | `ExceptionTable.tsx` |
| Utilities | camelCase | `formatCurrency.ts` |
| Server Actions | camelCase + `.ts` | `resolveException.ts` |
| Pages | `page.tsx` (Next.js convention) | — |
| Layouts | `layout.tsx` | — |
| Styles | `globals.css` | — |
| Tests | `.test.ts` / `.test.tsx` | `exceptions.test.ts` |

### Import Order
```typescript
// 1. External packages
import { z } from "zod";
import { db } from "@/server/db";

// 2. Internal absolute imports (@/ alias)
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";

// 3. Relative imports (avoid when possible)
import { ExceptionRow } from "./exception-row";
```

---

## 2. Component Architecture

### Server Component Pattern
```tsx
// ✅ Good: Server component fetches data, passes to client components
// src/app/(dashboard)/inbox/page.tsx
import { ExceptionTable } from "@/components/triage/exception-table";
import { getExceptions } from "@/server/actions/triage";

export default async function InboxPage() {
  const exceptions = await getExceptions(); // Server-side fetch
  return <ExceptionTable initialData={exceptions} />;
}
```

### Client Component Pattern
```tsx
// ✅ Good: Client component for interactivity only
// src/components/triage/exception-table.tsx
"use client";

import { useState } from "react";
import { SeverityBadge } from "@/components/ui/badge";
import { SlideOverDrawer } from "@/components/triage/slide-over-drawer";

interface ExceptionTableProps {
  initialData: Exception[];
}

export function ExceptionTable({ initialData }: ExceptionTableProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // ... interactive logic
}
```

### Compound Components Pattern
```tsx
// For complex UI like Select, Tabs, Dropdown
<Select>
  <Select.Trigger />
  <Select.Content>
    <Select.Item value="critical">Critical</Select.Item>
    <Select.Item value="warning">Warning</Select.Item>
  </Select.Content>
</Select>
```

---

## 3. Database & Query Patterns

### Workspace-Scoped Queries (MANDATORY)
```typescript
// ❌ NEVER DO THIS — leaks data across tenants
const orders = await db.select().from(orders);

// ✅ ALWAYS DO THIS — tenant isolation enforced
const orders = await db
  .select()
  .from(orders)
  .where(eq(orders.workspaceId, currentWorkspaceId));

// Helper for consistent scoping
export async function withWorkspace<T>(
  workspaceId: string,
  fn: (db: WorkspaceDB) => Promise<T>
): Promise<T> {
  const scopedDb = db.$extends({
    query: {
      orders: { where: () => ({ workspaceId }) },
      inventoryItems: { where: () => ({ workspaceId }) },
      exceptions: { where: () => ({ workspaceId }) },
      // ... all operational tables
    },
  });
  return fn(scopedDb);
}
```

### Server Action Template
```typescript
// src/server/actions/triage.ts
import { createServerAction } from "better-auth/server";
import { z } from "zod";
import { db } from "../db";
import { exceptions } from "../db/schema";
import { eq, and } from "drizzle-orm";

const resolveExceptionSchema = z.object({
  exceptionId: z.string().uuid(),
  resolutionNotes: z.string().max(500).optional(),
});

export const resolveException = createServerAction(
  resolveExceptionSchema,
  async (input, { ctx }) => {
    const { workspaceId, userId } = ctx.session;
    
    // 1. Verify workspace membership
    const membership = await db
      .select()
      .from(workspaceMembers)
      .where(and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, userId)
      ))
      .limit(1);
    
    if (!membership.length) {
      return { success: false, error: "Not a member of this workspace" };
    }
    
    // 2. Perform action with workspace-scoped query
    await db
      .update(exceptions)
      .set({ 
        status: "resolved",
        resolvedAt: new Date(),
        resolvedBy: userId
      })
      .where(and(
        eq(exceptions.id, input.exceptionId),
        eq(exceptions.workspaceId, workspaceId) // Double-check tenant
      ));
    
    return { success: true, data: { exceptionId: input.exceptionId } };
  }
);
```

---

## 4. Error Handling

### Server Action Errors
```typescript
// Return type always: { success: boolean; data?: T; error?: string }
type ActionResult<T> = 
  | { success: true; data: T }
  | { success: false; error: string };

// Client handles uniformly:
const result = await resolveException({ exceptionId: "..." });
if (!result.success) {
  toast.error(result.error);
  return;
}
// Use result.data
```

### API Route Errors
```typescript
// Standardized error response
return Response.json(
  { error: "Human message", code: "VALIDATION_ERROR" },
  { status: 400 }
);
```

### Never Expose
- Stack traces to end users
- Database error details
- Internal IDs in error messages (use generic "Record not found")

---

## 5. CSS & Styling

### Tailwind v4 with CSS Variables
```css
/* globals.css - defines design tokens */
:root {
  --surface: #FFFFFF;
  --text-primary: #0F172A;
  --accent: #2563EB;
  --critical: #EF4444;
  /* ... */
}

/* Component usage */
.my-button {
  @apply bg-[var(--accent)] text-[var(--accent-text)] 
         hover:bg-[var(--accent-hover)]
         focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)];
}
```

### No Hardcoded Colors
```tsx
// ❌ Bad
<div className="bg-blue-500 text-white" />

// ✅ Good
<div className="bg-[var(--accent)] text-[var(--accent-text)]" />

// ✅ Good (semantic utility)
<div className="bg-primary text-primary-foreground" />
```

### Responsive Patterns
```tsx
// Mobile-first
<div className="p-3 md:p-6 lg:p-8" />

// Sidebar responsive
<aside className="w-16 md:w-64" />

// Table responsive
<div className="overflow-x-auto">
  <table className="min-w-full">...</table>
</div>
```

---

## 6. Accessibility Checklist (Per Component)

- [ ] Semantic HTML (`<button>`, `<nav>`, `<main>`, `<table>`)
- [ ] `focus-visible` ring on all interactive elements
- [ ] `aria-label` on icon-only buttons
- [ ] `aria-expanded` / `aria-controls` on dropdowns/drawers
- [ ] `role="dialog"` + `aria-modal="true"` on modals
- [ ] `aria-live="polite"` on toasts/status updates
- [ ] Color contrast ≥ 4.5:1 (test in both light/dark)
- [ ] Keyboard navigation: Tab, Enter, Escape, Arrow keys
- [ ] `prefers-reduced-motion` respected

---

## 7. Git Workflow

### Branch Naming
| Type | Format | Example |
| :--- | :--- | :--- |
| Feature | `feat/<short-description>` | `feat/exception-inbox` |
| Fix | `fix/<short-description>` | `fix/csv-import-timeout` |
| Refactor | `refactor/<area>` | `refactor/triage-components` |
| Docs | `docs/<area>` | `docs/api-documentation` |
| Chore | `chore/<task>` | `chore/update-dependencies` |

### Commit Messages
```
<type>(<scope>): <subject>

<body>

<footer>
```

Types: `feat`, `fix`, `refactor`, `docs`, `chore`, `test`, `style`, `perf`

Example:
```
feat(triage): add severity filter tabs to inbox

- Add Critical/Warning/Needs Info filter buttons
- Update exception query to respect filter
- Add empty state for filtered views

Closes #42
```

### PR Requirements
- [ ] All tests pass (`npm run test`)
- [ ] TypeScript strict passes (`npm run typecheck`)
- [ ] ESLint passes (`npm run lint`)
- [ ] Build succeeds (`npm run build`)
- [ ] Accessibility audit passes
- [ ] Self-review completed
- [ ] Documentation updated if API changed

---

## 8. Dependency Management

### Adding Dependencies
1. Check if existing utility covers the need
2. Prefer lightweight, tree-shakeable packages
3. Avoid: moment.js (use `date-fns`), lodash (use native), heavy UI libs
4. Document in `README.md` and `AGENTS.md`

### Current Approved Dependencies
| Category | Packages |
| :--- | :--- |
| **Core** | `next`, `react`, `react-dom`, `typescript` |
| **Database** | `drizzle-orm`, `@neondatabase/serverless`, `pg` |
| **Auth** | `better-auth` |
| **Validation** | `zod` |
| **CSV** | `papaparse` |
| **Icons** | `lucide-react` |
| **Styling** | `tailwindcss` (v4), `@tailwindcss/typography` |
| **Testing** | `vitest`, `@testing-library/react`, `playwright`, `msw` |
| **Email** | `resend` (optional) |
| **Billing** | `stripe` (optional, M10+) |

### Do Not Add Without Discussion
- State management libraries (Redux, Zustand, Jotai) — React Context + Server Components sufficient
- Animation libraries (Framer Motion) — CSS transitions only
- UI component libraries (shadcn/ui, Radix, MUI) — Custom primitives per design system
- Date libraries (Moment, Day.js) — `date-fns` if needed, otherwise native `Intl`

---

## 9. Performance Guidelines

### Database
- Always select specific columns (avoid `SELECT *`)
- Use indexes on `workspace_id` + filter columns
- Paginate: `limit(50)` max per request
- Use `sql` tagged templates for complex queries

### React
- Server Components for data fetching
- `React.memo` for expensive client components
- `useMemo` / `useCallback` for derived state
- Avoid inline object creation in render

### Bundle Size
- `npm run build` → check `.next/analyze` (if configured)
- Dynamic imports for heavy features: `import("@/components/heavy").then(...)`
- No unnecessary dependencies

---

## 10. Security Checklist (Per Feature)

- [ ] Input validated with Zod at API/Server Action boundary
- [ ] Workspace membership verified before any DB operation
- [ ] `workspace_id` scoped on every query
- [ ] No secrets in client code or logs
- [ ] Rate limiting on write endpoints
- [ ] CSRF protected (Better Auth handles)
- [ ] XSS prevented (escape user content, no `dangerouslySetInnerHTML`)
- [ ] SQL injection prevented (Drizzle parameterized queries only)

---

## 11. Debugging Tips

### Database
```bash
# Open Drizzle Studio
npm run db:studio

# View generated SQL
# In Drizzle: db.select().from(orders).toSQL()
```

### Server Actions
```typescript
// Add debug logging
console.log("[DEBUG] resolveException input:", input);
// Check terminal running `npm run dev`
```

### Next.js
- `npm run dev` → check terminal for server logs
- Browser DevTools → Network → check Server Action responses
- React DevTools → Component tree, props, state

---

*Last updated: $(date)*