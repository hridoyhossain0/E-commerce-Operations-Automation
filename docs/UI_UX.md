# UI/UX Design System — CommerceOps

## 1. Design Philosophy

**Calm Triage Aesthetic** — An operations tool must feel calm under pressure. High contrast, unambiguous severity signaling, minimal visual noise. Every pixel serves a purpose.

**References (inspired by, not copied):**
- Linear — Information density, interactions, keyboard-first
- Stripe — Typography scale, visual hierarchy, monospace data
- Raycast — Refined controls, productivity focus
- Vercel — Developer simplicity, trust

## 2. Color System

### Light Mode
```css
:root {
  /* Surfaces */
  --surface: #FFFFFF;        /* Primary card/container */
  --surface-2: #F8FAFC;      /* Page background, sidebar */
  --surface-3: #F1F5F9;      /* Table row hover, subtle bg */
  
  /* Borders & Dividers */
  --border: #E2E8F0;
  --border-strong: #CBD5E1;
  
  /* Text */
  --text-primary: #0F172A;    /* Headings, strong labels */
  --text-secondary: #475569;  /* Body text, descriptions */
  --text-muted: #94A3B8;      /* Placeholders, disabled, metadata */
  --text-inverse: #FFFFFF;    /* On dark backgrounds */
  
  /* Accent (Primary Actions) */
  --accent: #2563EB;
  --accent-hover: #1D4ED8;
  --accent-active: #1E40AF;
  --accent-bg: #EFF6FF;       /* Subtle bg for active states */
  --accent-text: #FFFFFF;     /* Text on accent bg */
  
  /* Severity Colors */
  --critical: #EF4444;
  --critical-hover: #DC2626;
  --critical-bg: #FEF2F2;
  --critical-text: #991B1B;
  
  --warning: #F59E0B;
  --warning-hover: #D97706;
  --warning-bg: #FFFBEB;
  --warning-text: #92400E;
  
  --info: #3B82F6;
  --info-hover: #2563EB;
  --info-bg: #EFF6FF;
  --info-text: #1E40AF;
  
  --success: #10B981;
  --success-hover: #059669;
  --success-bg: #ECFDF5;
  --success-text: #065F46;
  
  /* Focus */
  --focus-ring: #2563EB;
  --focus-ring-offset: #FFFFFF;
}
```

### Dark Mode
```css
@media (prefers-color-scheme: dark) {
  :root {
    /* Surfaces */
    --surface: #0F1623;
    --surface-2: #131B2A;
    --surface-3: #1A2332;
    
    /* Borders & Dividers */
    --border: #253143;
    --border-strong: #334155;
    
    /* Text */
    --text-primary: #F8FAFC;
    --text-secondary: #94A3B8;
    --text-muted: #64748B;
    --text-inverse: #0F172A;
    
    /* Accent */
    --accent: #3B82F6;
    --accent-hover: #60A5FA;
    --accent-active: #2563EB;
    --accent-bg: #1E3A5F;
    --accent-text: #FFFFFF;
    
    /* Severity */
    --critical: #DC2626;
    --critical-hover: #EF4444;
    --critical-bg: #1C1017;
    --critical-text: #FECACA;
    
    --warning: #D97706;
    --warning-hover: #F59E0B;
    --warning-bg: #1C170C;
    --warning-text: #FDE68A;
    
    --info: #2563EB;
    --info-hover: #3B82F6;
    --info-bg: #0C1322;
    --info-text: #BFDBFE;
    
    --success: #059669;
    --success-hover: #10B981;
    --success-bg: #0C1B16;
    --success-text: #A7F3D0;
    
    /* Focus */
    --focus-ring: #3B82F6;
    --focus-ring-offset: #0F1623;
  }
}
```

### Usage Rules
- **Never** hardcode hex values in components — always use CSS variables
- **Severity badges** use `--critical-bg`/`--critical-text` pattern for contrast
- **Accent** for primary actions only (one per view)
- **Borders** always `--border` — no `border-gray-200` etc.

## 3. Typography

