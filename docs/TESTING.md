# Testing Strategy — CommerceOps

## 1. Testing Philosophy

- **Test behavior, not implementation** — Focus on user-facing outcomes
- **Pyramid distribution** — 70% unit, 20% integration, 10% E2E
- **Deterministic tests** — No flaky tests; mock external dependencies
- **Run on every PR** — CI pipeline blocks merge on test failure

## 2. Test Categories

### Unit Tests (70%)
| Scope | Tool | Target |
| :--- | :--- | :--- |
| Utility functions | Vitest | `src/lib/utils.ts`, `src/lib/exceptions.ts`, `src/lib/csv-parser.ts` |
| Exception detection rules | Vitest | `src/lib/exceptions.ts` — all rule functions |
| Sample data generator | Vitest | `src/lib/sample-data.ts` — validates 50 orders generated |
| Zod schemas | Vitest | All validation schemas in `src/server/actions/` |
| Design system components | Vitest + React Testing Library | `src/components/ui/*` — render, props, accessibility |

### Integration Tests (20%)
| Scope | Tool | Target |
| :--- | :--- | :--- |
| Server Actions | Vitest + MSW | `src/server/actions/triage.ts`, `import.ts`, `workspace.ts` |
| Database queries | Vitest + Drizzle + Neon test db | `src/server/db/schema.ts` — CRUD operations |
| Auth flows | Vitest + Better Auth test helpers | Login, register, workspace switching |
| API routes | Vitest + Next.js test utils | `/api/orders`, `/api/exceptions`, `/api/rules` |

### End-to-End Tests (10%)
| Scope | Tool | Target |
| :--- | :--- | :--- |
| Critical user flows | Playwright | Login → Inbox → Resolve exception → Verify metrics |
| CSV import flow | Playwright | Upload → Map columns → Preview → Import → Verify audit log |
| Workspace switching | Playwright | Multi-workspace user switches stores |
| Responsive layouts | Playwright | Mobile/tablet/desktop viewport tests |

### Accessibility Tests
| Scope | Tool | Target |
| :--- | :--- | :--- |
| Automated a11y | axe-core + Playwright | All pages in CI |
| Manual review | Screen reader (NVDA/VoiceOver) | Key flows before major releases |

## 3. Test File Organization

```
front_end/
├── src/
│   ├── lib/
│   │   ├── __tests__/
│   │   │   ├── utils.test.ts
│   │   │   ├── exceptions.test.ts
│   │   │   ├── csv-parser.test.ts
│   │   │   └── sample-data.test.ts
│   ├── components/
│   │   ├── ui/
│   │   │   ├── __tests__/
│   │   │   │   ├── button.test.tsx
│   │   │   │   ├── badge.test.tsx
│   │   │   │   ├── input.test.tsx
│   │   │   │   └── table.test.tsx
│   │   ├── triage/
│   │   │   ├── __tests__/
│   │   │   │   ├── exception-table.test.tsx
│   │   │   │   └── slide-over-drawer.test.tsx
│   │   └── import/
│   │       ├── __tests__/
│   │           └── column-mapper.test.tsx
│   ├── server/
│   │   ├── actions/
│   │   │   ├── __tests__/
│   │   │   │   ├── triage.test.ts
│   │   │   │   ├── import.test.ts
│   │   │   │   └── workspace.test.ts
│   │   └── db/
│   │       ├── __tests__/
│   │       │   └── schema.test.ts
│   └── app/
│       ├── (dashboard)/
│       │   ├── inbox/
│       │   │   └── __tests__/
│       │   │       └── page.test.tsx
│       │   └── import/
│       │       └── __tests__/
│       │           └── page.test.tsx
├── e2e/
│   ├── login.spec.ts
│   ├── inbox-triage.spec.ts
│   ├── csv-import.spec.ts
│   ├── workspace-switch.spec.ts
│   └── a11y.spec.ts
└── vitest.config.ts
```

## 4. Testing Tools & Setup

### Dependencies
```json
{
  "devDependencies": {
    "vitest": "^2.0.0",
    "@testing-library/react": "^16.0.0",
    "@testing-library/jest-dom": "^6.4.0",
    "msw": "^2.3.0",
    "playwright": "^1.45.0",
    "@axe-core/playwright": "^4.9.0",
    "happy-dom": "^15.0.0"
  }
}
```

### Vitest Config (`vitest.config.ts`)
```typescript
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "happy-dom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/__tests__/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: ["src/**/__tests__/**", "e2e/**", "vitest.setup.ts"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

### Vitest Setup (`vitest.setup.ts`)
```typescript
import "@testing-library/jest-dom";
import { vi } from "vitest";

// Mock Next.js router
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => "/inbox",
  useSearchParams: () => new URLSearchParams(),
}));

// Mock Better Auth
vi.mock("@/server/auth", () => ({
  auth: {
    api: {
      getSession: vi.fn(),
      signIn: vi.fn(),
      signUp: vi.fn(),
    },
  },
}));

// Mock environment
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.BETTER_AUTH_SECRET = "test-secret-32-chars-minimum-length";
process.env.BETTER_AUTH_URL = "http://localhost:3000";
```

## 5. Key Test Scenarios

### Exception Detection Rules (Unit)
```typescript
// src/lib/__tests__/exceptions.test.ts
import { detectExceptions } from "../exceptions";
import { generateSampleOrders } from "../sample-data";

