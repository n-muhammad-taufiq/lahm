# Execution Agent Prompt — Lahm Customer App: Support & Order Help Screen (`CUS-SUPPORT-001`)

You are the **UI Execution Agent** for **Project Lahm**. Implement the **Support & Order Help Screen (`CUS-SUPPORT-001`)** in `frontend/apps/customer` at pushed route `src/app/support/index.tsx` (`/support`), strictly following:
- `docs/implementation/customer/SUPPORT_ORDER_HELP_IMPLEMENTATION_PLAN.md`
- `design_phase_outputs/ui_designs/customer/lahm_support_order_help.html`
- `AGENTS.md`, `@lahm/tokens`, and `@lahm/ui`

---

## Mandatory Design & Engineering Rules

1. **Stitch & MCP Check:**
   - Project: `Lahm` (`6200892111371167617`) | Screen: `Lahm — Support & Order Help` (`CUS-SUPPORT-001`)
   - Check Stitch MCP once if mounted; otherwise inspect `design_phase_outputs/ui_designs/customer/lahm_support_order_help.html` without modifying Stitch.
2. **NO Prototype Switcher & NO Hardcoded Records:**
   - **DO NOT** render Stitch's bottom `"Preview support list state"` (`Active requests | No requests | Network error`) chips.
   - Never hardcode `#LHM-4821`, `#SUP-2041`, `#RET-1084`, `#SUP-1988`, or fake recent orders. If the customer has 0 orders, omit `"Help with your recent order"` cleanly.
3. **SRS Rules Enforced:**
   - **Customer Confirmation Closure:** `RESOLVED` tickets MUST show `"Confirmation required to close"` prominently (`Resolved` status badge) per SRS (`support_tickets` rule: Admin cannot close directly; only originating user confirms close in `CUS-SUPPORT-002`).
   - **Delivered-Only Order Issue / Return:** Per SRS line 1504, `Report order issue` on the contextual order card must only be enabled when the order status is `DELIVERED` / `COMPLETED` (never offered on Cancelled orders; show clean eligibility note or hide cleanly when non-delivered).
4. **Auth Token Wiring & Reuse:**
   - Wire `setSupportAccessTokenProvider` inside `wireCustomerTokenProviders()` in `src/features/auth/services/tokenStorage.service.ts`.
   - Reuse `src/features/orders/services/orders.service.ts` (`fetchCustomerOrdersPage({ limit: 1 })` or `fetchCustomerOrderDetail(orderId)`) for the contextual order card.
5. **Strict TypeScript (`any` forbidden), Light & Dark Botanical themes via `useLahmTheme()`, preserve unrelated git changes.**

---

## Implementation Sequence

### Batch 1 — Types, Token-Wired Support Service & Auth Provider Registration
1. Create `frontend/apps/customer/src/features/support/types/support.types.ts`:
   - `SupportTicketCategory = 'order' | 'delivery' | 'payment' | 'account' | 'other'`
   - `SupportTicketStatus = 'open' | 'in_progress' | 'waiting_for_user' | 'resolved' | 'closed'`
   - `SupportTicketSummary`: `{ id, ticketNumber, category, subject, status, orderId, orderNumber, outletName, updatedAt, summaryLine? }`
   - `SupportTicketPage`: `{ items: SupportTicketSummary[]; nextCursor: string | null; hasMore: boolean }`
   - `CreateSupportTicketPayload`: `{ category: SupportTicketCategory; subject: string; message: string; orderId?: string }`
   - Implement `mapTicketStatusDisplay(status)` (`resolved` -> `"Resolved"`/`success` with `requiresConfirmation: true`; `in_progress` -> `"In Progress"`/`info`; `waiting_for_user` -> `"Waiting for you"`/`warning`; `open` -> `"Open"`/`info`; `closed` -> `"Closed"`/`neutral`).
   - Export `SUPPORT_TOPICS` constant for the 4 Stitch topic rows (`Order Issue`, `Delivery Issue`, `Payment Issue`, `Account Issue & Other`).

2. Create `frontend/apps/customer/src/features/support/services/support.service.ts`:
   - Configure `supportApiClient = createLahmApiClient(...)` + `setSupportAccessTokenProvider`, `hasSupportAccessToken`, `isSupportBackendConfigured`.
   - `fetchSupportTicketsPage(params: { cursor?: string | null; limit?: number }): Promise<SupportTicketPage>` -> `GET /api/v1/customer/support/tickets` parsing `envelope.data` and `envelope.meta?.pagination` defensively.
   - `createSupportTicket(payload: CreateSupportTicketPayload, idempotencyKey: string): Promise<SupportTicketSummary>` -> `POST /api/v1/customer/support/tickets` with `Idempotency-Key` header.