### Font Stack
```css
/* Loaded via next/font/google in layout.tsx */
--font-sans: 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
--font-mono: 'JetBrains Mono', 'SF Mono', 'Fira Code', monospace;
```

### Type Scale
| Token | Size | Weight | Line Height | Letter Spacing | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `display` | 30px / 1.875rem | 700 | 1.2 | -0.02em | Page titles (rare) |
| `h1` | 24px / 1.5rem | 700 | 1.25 | -0.01em | Section headers |
| `h2` | 20px / 1.25rem | 600 | 1.3 | -0.01em | Subsection headers |
| `h3` | 16px / 1rem | 600 | 1.4 | 0 | Card titles, drawer headers |
| `body-lg` | 16px / 1rem | 400 | 1.6 | 0 | Primary body text |
| `body` | 14px / 0.875rem | 400 | 1.5 | 0 | Standard UI text |
| `body-sm` | 13px / 0.8125rem | 400 | 1.5 | 0 | Descriptions, hints |
| `caption` | 11px / 0.6875rem | 500 | 1.4 | 0.02em | Metadata, timestamps, badges |
| `mono-xs` | 11px | 400 | 1.5 | 0 | IDs, SKUs, order numbers |
| `mono-sm` | 13px | 400 | 1.5 | 0 | Tabular numbers, amounts |
| `mono-base` | 14px | 400 | 1.5 | 0 | Code snippets, technical data |

### Typography CSS Classes
```css
/* Applied globally via globals.css */
.text-display    { font-size: 1.875rem; font-weight: 700; line-height: 1.2; letter-spacing: -0.02em; }
.text-h1         { font-size: 1.5rem; font-weight: 700; line-height: 1.25; letter-spacing: -0.01em; }
.text-h2         { font-size: 1.25rem; font-weight: 600; line-height: 1.3; letter-spacing: -0.01em; }
.text-h3         { font-size: 1rem; font-weight: 600; line-height: 1.4; }
.text-body-lg    { font-size: 1rem; font-weight: 400; line-height: 1.6; }
.text-body       { font-size: 0.875rem; font-weight: 400; line-height: 1.5; }
.text-body-sm    { font-size: 0.8125rem; font-weight: 400; line-height: 1.5; }
.text-caption    { font-size: 0.6875rem; font-weight: 500; line-height: 1.4; letter-spacing: 0.02em; text-transform: uppercase; }
.text-mono-xs    { font-size: 0.6875rem; font-family: var(--font-mono); line-height: 1.5; }
.text-mono-sm    { font-size: 0.8125rem; font-family: var(--font-mono); line-height: 1.5; }
.text-mono-base  { font-size: 0.875rem; font-family: var(--font-mono); line-height: 1.5; }
```

### Usage Rules
- **Monospace** for: Order numbers, SKUs, IDs, timestamps, amounts (any tabular data)
- **Weight 600** for: Table headers, button labels, severity badges
- **Weight 400** for: Body text, descriptions
- **Uppercase + letter-spacing** for: Status labels, category tags

## 4. Spacing System

```css
:root {
  --space-1: 4px;   /* 0.25rem */
  --space-2: 8px;   /* 0.5rem */
  --space-3: 12px;  /* 0.75rem */
  --space-4: 16px;  /* 1rem */
  --space-5: 20px;  /* 1.25rem */
  --space-6: 24px;  /* 1.5rem */
  --space-8: 32px;  /* 2rem */
  --space-10: 40px; /* 2.5rem */
  --space-12: 48px; /* 3rem */
  --space-16: 64px; /* 4rem */
}
```

