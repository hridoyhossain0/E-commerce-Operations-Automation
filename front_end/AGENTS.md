# CommerceOps Agent Instructions

This is the central AI engineering instructions file. Follow these conventions:

## Color Tokens (Tailwind v4)
```css
:root {
  --surface: #FFFFFF;
  --surface-2: #F8FAFC;
  --surface-3: #F1F5F9;
  --border: #E2E8F0;
  --text-primary: #0F172A;
  --text-secondary: #475569;
  --text-muted: #94A3B8;
  --accent: #2563EB;
  --critical: #EF4444;
  --warning: #F59E0B;
  --info: #3B82F6;
  --success: #10B981;
}
```

## Design System Conventions
- **Monospace usage:** Use `font-mono` for order numbers, SKUs, IDs, timestamps
- **Severity badges:** `bg-[var(--critical)]/10 text-[var(--critical)]` etc.
- **Table alignment:** `text-right` on numeric/id columns
- **Sidebar collapse:** Use `w-64` expanded, `w-16` collapsed (icons only)
- **Drawer width:** Fixed at `w-80` (420px) on desktop, `full` on mobile

## Code Style
- **Imports:** Absolute paths from `src/` root
- **Components:** PascalCase, functional components with TypeScript
- **Server Components:** Default; use `use client` only for interactivity
- **Naming:** `kebab-case` for files, `camelCase` for variables/functions
- **Tailwind:** Use CSS variables for colors; avoid hardcoded hex in components

## Database Conventions
- All operational tables must have `workspace_id` foreign key
- Row-level tenant checks via middleware/better-auth middleware
- Drizzle schema in `front_end/src/server/db/schema.ts`

## Common Patterns
- Server Actions return `{ success: boolean; data?: T; error?: string }`
- Error toast: `toast.error(message, { title: "Error" })`
- Success toast: `toast.success(message, { title: "Success" })`
- Loading skeleton: `<Skeleton className="h-6 w-..." />`
- Empty state: `<EmptyState illustration="order" message="No orders yet" />`

## Do Not
- ❌ Do not assume database connectivity exists without verification
- ❌ Do not overwrite Better Auth config without reviewing auth/index.ts
- ❌ Do not add new dependencies without documenting in README
- ❌ Do not generate code that references unimplemented features