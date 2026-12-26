# Lahm Customer App — Support & Order Help Screen (`CUS-SUPPORT-001`) Implementation Plan

> **Planning-Only Deliverable:** No application source files or Stitch designs were modified during this analysis.
> **Scope:** Customer App (`frontend/apps/customer`) — Support & Order Help Hub (`CUS-SUPPORT-001`) at pushed route `src/app/support/index.tsx` (accessible via `/support` and `/support?orderId=...`).

---

## Plain-English Overview (For Product Owner)

**Support & Order Help** is the customer's central place to start an order/delivery/payment/account help request and track existing support tickets:

1. **Header (`Support & Help`):** Back arrow, subtitle (`"Order issues, returns & tickets"`), and a primary **`+ New issue`** button.
2. **Help With Your Recent Order (Contextual Card):** If the customer came from a specific order (`?orderId=...`) or has at least one recent order, displays that real order's code (`#LHM-*`), category, outlet name, item count/total, and status summary, with **View order**, **Report order issue** (eligible delivered orders), and **General support** buttons. If the customer has no orders yet, this section hides cleanly instead of showing fake sample data.
3. **Start a Request by Topic:** Four hairline-divided quick-entry rows matching Lahm's exact ticket categories:
   - **Order Issue** (`ORDER` — missing, damaged, wrong items; clothing returns)
   - **Delivery Issue** (`DELIVERY` — delayed delivery, handover, or partner concern)
   - **Payment Issue** (`PAYMENT` — COD or UPI collection question, refund status)
   - **Account Issue & Other** (`ACCOUNT` / `OTHER` — profile, saved addresses, or general questions)
4. **Your Support Requests:** Lists the customer's real support tickets from the backend, highlighting **`Resolved`** tickets that still need customer confirmation (`"Confirmation required to close >"` — because Admin cannot force-close a customer's ticket without their confirmation), **`In Progress` / `Open` / `Waiting for you`**, and **`Closed`** tickets, plus empty (`"No support requests yet"`) and error recovery (`"Could not load support requests"` + **Retry**) states.

Important safeguards built into the plan:
- Stitch's bottom `"Preview support list state"` (`Active requests | No requests | Network error`) switcher is strictly excluded from production.
- Report Issue / Return is strictly constrained to eligible **Delivered** orders per SRS (never offered on Cancelled orders), while general support tickets can be opened under any valid category.

---

## Product-Owner Architecture Summary

| Decision Area | Planned Design | Why It Matters |
| :--- | :--- | :--- |
| **Dedicated Stack Route (`/support`)** | Mount at `src/app/support/index.tsx` (optional query param `orderId`) registered in `src/app/_layout.tsx`. | Supports entry from Account (`CUS-ACCOUNT-001`), Order Details (`CUS-ORDER-002`), and Live Tracking (`CUS-TRACK-001` "Get help") with optional order context pre-filled. |
| **Token-Wired Support Service** | Create `support.service.ts` with `setSupportAccessTokenProvider` registered inside `wireCustomerTokenProviders()` (`tokenStorage.service.ts`). | Ensures every `GET/POST /api/v1/customer/support/tickets` call uses the customer's stored JWT cleanly without `401` gaps. |
| **Contextual Order Reuse** | Reuse `orders.service.ts` (`fetchCustomerOrderDetail(orderId)` when `?orderId` is passed, or `fetchCustomerOrdersPage({ limit: 1 })` otherwise) to populate the top recent-order card. | Avoids duplicating order API clients while guaranteeing zero fake `#LHM-4821` data. |
| **Built-In Ticket Creation Sheet** | Include `CreateSupportTicketModal` inside `CUS-SUPPORT-001` wired to `POST /api/v1/customer/support/tickets` (`Idempotency-Key` + strict validation) alongside guarded routing to upcoming `CUS-RETURN-001` / `CUS-ISSUE-001`. | Makes `CUS-SUPPORT-001` fully functional per Screen Inventory (`GET/POST /customer/support/tickets`) even before `CUS-RETURN-001` is implemented. |
| **Cursor Pagination & SRS Status Fidelity** | Use TanStack Query `useInfiniteQuery` (`['customer', 'support', 'tickets']`), surfacing `"Confirmation required to close"` explicitly on `RESOLVED` tickets. | Enforces the mandatory SRS rule that Admin resolution moves tickets to `Resolved` and customer confirmation closes them. |