### Tailwind Mapping (for reference)
| CSS Var | Tailwind | Px | Rem |
| :--- | :--- | :--- | :--- |
| `--space-1` | `p-1` / `m-1` | 4 | 0.25 |
| `--space-2` | `p-2` / `m-2` | 8 | 0.5 |
| `--space-3` | `p-3` / `m-3` | 12 | 0.75 |
| `--space-4` | `p-4` / `m-4` | 16 | 1 |
| `--space-5` | `p-5` / `m-5` | 20 | 1.25 |
| `--space-6` | `p-6` / `m-6` | 24 | 1.5 |
| `--space-8` | `p-8` / `m-8` | 32 | 2 |
| `--space-10` | `p-10` / `m-10` | 40 | 2.5 |
| `--space-12` | `p-12` / `m-12` | 48 | 3 |
| `--space-16` | `p-16` / `m-16` | 64 | 4 |

## 5. Border Radius

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--radius-sm` | 4px | Buttons, inputs, badges |
| `--radius-md` | 6px | Cards, dialogs, dropdowns |
| `--radius-lg` | 8px | Slide-over drawer, modals |
| `--radius-xl` | 12px | Large containers (rare) |
| `--radius-full` | 9999px | Pills, avatar circles |

## 6. Shadows

```css
:root {
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);     /* Cards, table rows */
  --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1);    /* Dialogs, dropdowns */
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1);  /* Slide-over drawer */
  --shadow-xl: 0 20px 25px -5px rgb(0 0 0 / 0.15); /* Full-screen modal */
}
```

**Rule:** No colorful shadows. No `drop-shadow`. Subtle only.

## 7. Layout Dimensions

| Element | Value | Tailwind |
| :--- | :--- | :--- |
| Sidebar (expanded) | 256px | `w-64` |
| Sidebar (collapsed) | 64px | `w-16` |
| Header height | 48px | `h-12` |
| Slide-over drawer | 420px (desktop), 100vw (mobile) | `w-80` / `w-full` |
| Max content width | 1280px | `max-w-7xl` |
| Content padding (desktop) | 24px | `p-6` |
| Content padding (tablet) | 16px | `md:p-4` |
| Content padding (mobile) | 12px | `p-3` |

## 8. Responsive Breakpoints

| Breakpoint | Range | Tailwind |
| :--- | :--- | :--- |
| `sm` | ≥ 640px | `sm:` |
| `md` | ≥ 768px | `md:` |
| `lg` | ≥ 1024px | `lg:` |
| `xl` | ≥ 1280px | `xl:` |
| `2xl` | ≥ 1536px | `2xl:` |

### Sidebar Behavior
- **Desktop (≥1024px):** Fixed left, 240px, collapsible to 64px icon rail
- **Tablet (768–1023px):** Overlay drawer, toggled by hamburger, closes on route change
- **Mobile (<768px):** Overlay drawer, full height, swipe or tap backdrop to close

## 9. Component Specifications

### 9.1 Button
```tsx
// Variants: primary, secondary, ghost, danger
// Sizes: sm, md, lg
// Loading state: spinner + disabled
// Icon support: left/right
```

**Primary** — `bg-[var(--accent)] text-[var(--accent-text)] hover:bg-[var(--accent-hover)]`  
**Secondary** — `bg-[var(--surface-3)] text-[var(--text-primary)] hover:bg-[var(--border)]`  
**Ghost** — `text-[var(--text-secondary)] hover:bg-[var(--surface-3)]`  
**Danger** — `bg-[var(--critical)] text-[var(--critical-text)] hover:bg-[var(--critical-hover)]`

**Focus Ring:** `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--focus-ring-offset)]`

### 9.2 Badge (Severity)
```tsx
// Severity: critical | warning | info | success
// Size: sm (default), md
// Pill shape: rounded-full
```

**Critical:** `bg-[var(--critical-bg)] text-[var(--critical-text)] border border-[var(--critical)]/20`  
**Warning:** `bg-[var(--warning-bg)] text-[var(--warning-text)] border border-[var(--warning)]/20`  
**Info:** `bg-[var(--info-bg)] text-[var(--info-text)] border border-[var(--info)]/20`  
**Success:** `bg-[var(--success-bg)] text-[var(--success-text)] border border-[var(--success)]/20`

### 9.3 Input / Textarea / Select
```css
/* Base styles */
bg-[var(--surface)] border border-[var(--border)] 
placeholder:text-[var(--text-muted)]
focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]
disabled:bg-[var(--surface-3)] disabled:text-[var(--text-muted)]
```

### 9.4 Table
```css
/* Container */
overflow-x-auto border border-[var(--border)] rounded-[var(--radius-md)]

