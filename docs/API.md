# API & Server Action Documentation — CommerceOps

## 1. Overview

All API routes and Server Actions are typed with TypeScript and scoped to the authenticated workspace. Responses follow a consistent format.

## 2. Authentication Headers

All API routes require:
- `Authorization: Bearer <better-auth-session-token>` header
- Or: Cookie-based session (Better Auth sets httpOnly cookie automatically)

Better Auth middleware automatically validates the session and injects `currentWorkspaceId` into the request context.

## 3. Standard Response Format

### Success Response
```typescript
{ success: true; data: T; error?: never }
```

### Error Response
```typescript
{ success: false; data?: never; error: string; code?: string; details?: any }
```

### Example Server Action Return Type
```typescript
type ServerActionResponse<T> = {
  success: boolean;
  data?: T;
  error: string;
};
```

## 4. Route Group Structure

```
GET  /(dashboard)/inbox          -> Exception Inbox (triage view)
GET  /(dashboard)/orders         -> All Orders master view
GET  /(dashboard)/orders/[id]    -> Order detail (slide-over drawer)
GET  /(dashboard)/inventory      -> Inventory & Sync Ledger
GET  /(dashboard)/import         -> CSV Import page
POST /(dashboard)/import         -> Start CSV import (Server Action)
GET  /(dashboard)/rules          -> Exception Rules Engine
POST /(dashboard)/rules          -> Create/edit rule (Server Action)
GET  /(dashboard)/analytics      -> Ops Analytics
GET  /(dashboard)/playbook       -> Operations Playbook
GET  /(dashboard)/settings       -> Workspace settings
GET  /(auth)/login               -> Login page
GET  /(auth)/register            -> Register page
```

## 5. API Endpoints Reference

### Auth Endpoints (Better Auth managed)
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/auth/session` | Get current user session |
| `POST` | `/api/auth/signin` | Email/password sign in |
| `POST` | `/api/auth/signup` | Create new account |
| `POST` | `/api/auth/signout` | Sign out |
| `GET` | `/api/auth/magic-link` | Send magic link email |

### Workspace Endpoints
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/workspaces` | List workspaces user belongs to |
| `POST` | `/api/workspaces` | Create new workspace |
| `POST` | `/api/workspaces/[id]/switch` | Switch to different workspace |
| `GET` | `/api/workspaces/[id]` | Get workspace details |

### Order Endpoints
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/orders` | List orders for workspace (with pagination, filtering) |
| `GET` | `/api/orders/[id]` | Get single order detail |
| `POST` | `/api/orders/[id]/resolve-exception` | Resolve an exception linked to order |
| `GET` | `/api/orders/[id]/exceptions` | Get all exceptions for an order |

### Inventory Endpoints
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/inventory` | List inventory items for workspace |
| `GET` | `/api/inventory/[sku]` | Get single inventory item |
| `POST` | `/api/inventory/[sku]/update-stock` | Update stock quantity |

### Exception Endpoints
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/exceptions` | List exceptions for workspace (filtered by severity) |
| `GET` | `/api/exceptions/[id]` | Get single exception detail |
| `POST` | `/api/exceptions/[id]/resolve` | Resolve an exception |
| `POST` | `/api/exceptions/[id]/ignore` | Mark exception as ignored |

### Rules Engine Endpoints
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/rules` | List exception rules for workspace |
| `POST` | `/api/rules` | Create new exception rule |
| `PUT` | `/api/rules/[id]` | Update existing rule |
| `DELETE` | `/api/rules/[id]` | Deactivate/delete rule |

### CSV Import Endpoints
| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/api/import/csv` | Upload & start CSV import (multipart/form-data) |
| `GET` | `/api/import/status/[id]` | Get import status & results |
| `GET` | `/api/import/history` | List import audit logs |

### Analytics Endpoints
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/analytics/summary` | Exception rate, resolution time, root causes, value at risk |
| `GET` | `/api/analytics/timeline` | Exception timeline by date |
| `GET` | `/api/analytics/root-causes` | Root cause breakdown |

## 6. Server Action Contract