---

## Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    Entries["Order Details / Tracking / Account"] -->|"router.push /support?orderId=..."| SupportScreen["Support & Order Help\n(/support | CUS-SUPPORT-001)"]
    Tokens["tokenStorage.service.ts\n(wireCustomerTokenProviders)"] -->|"Bearer JWT"| SupportSvc["support.service.ts\nGET/POST /customer/support/tickets"]
    OrdersSvc["orders.service.ts\n(Latest or Selected Order)"] --> SupportScreen
    SupportScreen --> Hook["useSupportHelp\n(Infinite Tickets + Contextual Order + Create)"]
    Hook --> SupportSvc
    SupportScreen -->|"+ New issue / Topic Row"| TicketSheet["CreateSupportTicketSheet\n(POST /customer/support/tickets)"]
    SupportScreen -->|"Report order issue (Delivered Only)"| ReturnGuard["CUS-RETURN-001 / CUS-ISSUE-001 Guard"]
    SupportScreen -->|"Tap Ticket Card"| DetailGuard["CUS-SUPPORT-002 Guard (/support/[ticketId])"]
```

## Screen & Ticket-Flow Diagram

```mermaid
stateDiagram-v2
    [*] --> GuestGate: Unauthenticated Guest -> /auth/phone?context=account
    [*] --> Loading: Authenticated Fetch Tickets + Recent Order
    Loading --> ErrorState: Network/Server Error (Retry)
    Loading --> EmptyTickets: 0 Tickets (Report an issue CTA)
    Loading --> ActiveTickets: >= 1 Ticket Loaded

    ActiveTickets --> CreateTicket: + New issue / Topic Row / General support
    CreateTicket --> ActiveTickets: 201 Created -> Invalidate Tickets List
    ActiveTickets --> ReturnIssueGuard: Report order issue (Delivered Orders Only)
    ActiveTickets --> TicketDetailGuard: Tap #SUP-* Ticket (CUS-SUPPORT-002)