/* Header */
bg-[var(--surface-2)] border-b border-[var(--border)]
text-[var(--text-secondary)] font-medium text-caption uppercase tracking-wider

/* Rows */
border-b border-[var(--border)]
hover:bg-[var(--surface-3)]
transition-colors duration-150

/* Cells */
px-4 py-3
text-[var(--text-primary)]

/* Monospace columns */
font-mono text-mono-sm tabular-nums text-right

/* Severity left border */
border-l-4 (severity color)
```

### 9.5 Slide-over Drawer
```css
/* Overlay */
fixed inset-0 bg-black/50 z-40
animation: fade-in 150ms ease-out

/* Panel */
fixed right-0 top-0 h-full w-80 (desktop) / w-full (mobile)
bg-[var(--surface)] shadow-[var(--shadow-lg)]
z-50
animation: slide-in-right 200ms ease-out

/* Header */
sticky top-0 flex items-center justify-between p-4 border-b border-[var(--border)]
bg-[var(--surface)] z-10

/* Content */
p-4 overflow-y-auto max-h-[calc(100%-60px)]

/* Close button */
ghost variant, top-right
```

### 9.6 Sidebar
```css
/* Expanded (240px) */
w-64 flex flex-col border-r border-[var(--border)]
bg-[var(--surface-2)]

/* Collapsed (64px) */
w-16 flex flex-col border-r border-[var(--border)]
bg-[var(--surface-2)]

/* Nav Item */
flex items-center gap-3 px-3 py-2.5
rounded-[var(--radius-md)]
text-[var(--text-secondary)]
hover:bg-[var(--surface-3)] hover:text-[var(--text-primary)]
transition-colors duration-150

/* Active */
bg-[var(--accent-bg)] text-[var(--accent)] border-l-2 border-[var(--accent)]
```

### 9.7 Toast
```css
/* Container */
fixed top-4 right-4 z-50 flex flex-col gap-2

/* Toast */
flex items-center gap-3 px-4 py-3
rounded-[var(--radius-md)]
bg-[var(--surface)] border border-[var(--border)]
shadow-[var(--shadow-lg)]
min-w-[300px] max-w-[420px]
animation: slide-in-right 200ms ease-out