All Server Actions follow this pattern:

```typescript
// Example: src/server/actions/triage.ts
import { createServerAction } from "better-auth/server";
import { db } from "../server/db";
import { eq, sql } from "drizzle-orm";
import { exceptions, orders, workspaces } from "../server/db/schema";

export const resolveException = createServerAction(
  // Input validation via Zod
  z.object({
    exceptionId: z.string().uuid(),
    resolutionNotes: z.string().optional(),
    resolvedByUserId: z.string().uuid().optional(),
  }),
  async (input, { ctx }) => {
    const { exceptionId, resolutionNotes } = input;
    const { workspaceId, userId } = ctx.session; // Injected by Better Auth middleware
    
    // 1. Verify user has permission in this workspace
    const member = await db
      .select().from(workspaceMembers)
      .where(and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, userId)
      ))
      .limit(1);
    
    if (member.length === 0) {
      return { success: false, error: "You are not a member of this workspace" };
    }
    
    // 2. Update exception status
    await db
      .update(exceptions)
      .set({ 
        status: "resolved",
        resolvedAt: new Date(),
        resolvedBy: userId
      })
      .where(eq(exceptions.id, exceptionId));
    
    // 3. Optionally update related order/inventory status
    // ... (deterministic logic, not AI)
    
    return { 
      success: true, 
      data: { exceptionId, resolvedAt: new Date() } 
    };
  }
);
```

## 7. Pagination & Filtering

### Orders List
```typescript
GET /api/orders?page=1&limit=50&status=pending&severity=critical
```
Query parameters:
- `page`: number (default: 1)
- `limit`: number (default: 50, max: 200)
- `status`: filter by fulfillment status
- `severity`: filter by exception severity (if applying to orders with exceptions)
- `search`: full-text search on orderNumber, customerName, shippingAddress

### Inventory List
```typescript
GET /api/inventory?status=low_stock&minStock=10
```
Query parameters:
- `status`: filter by health status
- `minStock`: minimum stock quantity
- `search`: search by SKU or product name

### Exceptions List
```typescript
GET /api/exceptions?severity=critical&status=open&type=sla_breach
```
Query parameters:
- `severity`: Critical | Warning | Needs Info
- `status`: open | resolved | ignored
- `type`: missing_address | sla_breach | negative_stock | low_stock | duplicate_order | unresolved_return | customer_confirmation
- `startDate`: filter by createdAt (ISO string)
- `endDate`: filter by createdAt (ISO string)

## 8. Error Responses

All API errors follow this format:

```typescript
{ error: "Human-readable error message"; code?: "VALIDATION_ERROR" | "AUTH_ERROR" | "NOT_FOUND" | "PERMISSION_DENIED" | "RATE_LIMITED"; details?: any }
```

Common HTTP status codes:
- `400` — Validation error (bad input, Zod)
- `401` — Unauthorized (missing/invalid session)
- `403` — Forbidden (not a member of workspace)
- `404` — Not found (order/id doesn't exist)
- `429` — Too many requests (rate limited)
- `500` — Internal server error

## 9. Rate Limiting

- **Write operations** (POST, PUT, DELETE): 100 requests per minute per workspace
- **Read operations** (GET): 300 requests per minute per workspace
- Rate limit headers included in response:
  - `X-RateLimit-Limit`: 100
  - `X-RateLimit-Remaining`: 95
  - `X-RateLimit-Reset`: unix timestamp

## 10. API Usage Examples

### List Open Critical Exceptions
```bash
curl -H "Authorization: Bearer <token>" \
  "https://commerceops.vercel.app/api/exceptions?severity=critical&status=open"
```

### Create Exception Rule
```bash
curl -X POST -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"SLA Breach 48h","conditionType":"order_total","thresholdValue":50000,"severity":"critical","isActive":true}' \
  "https://commerceops.vercel.app/api/rules"
```

### Start CSV Import
```bash
curl -X POST -F "file=@orders.csv" -F "columnMapping={...}" \
  -H "Authorization: Bearer <token>" \
  "https://commerceops.vercel.app/api/import/csv"
```