```

---

## 1. Scope & Objectives

Implement **Support & Order Help (`CUS-SUPPORT-001`)** in `frontend/apps/customer`:
- Create pushed screen `/support` (`src/app/support/index.tsx`) and register in `src/app/_layout.tsx`.
- Create `src/features/support/` (`types`, `services`, `hooks`, `components`, `screens`) backed by `GET /api/v1/customer/support/tickets` and `POST /api/v1/customer/support/tickets`.
- Wire Bearer token provider into `tokenStorage.service.ts`.
- Reuse `orders.service.ts` for the contextual recent/selected order card, and guard downstream screens (`CUS-ORDER-002`, `CUS-SUPPORT-002`, `CUS-RETURN-001`, `CUS-ISSUE-001`) cleanly until built.

---

## 2. Repository Findings

1. **No Existing Support Module (`frontend/apps/customer/src/features/`):** `features/support/` does not exist yet.
2. **Existing Orders Service Reusable (`src/features/orders/services/orders.service.ts`):** Already handles customer orders list & detail endpoints and token checks (`hasOrdersAccessToken`).
3. **Token Wiring Requirement (`src/features/auth/services/tokenStorage.service.ts`):** `wireCustomerTokenProviders()` explicitly registers `setHomeAccessTokenProvider`, `setLocationAccessTokenProvider`, `setCartAccessTokenProvider`, and `setOrdersAccessTokenProvider`. Any new `support.service.ts` **must** be registered here.
4. **Account & Order Placeholder Links:**
   - `(tabs)/account.tsx` (`CUS-ACCOUNT-001`) is currently a placeholder.
   - `OrderDetailScreen` (`CUS-ORDER-002`) `"Get help with this order"` and `LiveDeliveryTrackingScreen` (`CUS-TRACK-001`) Delayed `"Get help"` both route to `CUS-SUPPORT-001` once built.
5. **Downstream Support/Return Screens Pending:** `CUS-SUPPORT-002` (Ticket Details & Messages), `CUS-RETURN-001` (Clothing Return), `CUS-ISSUE-001` (Food/Meat Issue), `CUS-RETURN-002` (Return Details) are not yet implemented and require clean, non-crashing guards.

---

## 3. Stitch Project & Screen References

| Field | Value |
| :--- | :--- |
| **Stitch Project Name & ID** | `Lahm` (`6200892111371167617`) |
| **Stitch Screen Name** | `Lahm — Support & Order Help` (`CUS-SUPPORT-001`) |
| **Canvas Size** | `390 × 884` (`MOBILE`, `DESIGN`) |
| **Local Design HTML Inspected** | `design_phase_outputs/ui_designs/customer/lahm_support_order_help.html` (lines 1–413, full) |
| **Uploaded Screenshot Inspected** | `media_1798264472303_67fb0855.png` |
| **Stitch MCP Status** | **Unavailable in current session (`server name StitchMCP not found`).** Layout, tokens, empty/error states, and ticket variants were inspected directly from `lahm_support_order_help.html` and the uploaded screenshot per Stitch MCP §6. |

---

## 4. Relevant Requirements & Conflicts

### Confirmed Business Rules
- **SRS & Database Design (`support_tickets`):**
  - Categories: `order`, `payment`, `delivery`, `account`, `other`.
  - Statuses: `open`, `in_progress`, `waiting_for_user`, `resolved`, `closed`.
  - Only the **originating customer** can confirm a `RESOLVED` ticket as `CLOSED` or reopen a `RESOLVED` ticket (`CUS-SUPPORT-002`); Admin cannot force-close directly.
  - Customers can access ONLY their own tickets (`customer_id` / `created_by_user_id` ownership enforced by backend).
- **SRS Report-Problem / Return Eligibility (`line 1504` & `CUS-IMP-028`):**
  - Problem reporting / returns are strictly limited to **Delivered** orders (never Cancelled/Rejected orders). Clothing returns allow 1 day from delivery completion & max 2 attempts; Food/Meat uses evidence/refund flow with no physical return.
- **Screen Inventory `CUS-SUPPORT-001`:** View tickets and their statuses; create a ticket under supported categories (`GET/POST /customer/support/tickets`).

### Conflicts & Resolutions

| # | Conflict / Gap | Resolution |
| :---: | :--- | :--- |
| **1** | **Mixed `#SUP-*` Tickets and `#RET-*` Return Card in Stitch HTML:** Stitch draws `#RET-1084` (`Clothing return — Ivory Linen Abaya`) inside `"Your support requests"` alongside `#SUP-2041` & `#SUP-1988`. In `API Design §5.2` & `Database Design`, support tickets live under `GET /customer/support/tickets` (`support_tickets`), separate from `return_requests`. | **Flagged for Owner Confirmation:** Query `GET /api/v1/customer/support/tickets` as the authoritative feed for `"Your support requests"` (and seamlessly support rendering linked return/refund items ONLY if the backend projection includes them or an approved combined feed is added — never fabricate local `#RET-*` cards). |
| **2** | **`Report order issue` Availability on Recent Order Card:** Stitch draws `Report order issue` unconditionally on the sample order card. SRS line 1504 restricts problem/return reporting to **Delivered** orders only. | Enable `Report order issue` on the contextual order card ONLY when the order's status is `DELIVERED` / `COMPLETED` (for non-delivered orders, either show `"General support"` prominently with a concise eligibility note, or disable/omit `Report order issue` with clear explanation). |
| **3** | **Inline Ticket Creation (`POST /customer/support/tickets`) vs External Screen:** Stitch HTML links topic buttons to `ReportIssue.html` (designed for order returns/issues). General topics (`Payment Issue`, `Account Issue & Other`) and `+ New issue` also need `POST /customer/support/tickets` support per Screen Inventory `CUS-SUPPORT-001`. | Add a clean **`CreateSupportTicketSheet`** modal directly inside `CUS-SUPPORT-001` for submitting general/order/delivery/payment/account support tickets (`POST /api/v1/customer/support/tickets`), while guarding order-specific return/refund evidence toward `CUS-RETURN-001` / `CUS-ISSUE-001`. |
| **4** | **Prototype State Switcher & Hardcoded Sample Data:** Stitch HTML includes `"Preview support list state"` (`Active requests | No requests | Network error`) chips and hardcoded `#LHM-4821` / `#SUP-2041` / `#RET-1084` / `#SUP-1988`. | **Mandatory Exclusion:** Remove prototype chips completely and never hardcode sample orders or tickets. |