/* Variants */
.success   { border-l-4 border-[var(--success)] }
.error     { border-l-4 border-[var(--critical)] }
.warning   { border-l-4 border-[var(--warning)] }
.info      { border-l-4 border-[var(--info)] }
```

## 10. Page Specifications

### 10.1 Exception Inbox (`/inbox`)
- **Purpose:** Default landing page after login — triage view showing only flagged items
- **Layout:** Sidebar + Header + Content (max-w-7xl mx-auto p-6)
- **Components:**
  - Severity filter tabs (All / Critical / Warning / Needs Info)
  - Exception table (dense, monospace IDs, severity left-border)
  - Slide-over drawer on row click (detail + resolution actions)
  - Bulk action bar (appears when rows selected)
- **States:** Loading skeleton, empty state (with sample data CTA), error toast

### 10.2 All Orders (`/orders`)
- **Purpose:** Master view of all orders with search, filtering, pagination
- **Components:** Search bar, filter bar (status, date range, severity), order table, slide-over drawer
- **Table columns:** Order # (mono), Customer, Email, Total (mono), Status, Fulfillment, Date, Actions

### 10.3 Order Detail (`/orders/[id]`)
- **Purpose:** Full order inspection in slide-over drawer
- **Sections:** Order header, customer info, line items (table), timeline, exceptions, resolution history

### 10.4 Inventory Ledger (`/inventory`)
- **Purpose:** Stock levels, discrepancies, low-stock alerts
- **Table columns:** SKU (mono), Product, Stock (mono, tabular-nums), Safety Stock, Status, Location, Actions
- **Status badges:** Healthy (green), Low Stock (amber), Negative Stock (red), Out of Stock (gray)

### 10.5 CSV Import (`/import`)
- **Purpose:** Upload, map, validate, import CSV
- **Steps:** 1. Drop zone → 2. Column mapper preview → 3. Validation summary → 4. Import progress
- **Components:** CSVUpload, ColumnMapper (table), ImportPreview, ImportProgress

### 10.6 Rules Engine (`/rules`)
- **Purpose:** Configure exception detection rules
- **Components:** Rule list (table), rule editor form (modal/drawer), toggle enable/disable
- **Rule form:** Name, condition type, threshold, severity, active toggle

### 10.7 Analytics (`/analytics`)
- **Purpose:** Ops metrics overview
- **Components:** Summary cards (exception rate, avg resolution time, value at risk), timeline chart, root cause breakdown table

### 10.8 Playbook (`/playbook`)
- **Purpose:** Integrated operations guide
- **Layout:** Sidebar TOC (collapsible sections), main content area with search
- **Sections:** Exception types, resolution workflows, best practices, SLA reference, FAQ

### 10.9 Settings (`/settings`)
- **Purpose:** Workspace configuration, billing, notifications
- **Sections:** General (name, currency, timezone), Members (invite, roles), Billing (tier, usage), Notifications (email prefs), Danger Zone (delete workspace)

### 10.10 Auth Pages (`/login`, `/register`)
- **Purpose:** Clean authentication entry points
- **Layout:** Centered card (400px max), logo, form, social OAuth buttons, magic link option
- **Validation:** Inline error messages, accessible labels, proper autocomplete

## 11. Interaction & Motion

### Transitions
```css
/* Default transition for interactive elements */
transition: color 150ms ease, background-color 150ms ease, border-color 150ms ease, opacity 150ms ease;

/* Drawer/slide animations */
@keyframes slide-in-right {
  from { transform: translateX(100%); opacity: 0; }
  to   { transform: translateX(0); opacity: 1; }
}
@keyframes fade-in {
  from { opacity: 0; }
  to   { opacity: 1; }
}

/* Toast */
@keyframes slide-in-right {
  from { transform: translateX(100%); opacity: 0; }
  to   { transform: translateX(0); opacity: 1; }
}
```

### Respect `prefers-reduced-motion`
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### Do Not Animate
- ❌ Page transitions (Next.js handles navigation)
- ❌ Scroll animations
- ❌ Decorative hover effects
- ❌ Loading spinners (use skeleton instead)

### Do Animate
- ✅ Button hover/active
- ✅ Drawer/slide-over open/close
- ✅ Toast appear/dismiss
- ✅ Dropdown open/close
- ✅ Focus ring appearance
- ✅ Table row hover

## 12. Accessibility (WCAG 2.2 AA)

### Semantic HTML
- `<nav>` for sidebar navigation
- `<main>` for page content
- `<aside>` for slide-over drawer
- `<header>` for page/top bar headers
- `<section>` with `aria-labelledby` for content blocks
- `<table>` with `<thead>`, `<tbody>`, `<th scope="col">`

### Keyboard Navigation
- **Tab order:** Logical left-to-right, top-to-bottom
- **Focus visible:** All interactive elements have `focus-visible` ring
- **Escape:** Closes drawers, modals, dropdowns
- **Arrow keys:** Navigate tabs, dropdown options, table rows (if roving tabindex)

### ARIA
- `aria-label` on icon-only buttons
- `aria-expanded` on dropdown triggers
- `aria-controls` linking trigger to panel
- `role="dialog"` + `aria-modal="true"` on modals
- `role="alert"` on toasts (or `aria-live="polite"`)
- `aria-sort` on sortable table headers

### Contrast
- **Text:** ≥ 4.5:1 against background
- **Large text (≥18px):** ≥ 3:1
- **UI components (borders, icons):** ≥ 3:1
- **Severity badges:** Tested in both light/dark modes

### Screen Reader
- Skip to main content link (hidden, visible on focus)
- Table captions describing data purpose
- Status changes announced via `aria-live` regions
- Form labels explicitly associated (`htmlFor` / `id`)

## 13. Empty States

### Pattern
```tsx
<div className="flex flex-col items-center justify-center py-12 px-4 text-center">
  <Illustration className="w-24 h-24 text-[var(--text-muted)] mb-4" />
  <h3 className="text-h3 text-[var(--text-primary)] mb-2">No exceptions found</h3>
  <p className="text-body text-[var(--text-secondary)] mb-4 max-w-xs">
    All caught up! No items currently need attention.
  </p>
  <Button variant="primary" onClick={loadSampleData}>
    Load Sample Dataset
  </Button>