3. Update `frontend/apps/customer/src/features/auth/services/tokenStorage.service.ts`:
   - Import `setSupportAccessTokenProvider` and call `setSupportAccessTokenProvider(provider)` inside `wireCustomerTokenProviders()`.

### Batch 2 — Hook (`useSupportHelp.ts`)
Create `frontend/apps/customer/src/features/support/hooks/useSupportHelp.ts`:
- Export `supportQueryKeys = { all: ['customer', 'support'] as const, tickets: () => [...supportQueryKeys.all, 'tickets'] as const }`.
- Read `isAuthenticated`, `isOffline` from `useCustomerHomeStore`.
- Query `useInfiniteQuery` for `fetchSupportTicketsPage` enabled ONLY when `isSupportBackendConfigured() && isAuthenticated && hasSupportAccessToken() && !isOffline`.
- Fetch contextual order ONLY when authenticated & online: if `routeOrderId` is passed, query `fetchCustomerOrderDetail(routeOrderId)`; otherwise query `fetchCustomerOrdersPage({ limit: 1 })` to get the latest order cleanly.
- Handle `401` by invoking `clearAuthTokens()`.
- Implement `submitNewTicket(payload)` using stable `Idempotency-Key` across retries (cleared on `201`), preserving user input on failure and invalidating `supportQueryKeys.tickets()` on success.

### Batch 3 — Support UI Components
Create under `frontend/apps/customer/src/features/support/components/`:
1. `SupportHeader.tsx`: Sticky header (`←` 44×44 circular button, `"Support & Help"` `headlineSm`, `"Order issues, returns & tickets"` `bodySm`, and right `+ New issue` `LahmButton` / compact primary pill button).
2. `RecentOrderHelpCard.tsx`: `surfaceContainerLow` card (`radii.md`, `padding: 14`) rendering `#orderNumber` (`monoMd` `tabularNums`) + category, `outletName` (`titleMd`), item/total/status line (`tabularNums`), `"View order"` link, and 2-column action row (`Report order issue` gated strictly to `DELIVERED`/`COMPLETED` orders, and `General support`).
3. `SupportTopicList.tsx`: Hairline-bordered vertical list of the 4 `SUPPORT_TOPICS` rows (`Order Issue`, `Delivery Issue`, `Payment Issue`, `Account Issue & Other`) with `chevron-forward` and `>= 48dp` targets.
4. `SupportTicketCard.tsx`: Renders the 3 visual variants (`RESOLVED` with outline border + `"Confirmation required to close >"` footer; active `OPEN`/`IN_PROGRESS`/`WAITING_FOR_USER`; `CLOSED` muted card) using `LahmStatusPill` & `monoMd` ticket codes.
5. `CreateSupportTicketSheet.tsx`: Accessible modal bottom sheet with category selector chips, optional attached order pill, `Subject` (5–180 chars) & `Message` (>= 10 chars) validation, inline error `LahmBanner`, offline guard, and `Idempotency-Key` retry protection without discarding user text on errors.

### Batch 4 — Screen, Route Registration & Verification
1. Create `frontend/apps/customer/src/features/support/screens/SupportOrderHelpScreen.tsx` and `frontend/apps/customer/src/app/support/index.tsx` (reading optional `orderId` search param).
   - Handle Guest sign-in gate (`!isAuthenticated` -> `/auth/phone?context=account`), Loading, Empty (`"No support requests yet"` + `"Report an issue"`), Error (`"Could not load support requests"` + `"Retry"`), Offline warning `LahmBanner`, `"Load more requests"` cursor pagination, pull-to-refresh, and non-crashing guards for `CUS-SUPPORT-002`, `CUS-RETURN-001` / `CUS-ISSUE-001`, and `CUS-ORDER-002` if those route files aren't mounted yet.
2. Update `frontend/apps/customer/src/app/_layout.tsx` to register `<Stack.Screen name="support/index" />`.
3. Run `npx tsc --noEmit` and ESLint in `frontend/apps/customer`, verify Light & Dark Botanical styling against `lahm_support_order_help.html`, and report changed files, validation results, and open dependencies honestly.