---

## 5. Screen Structure

1. **Sticky Header (`SupportHeader`):**
   - `colors.surface`, bottom border `layout.hairlineWidth` `colors.outlineVariant`, horizontal padding `16px`, vertical padding `10px`.
   - Left: `44×44` circular back button (`colors.surfaceContainerLow`, `arrow-back` `22px`) + Title `"Support & Help"` (`headlineSm`, `onSurface`) + subtitle `"Order issues, returns & tickets"` (`bodySm`, `onSurfaceVariant`).
   - Right: Primary compact CTA **`+ New issue`** (`colors.primary`, `onPrimary`, `add` icon + `labelSm`, `minHeight: 40` / hitSlop >= 44dp).
2. **Scrollable Body (`ScrollView` with `RefreshControl`, `padding: 16`, `gap: 20`, bottom padding `32px` + safe inset):**
   - **Offline / Action Notice Banner (Conditional):** `LahmBanner` when offline (`"You're offline. Showing saved requests."`) or after ticket creation / unbuilt-route feedback.
   - **Section 1 — `"Help with your recent order"` (Conditional Contextual Card):**
     - Rendered ONLY when `targetOrder !== null` (explicit `?orderId` param OR customer's latest order from `fetchCustomerOrdersPage({ limit: 1 })`).
     - `surfaceContainerLow`, `radii.md` (`12`), `padding: 14`, `gap: 12`:
       - Top row: `{orderRef}` (`monoMd`, `tabularNums`, `onSurface`) + `• {categoryLabel}`, `{outletName}` (`titleMd`), `"{itemCount} • {formatInrPrice(grandTotal)} • {statusSummary}"` (`bodySm`, `tabularNums`), and right `"View order"` link.
       - Action row (`borderTopWidth: 1` `outlineVariant`, `paddingTop: 8`, `flexDirection: 'row'`, `gap: 8`):
         - `"Report order issue"` (shown/enabled ONLY when `targetOrder` is `DELIVERED` / eligible; otherwise concise non-delivered note or hidden cleanly per SRS).
         - `"General support"` (opens `CreateSupportTicketSheet` pre-linked to `targetOrder.id` & `order` category).
   - **Section 2 — `"Start a request by topic"`:**
     - Title `"Start a request by topic"` (`titleMd`).
     - Hairline-bordered vertical list (`borderTopWidth`, `borderBottomWidth`, inner dividers `colors.outlineVariant`) of 4 `SupportTopicRow` items (`paddingVertical: 12`, `paddingHorizontal: 4`, `gap: 12`):
       1. `Order Issue` (`receipt-outline`) — `"Missing, damaged, or wrong items; clothing returns"`
       2. `Delivery Issue` (`car-outline`) — `"Delayed delivery, handover, or partner concern"`
       3. `Payment Issue` (`card-outline`) — `"COD or UPI collection question, refund status"`
       4. `Account Issue & Other` (`person-circle-outline`) — `"Profile, saved addresses, or general questions"`
   - **Section 3 — `"Your support requests"`:**
     - Header row: `"Your support requests"` (`titleMd`) + right count badge (`"{totalLoaded} requests"` / `"0 requests"` / `"Unavailable"`, `bodySm`, `onSurfaceVariant`, `tabularNums`).
     - **Populated List (`SupportTicketCard`):**
       - **`RESOLVED`:** `surfaceContainerLow`, `borderWidth: 1` `outlineVariant`, `radii.md`, `padding: 14`, header `{ticketNumber}` (`monoMd`) + **`Resolved`** `LahmStatusPill` (`success`), subject (`titleMd`), meta (`"{categoryLabel} • {contextLabel} • {updatedAt}"`), hairline divider + `"Confirmation required to close >"` (`primaryHover` / `primary` `labelSm` + `chevron-forward`).
       - **`OPEN` / `IN_PROGRESS` / `WAITING_FOR_USER`:** `surfaceContainerLow`, `radii.md`, `padding: 14`, `{ticketNumber}` (`monoMd`) + `LahmStatusPill` (`info` for `In Progress` / `Open`, `warning` for `Waiting for you`), subject, meta.
       - **`CLOSED`:** `surface`, `borderWidth: 1` `outlineVariant`, `radii.md`, `padding: 14`, muted `onSurfaceVariant` `{ticketNumber}`, **`Closed`** `neutral` pill, subject, meta (`"... • Confirmed closed"`).
       - **Cursor Pagination:** `"Load more requests"` button when `hasNextPage` is true.
     - **Empty State:** `surfaceContainerLow` card, `48×48` circular icon badge (`headset-outline`), `"No support requests yet"`, explanation, primary `"Report an issue"` button.
     - **Error State:** `LahmErrorState` (`"Could not load support requests"`, `"Check your internet connection and try again."`, `"Retry"` button).
3. **Interactive Ticket Creation Modal (`CreateSupportTicketSheet`):**
   - `Modal` / `KeyboardAvoidingView` bottom sheet for `POST /api/v1/customer/support/tickets`:
     - Category chips (`Order`, `Delivery`, `Payment`, `Account`, `Other`) mapped strictly to backend `order | payment | delivery | account | other`.
     - Optional attached order context pill (`#LHM-*` when opened with `orderId` or recent order).
     - `Subject` input (trimmed, min 5 / max 180 chars matching `varchar(180)` DB column) + `Description / Initial message` input (trimmed, min 10 chars).
     - Submit (`loading={isCreating}`, `Idempotency-Key` preserved across retries, blocks duplicate submissions, invalidates `supportQueryKeys.list()` on `201`).

---

## 6. Component Architecture & File Plan

| File Path | Action | Responsibility |
| :--- | :--- | :--- |
| `frontend/apps/customer/src/features/support/types/support.types.ts` | Create | Strict TypeScript contracts: `SupportTicketCategory` (`'order' \| 'delivery' \| 'payment' \| 'account' \| 'other'`), `SupportTicketStatus` (`'open' \| 'in_progress' \| 'waiting_for_user' \| 'resolved' \| 'closed'`), `SupportTicketSummary`, `SupportTicketPage`, `CreateSupportTicketPayload`, status pill mapper (`mapTicketStatusDisplay`), relative update formatter, and 4 topic definitions. |
| `frontend/apps/customer/src/features/support/services/support.service.ts` | Create | Token-wired API client (`setSupportAccessTokenProvider`, `hasSupportAccessToken`, `isSupportBackendConfigured`): `fetchSupportTicketsPage({ cursor, limit })` (`GET /api/v1/customer/support/tickets`) and `createSupportTicket(payload, idempotencyKey)` (`POST /api/v1/customer/support/tickets`). |
| `frontend/apps/customer/src/features/auth/services/tokenStorage.service.ts` | Modify | Register `setSupportAccessTokenProvider(provider)` inside `wireCustomerTokenProviders()`. |
| `frontend/apps/customer/src/features/support/hooks/useSupportHelp.ts` | Create | Coordinates `useInfiniteQuery` (`supportQueryKeys.list()`), contextual order fetch (reusing `fetchCustomerOrderDetail(orderId)` or `fetchCustomerOrdersPage({ limit: 1 })` from `orders.service.ts`), `createTicket` mutation, `401` cleanup, offline guard, and safe navigation helpers. |
| `frontend/apps/customer/src/features/support/components/SupportHeader.tsx` | Create | Sticky header with back arrow, title/subtitle, and `+ New issue` button. |
| `frontend/apps/customer/src/features/support/components/RecentOrderHelpCard.tsx` | Create | Contextual order card with `#orderNumber`, category, outlet, summary, `View order`, SRS-gated `Report order issue`, and `General support`. |
| `frontend/apps/customer/src/features/support/components/SupportTopicList.tsx` | Create | Hairline-divided 4-topic selector (`Order`, `Delivery`, `Payment`, `Account & Other`). |
| `frontend/apps/customer/src/features/support/components/SupportTicketCard.tsx` | Create | Renders `RESOLVED` (with confirmation-required footer), active, and `CLOSED` ticket card variants matching Stitch. |
| `frontend/apps/customer/src/features/support/components/CreateSupportTicketSheet.tsx` | Create | Validated ticket creation modal (`POST /customer/support/tickets` with `Idempotency-Key` & character bounds). |
| `frontend/apps/customer/src/features/support/screens/SupportOrderHelpScreen.tsx` | Create | Orchestrates Guest Gate, Loading, Empty, Error, Offline, Populated tickets, Modal, and safe downstream route guards (`CUS-ORDER-002`, `CUS-SUPPORT-002`, `CUS-RETURN-001`, `CUS-ISSUE-001`). |
| `frontend/apps/customer/src/app/support/index.tsx` | Create | Expo Router screen reading optional `orderId` search param and mounting `<SupportOrderHelpScreen />`. |
| `frontend/apps/customer/src/app/_layout.tsx` | Modify | Register `<Stack.Screen name="support/index" />`. |

*(Cross-screen note: Once `CUS-ORDER-002` `OrderActionsSection` and `CUS-TRACK-001` `LiveDeliveryTrackingScreen` exist, wire their `"Get help"` buttons to `router.push({ pathname: '/support', params: { orderId } })`.)*

---

## 7. Design-System Specifications

- Semantic tokens via `useLahmTheme()`: `surface`, `surfaceContainerLow`, `surfaceContainer`, `outlineVariant`, `onSurface`, `onSurfaceVariant`, `primary`, `primaryHover`, `onPrimary`, `info`, `warning`, `error`.
- Typography: `headlineSm` (`Support & Help`), `titleMd` (section headers, card subjects, outlet name), `labelLg` (topic titles), `labelSm` (pills, `+ New issue`, topic actions, `"Confirmation required to close"`), `bodySm` (subtitles, metadata), `monoMd` (`FiraCode_500Medium` + `tabularNums` for `#SUP-*` & `#LHM-*`).
- Full Light & Dark Botanical theme adaptation.

---

## 8. Backend & Data Integration Contracts

| Operation | Endpoint & Method | Contract & Notes |
| :--- | :--- | :--- |
| **List Support Tickets** | `GET /api/v1/customer/support/tickets` | Query: `cursor?: string`, `limit?: number`. Auth: Bearer JWT (`customer_id` / `created_by_user_id` ownership). Response: `{ data: SupportTicketSummary[], meta: { pagination: { nextCursor, hasMore } } }`. |
| **Create Support Ticket** | `POST /api/v1/customer/support/tickets` | Headers: Bearer JWT + `Idempotency-Key`. Body: `{ category, subject, message, orderId? }`. Returns `201` created ticket (`id`, `ticketNumber`, `status`, ...). Invalidates `supportQueryKeys.list()`. |
| **Contextual Order** | `GET /api/v1/customer/orders/{orderId}` or `GET /api/v1/customer/orders?limit=1` | Reuses `orders.service.ts`. Never fakes a placeholder order if customer has 0 orders. |

---

## 9. Interaction & Navigation Specifications

- **Guest User (`!isAuthenticated`):** Renders calm guest sign-in prompt -> `/auth/phone?context=account` with zero unauthenticated API calls.
- **`+ New issue` / Topic Rows / `General support`:** Opens `CreateSupportTicketSheet` with matching topic & optional `orderId` pre-selected.
- **`View order` / Ticket Tap / `Report order issue`:** Uses clean navigation helpers to `/orders/[orderId]` (`CUS-ORDER-002`), `/support/[ticketId]` (`CUS-SUPPORT-002`), or `/returns/[orderId]` / `/issue/[orderId]` (`CUS-RETURN-001` / `CUS-ISSUE-001`), showing a clean inline guard banner whenever the target screen file hasn't been added yet (no broken route crash).

---

## 10. Application States Matrix

- **Guest (Unauthenticated):** Sign-in prompt (`Sign in to access Support`).
- **Tickets Loading:** Calm spinner / skeleton inside `"Your support requests"` while keeping static topic categories usable once signed in.
- **Populated Tickets:** Active, `Resolved` (confirmation footer highlighted), and `Closed` variants + `"Load more requests"` cursor pagination.
- **Empty Tickets (`0`):** `No support requests yet` + `"Report an issue"` CTA.
- **Error Loading Tickets:** `LahmErrorState` (`Could not load support requests` + `Retry`), or non-destructive banner when cached tickets exist.
- **Offline:** Warning `LahmBanner`, cached tickets readable, ticket creation blocked cleanly with clear offline error without losing form input.
- **401 Expired Session:** Clears stale tokens via `clearAuthTokens()` and transitions cleanly to sign-in prompt.

---

## 11. Accessibility & Performance

- `accessibilityRole="header"` on `"Support & Help"` and all 3 section headings (`Help with your recent order`, `Start a request by topic`, `Your support requests`).
- Composite `accessibilityLabel` on each `SupportTicketCard` (`"Ticket #SUP-2041, Resolved, Confirmation required to close, Missing item in Order #LHM-4821..."`).
- All touch targets (`←`, `+ New issue`, topic rows, `Report order issue`, `General support`, ticket cards) `>= 44–48dp`.
- `CreateSupportTicketSheet` preserves user text if submission fails or network drops (`AGENTS.md §12`).

---

## 12. Implementation Sequence

1. **Batch 1 — Support Types, Service & Token Wiring:** `support.types.ts`, `support.service.ts`, and `setSupportAccessTokenProvider` in `tokenStorage.service.ts`.
2. **Batch 2 — Support Hook (`useSupportHelp.ts`):** `useInfiniteQuery` for tickets, contextual order lookup via `orders.service.ts`, idempotent `createTicket` mutation, offline & `401` guards.
3. **Batch 3 — UI Components (`SupportHeader`, `RecentOrderHelpCard`, `SupportTopicList`, `SupportTicketCard`, `CreateSupportTicketSheet`):** Build all Light & Dark components with `@lahm/ui` & `@lahm/tokens`.
4. **Batch 4 — Screen, Route Registration & Verification:** Build `SupportOrderHelpScreen.tsx`, `app/support/index.tsx`, register in `app/_layout.tsx`, run `tsc --noEmit` + ESLint + Light/Dark Stitch visual comparison.

---

## 13. Testing Strategy

1. **Unit & Hook Tests:** Ticket status mapper (`open`, `in_progress`, `waiting_for_user`, `resolved`, `closed`), cursor pagination & deduplication, `POST /customer/support/tickets` validation (`subject` length bounds, `Idempotency-Key` preservation on retry, form preservation on failure), Delivered-only gating for `Report order issue`, and Guest/Offline guards.
2. **Workspace Checks:** `npx tsc --noEmit` and ESLint inside `frontend/apps/customer`.

---

## 14. Acceptance Criteria

1. `/support` (and `/support?orderId=...`) renders Header, optional contextual Recent/Selected Order card, 4 Topic rows, and Support Requests list in Light & Dark Botanical themes matching Stitch.
2. **Zero** prototype `"Preview support list state"` chips and **zero** hardcoded `#LHM-4821` / `#SUP-2041` / `#RET-1084` / `#SUP-1988` fixtures exist in code.
3. `RESOLVED` tickets prominently highlight `"Confirmation required to close >"` per SRS.
4. `Report order issue` respects SRS Delivered-only eligibility (`line 1504`).
5. `CreateSupportTicketSheet` validates input, prevents duplicate submission with `Idempotency-Key`, and updates ticket list on `201`.
6. TypeScript (`tsc --noEmit`) and ESLint pass with zero errors and zero `any`.

---

## 15. Risks & Unresolved Questions

1. **Backend Support Endpoints Not Yet Running:** `backend/src/` is a starter skeleton; `GET /api/v1/customer/support/tickets` and `POST /api/v1/customer/support/tickets` must be implemented on NestJS before live E2E runs.
2. **Return/Refund Items Inside Support List (`#RET-1084`):** Confirm whether `GET /customer/support/tickets` returns only `support_tickets` or a combined view including `return_requests`.

---

## 16. Dependencies Requiring Approval

1. **Combined Tickets vs Returns Feed (`#RET-1084`):** Confirm whether `"Your support requests"` renders `GET /api/v1/customer/support/tickets` exclusively (default per API Design) or whether backend will project `return_requests` into this feed.
2. **Inline `CreateSupportTicketSheet` Modal:** Confirm handling `POST /customer/support/tickets` cleanly inside a modal sheet from `+ New issue`, `General support`, and Topic rows (until `CUS-RETURN-001` / `CUS-ISSUE-001` handle order return/refund evidence separately).