</div>
```

### Empty State Types
| Context | Illustration | Message | CTA |
| :--- | :--- | :--- | :--- |
| Inbox (no exceptions) | Inbox icon | "All caught up!" | Load Sample Data |
| Orders (no orders) | Package icon | "No orders yet" | Import CSV |
| Inventory (no items) | Box icon | "No inventory" | Import CSV |
| Search (no results) | Search icon | "No matches" | Clear filters |
| Playbook (search no results) | Book icon | "No articles found" | Clear search |

## 14. Loading States

### Skeleton Patterns
```tsx
/* Table row skeleton */
<tr className="animate-pulse">
  <td><Skeleton className="h-4 w-24" /></td>
  <td><Skeleton className="h-4 w-32" /></td>
  <td><Skeleton className="h-4 w-16 text-right" /></td>
  <td><Skeleton className="h-4 w-20" /></td>
</tr>

/* Card skeleton */
<div className="animate-pulse space-y-3 p-4">
  <Skeleton className="h-6 w-1/4" />
  <Skeleton className="h-4 w-full" />
  <Skeleton className="h-4 w-3/4" />
</div>

/* Drawer skeleton */
<div className="animate-pulse space-y-4 p-4">
  <Skeleton className="h-6 w-1/2" />
  <div className="grid grid-cols-2 gap-4">
    <Skeleton className="h-16" />
    <Skeleton className="h-16" />
  </div>
</div>
```

## 15. Icon System

### Library
**Lucide React** — Consistent 24px stroke-based icons

### Common Icons Used
| Icon | Usage |
| :--- | :--- |
| `LayoutDashboard` | Inbox nav |
| `Package` | Orders nav |
| `Box` | Inventory nav |
| `Upload` | Import nav |
| `Settings` | Rules/Settings nav |
| `BarChart` | Analytics nav |
| `BookOpen` | Playbook nav |
| `AlertCircle` | Critical severity |
| `AlertTriangle` | Warning severity |
| `Info` | Needs Info severity |
| `CheckCircle2` | Success/Resolved |
| `Search` | Search inputs |
| `Filter` | Filter bars |
| `Download` | Export actions |
| `Edit` | Edit actions |
| `Trash2` | Delete actions |
| `ChevronLeft/Right` | Drawer toggle |
| `Menu` | Mobile sidebar toggle |
| `User` | Profile/workspace switcher |
| `LogOut` | Sign out |

## 16. Do Not Use

| Pattern | Reason |
| :--- | :--- |
| Purple/blue gradients | Generic SaaS look |
| Glassmorphism (`backdrop-blur` everywhere) | Distracting, performance cost |
| Floating decorative shapes | No purpose, visual noise |
| Excessive `rounded-2xl`/`rounded-3xl` | Softens the "triage" feel |
| Dashboard stat cards with fake metrics | Misleading, no actionable value |
| Too many icons (icon + label everywhere) | Clutters dense tables |
| Unnecessary animations | Distracts from operational focus |
| Hero sections on dashboard pages | Wastes vertical space |
| Random font combinations | Inconsistent, unprofessional |
| Inconsistent spacing (random `p-3`, `p-5`, `p-7`) | Breaks rhythm, looks amateur |

---

This design system is the single source of truth for all UI implementation. Every component must follow these specifications.