describe("Exception Detection Engine", () => {
  it("flags orders with missing address as Critical", () => {
    const orders = [{ ...generateSampleOrders()[0], shippingAddress: "" }];
    const exceptions = detectExceptions(orders, []);
    expect(exceptions.some(e => e.type === "missing_address" && e.severity === "critical")).toBe(true);
  });

  it("flags orders unfulfilled past 48h SLA as Critical", () => {
    const orders = [{ ...generateSampleOrders()[0], orderDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), fulfillmentStatus: "pending" }];
    const exceptions = detectExceptions(orders, []);
    expect(exceptions.some(e => e.type === "sla_breach" && e.severity === "critical")).toBe(true);
  });

  it("flags negative stock as Critical", () => {
    const inventory = [{ sku: "TEST-001", stockQuantity: -5, safetyStock: 5 }];
    const exceptions = detectExceptions([], inventory);
    expect(exceptions.some(e => e.type === "negative_stock" && e.severity === "critical")).toBe(true);
  });

  it("flags low stock as Warning", () => {
    const inventory = [{ sku: "TEST-001", stockQuantity: 3, safetyStock: 5 }];
    const exceptions = detectExceptions([], inventory);
    expect(exceptions.some(e => e.type === "low_stock" && e.severity === "warning")).toBe(true);
  });

  it("detects duplicate orders by customer+amount+date", () => {
    const orders = [
      { orderNumber: "1001", customerEmail: "test@test.com", totalAmount: 5000, orderDate: new Date("2024-01-15") },
      { orderNumber: "1002", customerEmail: "test@test.com", totalAmount: 5000, orderDate: new Date("2024-01-15") },
    ];
    const exceptions = detectExceptions(orders, []);
    expect(exceptions.some(e => e.type === "duplicate_order" && e.severity === "warning")).toBe(true);
  });
});
```

### Server Action Integration Test
```typescript
// src/server/actions/__tests__/triage.test.ts
import { resolveException } from "../triage";
import { createMockSession } from "@/test-utils/mock-session";

describe("resolveException Server Action", () => {
  it("resolves exception and updates status", async () => {
    const mockSession = createMockSession({ workspaceId: "ws-1", userId: "user-1" });
    
    const result = await resolveException(
      { exceptionId: "exc-1", resolutionNotes: "Address corrected" },
      { session: mockSession }
    );
    
    expect(result.success).toBe(true);
    expect(result.data.exceptionId).toBe("exc-1");
  });

  it("rejects if user not member of workspace", async () => {
    const mockSession = createMockSession({ workspaceId: "ws-999", userId: "user-1" });
    
    const result = await resolveException(
      { exceptionId: "exc-1" },
      { session: mockSession }
    );
    
    expect(result.success).toBe(false);
    expect(result.error).toContain("not a member");
  });
});
```

### E2E: Inbox Triage Flow
```typescript
// e2e/inbox-triage.spec.ts
import { test, expect } from "@playwright/test";

test.describe("Exception Inbox Triage", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.fill('[name="email"]', "test@commerceops.dev");
    await page.fill('[name="password"]', "testpassword123");
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL("/inbox");
  });

  test("shows severity tabs and exception table", async ({ page }) => {
    await expect(page.locator("text=Critical")).toBeVisible();
    await expect(page.locator("text=Warning")).toBeVisible();
    await expect(page.locator("text=Needs Info")).toBeVisible();
    await expect(page.locator("table")).toBeVisible();
  });

  test("opens slide-over drawer on row click", async ({ page }) => {
    await page.locator("tbody tr").first().click();
    await expect(page.locator('[role="dialog"], aside')).toBeVisible();
    await expect(page.locator("text=Order Details")).toBeVisible();
  });

  test("resolves exception via drawer action", async ({ page }) => {
    await page.locator("tbody tr").first().click();
    await page.click('button:has-text("Resolve")');
    await expect(page.locator("text=Exception resolved")).toBeVisible();
  });
});
```

## 6. CI Pipeline

```yaml
# .github/workflows/test.yml
name: Test

on: [push, pull_request]

jobs:
  unit-integration:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20", cache: "npm" }
      - run: cd front_end && npm ci
      - run: cd front_end && npm run test:unit
      - run: cd front_end && npm run test:integration

  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20", cache: "npm" }
      - run: cd front_end && npm ci
      - run: cd front_end && npx playwright install --with-deps chromium
      - run: cd front_end && npm run build
      - run: cd front_end && npm run test:e2e

  a11y:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20", cache: "npm" }
      - run: cd front_end && npm ci
      - run: cd front_end && npm run build
      - run: cd front_end && npm run test:a11y
```

## 7. Test Commands

```json
{
  "scripts": {
    "test": "vitest run",
    "test:unit": "vitest run src/lib/__tests__ src/components/**/__tests__",
    "test:integration": "vitest run src/server/**/__tests__",
    "test:e2e": "playwright test",
    "test:a11y": "playwright test e2e/a11y.spec.ts",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage"
  }
}
```

## 8. Coverage Targets

| Category | Target |
| :--- | :--- |
| Utility functions | 95% |
| Exception detection rules | 100% |
| Server Actions | 85% |
| UI Components | 80% |
| Overall | 80% |

## 9. Test Data Management

- **Sample data**: `src/lib/sample-data.ts` generates deterministic 50 orders with planted exceptions
- **Test database**: Neon branch created per PR for integration tests
- **Mock data factories**: `src/test-utils/factories.ts` for creating orders, exceptions, workspaces
- **No production data** in tests — ever

## 10. Debugging Failed Tests

1. Run `npm run test:watch` for interactive Vitest UI
2. Check Playwright HTML report: `npx playwright show-report`
3. For flaky E2E: Add `test.setTimeout(30000)` and retries: `test.describe.configure({ retries: 2 })`
4. For auth issues: Verify mock session matches Better Auth structure