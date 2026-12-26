# Lahm Customer App — My Orders Screen (`CUS-ORDERS-001`) Implementation Plan

> **Planning-Only Deliverable:** No application source files or Stitch designs were modified during this analysis.
> **Scope:** Customer App (`frontend/apps/customer`) — My Orders / Order History Screen (`CUS-ORDERS-001`) mounted at `(tabs)/orders.tsx`.

---

## Plain-English Overview (For Product Owner)

The **My Orders** screen (`Orders` tab) is where customers check active deliveries in progress and look back at their past Food, Meat, and Clothing orders:

1. **Ongoing orders (Top section):** Displays live/active orders as raised cards showing the outlet name, category (`Food`, `Meat`, `Clothing`), date/time, a color-coded status badge (such as `Awaiting response` or `Out for delivery`), the monospace order number (e.g., `#LHM-4821`), item count, payment method (`COD` / `UPI`), and total amount.
2. **Past orders (Bottom section):** Displays completed or cancelled orders (`Delivered`, `Cancelled`, `Cancelled by Merchant`, etc.) in a compact divider-separated list, with a **Load more orders** button when more pages exist on the backend.
3. **Real-world states handled cleanly:**
   - **Pull-to-refresh** updates live order statuses directly from the server.
   - **Guest browsing protection:** Customers who haven't signed in yet see a calm sign-in prompt rather than an unauthorized API error.
   - **Offline mode:** Shows any previously loaded cached orders with an offline banner rather than hiding history, and disables loading more until reconnected.
   - **Empty / Error states:** Empty accounts see `"No orders yet"` with **Continue Shopping**; failed API calls show `"Unable to load orders"` with **Retry**.

---

## Product-Owner Architecture Summary

| Decision Area | Planned Design | Why It Matters |
| :--- | :--- | :--- |
| **Tab Integration** | Replace the placeholder in `src/app/(tabs)/orders.tsx` with `<MyOrdersScreen />`. Do **not** render a duplicate custom bottom tab bar inside the screen because `(tabs)/_layout.tsx` already provides the native 3-tab bar (`Home`, `Orders`, `Account`). | Prevents double bottom tab bars while preserving the exact Stitch tab-shell experience. |
| **Auth Token Provider Wiring** | Create `orders.service.ts` and register `setOrdersAccessTokenProvider` inside `wireCustomerTokenProviders()` in `tokenStorage.service.ts`. | Guarantees every `GET /api/v1/customer/orders` call carries the authenticated Bearer token from `expo-secure-store`. |
| **Cursor Pagination** | Use TanStack Query `useInfiniteQuery` consuming `ApiSuccessEnvelope.meta.pagination` (`nextCursor`, `hasMore`) from `@lahm/api`. | Replaces Stitch HTML's 350ms `setTimeout` prototype stub with real, race-safe server cursor pagination for **Load more orders**. |
| **Guest vs Authenticated Gate** | Check `isAuthenticated` & `hasOrdersAccessToken()` before querying; unauthenticated guests see a clean sign-in card targeting `/auth/phone?context=account`. | Preserves Lahm's guest-browsing rule while never making unauthenticated `401` calls. |
| **Shared UI Reuse** | Reuse `@lahm/ui` `LahmStatusPill`, `LahmErrorState`, `LahmEmptyState`, `LahmBanner`, `LahmButton`, `LahmText` (`monoMd`, `tabularNums`), and `@lahm/tokens`. | Zero hardcoded hex colors, consistent Light/Dark Botanical styling, and exact status pill parity. |

---

## Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    Auth["tokenStorage.service.ts\n(wireCustomerTokenProviders)"] -->|"Bearer JWT Provider"| Service["orders.service.ts\nGET /api/v1/customer/orders?cursor&limit"]
    Tabs["(tabs)/_layout.tsx\nHome | Orders | Account"] --> Screen["MyOrdersScreen\n(CUS-ORDERS-001)"]
    Screen -->|"Guest (Unauthenticated)"| AuthGate["Guest Sign-In Prompt\n-> /auth/phone?context=account"]
    Screen -->|"Authenticated"| Hook["useMyOrders\n(TanStack useInfiniteQuery)"]
    Hook --> Service
    Service -->|"Orders + nextCursor + hasMore"| Split["Deterministic Classifier\nOngoing vs Past Orders"]
    Split --> OngoingCards["OngoingOrderCard (Elevated Card)"]
    Split --> PastRows["PastOrderRow (Divided List)\n+ Load More Pagination"]
    OngoingCards -->|"Tap Order"| DetailGuard["CUS-ORDER-002 Navigation\n(Safe Guard Until Built)"]
    PastRows -->|"Tap Order"| DetailGuard
```

## Screen & User-Flow Diagram

```mermaid
stateDiagram-v2
    [*] --> GuestGate: Guest (Not Signed In)
    GuestGate --> AuthPhone: Sign in to view orders (/auth/phone?context=account)

    [*] --> Loading: Authenticated Initial Fetch
    Loading --> Error: API Failure & No Cache
    Error --> Loading: Tap Retry
    Loading --> Empty: 0 Ongoing & 0 Past Orders
    Empty --> HomeTab: Continue Shopping (/)
    Loading --> Populated: >= 1 Order Loaded

    Populated --> Refreshing: Pull to Refresh
    Refreshing --> Populated: Updated Statuses
    Populated --> LoadingMore: Tap Load more orders (hasMore)
    LoadingMore --> Populated: Append Next Cursor Page
    Populated --> OrderDetailsGuard: Tap Any Order Card/Row
```

---

## 1. Scope & Objectives

Implement the **My Orders Screen (`CUS-ORDERS-001`)** inside `frontend/apps/customer`:
- Replace `src/app/(tabs)/orders.tsx` placeholder with production-ready `MyOrdersScreen`.
- Authenticate and paginate customer orders cleanly via `GET /api/v1/customer/orders`.
- Render Ongoing Orders (surface-elevated cards) and Past Orders (hairline-divided rows) faithfully in Light and Dark themes.
- Support loading, error, empty, guest-unauthenticated, offline, pull-to-refresh, and cursor pagination states with strict TypeScript and zero mock data.

---

## 2. Repository Findings

1. **Existing Placeholder Route (`frontend/apps/customer/src/app/(tabs)/orders.tsx`):**
   - Currently renders `OrdersTabPlaceholderRoute` with a `"Orders screen not implemented yet"` `LahmEmptyState`.
2. **Existing Tab Layout (`frontend/apps/customer/src/app/(tabs)/_layout.tsx`):**
   - Renders the 3-tab bottom bar (`Home`, `Orders` with `receipt` / `receipt-outline`, `Account`) styled with `@lahm/tokens` (`surface`, `primary`, `onSurfaceVariant`, `outlineVariant`, `labelSm`) and `useSafeAreaInsets()`.
3. **Existing API Envelope (`frontend/packages/api/src/httpClient.ts`):**
   - `ApiSuccessEnvelope<T>` already parses `meta.pagination: { nextCursor: string | null; hasMore: boolean }`, matching API Design §2.4 cursor pagination.
4. **Existing UI Primitives (`frontend/packages/ui/src/`):**
   - `LahmStatusPill` (`success`, `warning`, `error`, `info`, `neutral`) maps directly to Stitch's `Delivered`, `Awaiting response`, `Out for delivery`, and `Cancelled` status pills.
   - `LahmErrorState`, `LahmEmptyState`, `LahmBanner`, `LahmButton`, `LahmText` (`headlineSm`, `titleMd`, `bodyMd`, `bodySm`, `labelSm`, `monoMd`, `tabularNums`), and `useLahmTheme()` are ready to reuse.
   - `formatInrPrice` exists in `src/features/home/types/home.types.ts`.
5. **Token Provider Pattern (`src/features/auth/services/tokenStorage.service.ts`):**
   - `wireCustomerTokenProviders()` centrally wires `cachedAccessToken` into domain services (`homeDiscovery`, `location`, `cartCheckout`). A new `orders.service.ts` **must** also register `setOrdersAccessTokenProvider` here.
6. **Related Screens Pending:**
   - `CUS-ORDER-002` (`Order Details & Timeline`, `/orders/[orderId]`) is not yet implemented, so row tap navigation needs a safe non-crashing guard until `CUS-ORDER-002` exists.
   - Note: `CUS-ORDER-001` (`ORDER_PLACEMENT_RESULT_*`) planned `features/orders/` for order-domain types/components/services — if already implemented before this screen, reuse/extend `features/orders/` cleanly without duplicating `fetchRecentCustomerOrders`.

---

## 3. Stitch Project & Screen References

| Field | Value |
| :--- | :--- |
| **Stitch Project Name & ID** | `Lahm` (`6200892111371167617`) |
| **Stitch Screen** | `Lahm — My Orders` (`CUS-ORDERS-001`) |
| **Canvas Size** | `390 × 884` (`MOBILE`, `DESIGN`) |
| **Local Design HTML Inspected** | `design_phase_outputs/ui_designs/customer/lahm_my_orders.html` (lines 1–380, full) |
| **Uploaded Screenshot Inspected** | `media_1797991696765_caef8f37.png` |
| **Stitch MCP Status** | **Unavailable in current session (`server name StitchMCP not found`).** Per Stitch MCP §6, no fabricated MCP tool calls were made. Exact visual layout, tokens, copy, and states were verified from the complete exported Stitch HTML (`lahm_my_orders.html`) and uploaded screenshot. Execution & UI Review Agents should verify against Stitch MCP `Lahm` (`6200892111371167617`) when mounted, or inspect `lahm_my_orders.html`. |

---

## 4. Relevant Product Requirements & Discrepancies

### Confirmed Requirements
- **SRS `CUS-F08` Discussion Entry 026:** Customers must be able to access Order Details later from **My Orders / Order History**, in addition to Order Confirmation.
- **SRS Post-Cancel Visibility (line 1490):** If a merchant cancels an accepted order, the order must remain visible in Order History with status **`Cancelled by Merchant`**.
- **SRS Access Control:** Customers can view **only their own** orders (enforced by backend JWT ownership); guests are not registered until OTP verification.
- **Master Plan `CUS-IMP-025` & API Design §2.4:** Use cursor pagination (`nextCursor`, `hasMore`) via `GET /api/v1/customer/orders`. No reorder button or invoice download/share action is permitted in the initial release (SRS Discussion Entries 029 & 030).

### Discrepancies / Edge Cases Resolved
| Discrepancy | Resolution |
| :--- | :--- |
| **1. Stitch Bottom Tab Bar vs `(tabs)/_layout.tsx`** | Stitch HTML includes the 3-tab bottom `<nav>`. Because `orders.tsx` lives inside `(tabs)/_layout.tsx`, **do not** render a duplicate custom bottom bar inside `MyOrdersScreen.tsx`. |
| **2. Stitch HTML Simulated Pagination (`setTimeout` #LHM-4741)** | Stitch's inline `<script>` fakes **Load more orders** with `setTimeout`. Production must use TanStack Query `useInfiniteQuery` against `GET /api/v1/customer/orders` (`cursor`, `limit`). |
| **3. Hardcoded Sample Orders in Stitch HTML** | Never hardcode `#LHM-4821`, `#LHM-4819`, `#LHM-4790`, `#LHM-4764`, or `#LHM-4741`. Render strictly from server responses. |
| **4. Extra Canonical Order Statuses Beyond Stitch's 4 Samples** | Stitch samples show 4 pills (`Awaiting response`, `Out for delivery`, `Delivered`, `Cancelled`). Production mapper must classify all server `order_status` values cleanly, specifically mapping `CANCELLED_BY_MERCHANT` -> `"Cancelled by Merchant"` (per SRS), `PARTIAL_FULFILMENT_PROPOSED` -> `"Proposal pending"` (`warning`), `ACCEPTED` / `PREPARING` / `READY_FOR_PICKUP` -> Ongoing (`info`/`success` or `primary`), `REJECTED` / `TIMED_OUT` / `CANCELLED_BY_CUSTOMER` -> Past. |
| **5. Guest Access to Orders Tab** | Because guests can tap the `Orders` bottom tab before signing in, render a clean Guest Sign-In prompt targeting `/auth/phone?context=account` rather than sending unauthenticated requests. |
| **6. Order Detail Route (`CUS-ORDER-002`) Pending** | Tapping an order targets `CUS-ORDER-002` (`/orders/[orderId]`). Guard cleanly while `app/orders/[orderId].tsx` is not yet mounted so tapping a row shows an informative banner/notice without crashing Expo Router. |

---

## 5. Screen Structure

1. **Sticky Header (`MyOrdersHeader`):**
   - Sticky top bar on `colors.surface`, `borderBottomWidth: layout.hairlineWidth`, `borderBottomColor: colors.outlineVariant`, horizontal padding `spacing.pageMargin` (`16px`), vertical padding `10px`.
   - Left: circular `44×44` back button (`colors.surfaceContainerLow`, pressed `colors.surfaceContainer`, `arrow-back` `22px` `onSurface`, `accessibilityLabel="Back to Home"`) + `"My Orders"` (`LahmText variant="headlineSm"`, `19/26` `Manrope_600SemiBold`, `accessibilityRole="header"`).
2. **Scrollable / Virtualized Body:**
   - Use `ScrollView` or `SectionList` (`paddingHorizontal: spacing.pageMargin`, `paddingTop: 16`, `paddingBottom: 24`, `RefreshControl` wired cleanly for pull-to-refresh). Using `SectionList` (or `FlashList`/`FlatList` with sections) supports sticky-free smooth virtualization across paginated Past Orders cleanly! Let's specify **`SectionList`** with two sections (`Ongoing orders` and `Past orders`) + `ListHeaderComponent` (for offline/navigation banners) + `ListFooterComponent` (for `"Load more orders"` button when `hasNextPage` is true), OR `ScrollView` with `Section` blocks when items count is modest — `SectionList` avoids nested `ScrollView` virtualization warnings while handling large paginated histories cleanly.
   - **Section 1 — Ongoing orders** (`gap: 12` between cards):
     - Header: `"Ongoing orders"` (`titleMd`, `15/20`, `Manrope_600SemiBold`, `onSurface`).
     - Each `OngoingOrderCard` (`colors.surfaceContainerLow`, `borderRadius: radii.md` (`12px`), `padding: 14`, no heavy border):
       - Top row (`flexDirection: 'row'`, `justifyContent: 'space-between'`, `alignItems: 'flex-start'`, `gap: 8`):
         - Left (`flex: 1`): Outlet name (`titleMd`, `onSurface`, `numberOfLines={1}`) + meta line (`${categoryLabel} • ${formattedDateTime}`, `bodySm`, `onSurfaceVariant`).
         - Right: `<LahmStatusPill tone={...} label={...} />`.
       - Divider + Bottom row (`marginTop: 8`, `paddingTop: 10`, `borderTopWidth: layout.hairlineWidth`, `borderTopColor: colors.outlineVariant`, `flexDirection: 'row'`, `justifyContent: 'space-between'`, `alignItems: 'center'`):
         - Left: `{orderReference}` (`LahmText variant="monoMd" tabularNums` `onSurfaceVariant`) + ` • {itemCountText} • {paymentMethodLabel}` (`bodySm` `onSurfaceVariant`, `numberOfLines={1}`).
         - Right: `{formatInrPrice(grandTotal)}` (`titleMd`, `tabularNums`, `onSurface`) + `chevron-forward` (`18px`, `onSurfaceVariant`).
   - **Section 2 — Past orders** (container top & bottom hairline border `colors.outlineVariant`):
     - Header: `"Past orders"` (`titleMd`, `onSurface`).
     - Each `PastOrderRow` (`paddingVertical: 14`, `paddingHorizontal: 4`, separated by hairline `borderBottomColor: colors.outlineVariant` between rows, `flexDirection: 'row'`, `alignItems: 'center'`, `justifyContent: 'space-between'`, `gap: 12`):
       - Left (`flex: 1`, `gap: 2`):
         - Top row: Outlet name (`titleMd`, `onSurface`, `numberOfLines={1}`, `flex: 1`) + compact `<LahmStatusPill />` (`Delivered` -> `success`, `Cancelled` / `Cancelled by Merchant` -> `neutral`).
         - Middle line: `${categoryLabel} • ${formattedDate} • ${itemCountText}` (`bodySm`, `onSurfaceVariant`).
         - Bottom line: `{orderReference}` (`monoMd`, `onSurfaceVariant`, `tabularNums`) + ` • {formatInrPrice(grandTotal)}` (`titleMd`, `tabularNums`, `onSurface` for completed / `onSurfaceVariant` for cancelled) + ` {paymentMethodLabel}` (`bodySm`, `onSurfaceVariant`).
       - Right: `chevron-forward` (`20px`, `onSurfaceVariant`).
   - **Pagination Footer (inside Past orders section when `hasNextPage`):**
     - Full-width `"Load more orders"` (`minHeight: 44`, `colors.surface`, `borderWidth: 1`, `borderColor: colors.outlineVariant`, `radii.sm`/`default`, `labelSm` `onSurface`, displays spinner + `"Loading..."` while `isFetchingNextPage`, inline error `LahmBanner` + retry if next-page fetch fails).

---

## 6. Component Architecture

| File Path | Action | Responsibility |
| :--- | :--- | :--- |
| `frontend/apps/customer/src/features/orders/types/myOrders.types.ts` | Create | Strict TypeScript contracts for `OrderListItem`, `OrderListPage`, `OrdersCursorParams`, `OrderSectionKind` (`'ongoing' \| 'past'`), canonical status display mapper (`mapOrderStatusDisplay`), date/item-count formatting, and payment method formatter. (Integrates cleanly with `CustomerOrderSummary` if `CUS-ORDER-001` was already created in `features/orders/`.) |
| `frontend/apps/customer/src/features/orders/services/orders.service.ts` | Create | Dedicated API client with `setOrdersAccessTokenProvider` & `hasOrdersAccessToken`, `fetchCustomerOrders({ cursor, limit })` calling `GET /api/v1/customer/orders` and returning `{ items, nextCursor, hasMore }`. (Reuse/export shared summary parser if `orderReconciliation.service.ts` already exists.) |
| `frontend/apps/customer/src/features/auth/services/tokenStorage.service.ts` | Modify | Register `setOrdersAccessTokenProvider(provider)` inside `wireCustomerTokenProviders()`. |
| `frontend/apps/customer/src/features/orders/hooks/useMyOrders.ts` | Create | TanStack Query `useInfiniteQuery` (`queryKey: ordersQueryKeys.list()`), pulls auth/offline state from `useCustomerHomeStore`, splits loaded pages into deduplicated `ongoingOrders` and `pastOrders`, handles pull-to-refresh, `loadMore()`, and safe `401` handling. |
| `frontend/apps/customer/src/features/orders/components/MyOrdersHeader.tsx` | Create | Sticky header with circular back icon button + `"My Orders"` title (`headlineSm`). |
| `frontend/apps/customer/src/features/orders/components/OngoingOrderCard.tsx` | Create | Elevated `surfaceContainerLow` card matching Stitch's Ongoing Order layout with `LahmStatusPill`, `monoMd` order reference, `tabularNums` total, and `>= 48dp` press target. |
| `frontend/apps/customer/src/features/orders/components/PastOrderRow.tsx` | Create | Compact flat hairline-divided row matching Stitch's Past Order layout (`Delivered` vs `Cancelled` contrast and `chevron-forward`). |
| `frontend/apps/customer/src/features/orders/components/GuestOrdersPrompt.tsx` | Create | Calm guest prompt (`LahmEmptyState`-styled card + primary `"Sign in to view orders"` button to `/auth/phone?context=account`). |
| `frontend/apps/customer/src/features/orders/screens/MyOrdersScreen.tsx` | Create | Orchestrates header, guest gate, loading state, error state (`LahmErrorState`), empty state (`LahmEmptyState`), offline `LahmBanner`, `SectionList` with `RefreshControl`, pagination footer, and safe `CUS-ORDER-002` detail guard. |
| `frontend/apps/customer/src/app/(tabs)/orders.tsx` | Modify | Replace `OrdersTabPlaceholderRoute` with `<MyOrdersScreen />`. |

---

## 7. Design-System Specifications

- **Colors (`useLahmTheme()`):**
  - Screen surface: `colors.surface` (`#FFFFFF` light / `#111413` dark)
  - Header border / dividers: `colors.outlineVariant` (`#D9DEDA` / `#2F3734`)
  - Back button & ongoing cards: `colors.surfaceContainerLow` (`#F7F7F5` / `#181C1A`), pressed `colors.surfaceContainer` (`#F1F1EF` / `#212724`)
  - Text: `colors.onSurface` (`#252B28` / `#E8ECEA`), `colors.onSurfaceVariant` (`#5D5F5D` / `#A8B0AC`)
  - Status pills (`LahmStatusPill`): `warning` (`Awaiting response`), `info` (`Out for delivery`), `success` (`Delivered`), `neutral` (`Cancelled` / `Cancelled by Merchant`), `error` (where terminal error applies)
- **Typography (`LahmText`):**
  - Header title: `headlineSm` (`19/26`, `Manrope_600SemiBold`)
  - Section headers & outlet names & price totals: `titleMd` (`15/20`, `Manrope_600SemiBold`, `tabularNums` on totals)
  - Metadata & dates & counts: `bodySm` (`12/16`, `Manrope_400Regular`)
  - Order references (`#LHM-4821`): `monoMd` (`FiraCode_500Medium`, `13/18`, `tabularNums`)
  - Pill & button labels: `labelSm` (`12/16`, `Manrope_600SemiBold`) / `labelLg`
- **Spacing & Radii:**
  - `spacing.pageMargin` (`16`), `spacing.gutterCard` (`16`) / card padding `14`, `radii.md` (`12`) on ongoing cards, `radii.full` on back button & pills.

---

## 8. Backend & API Dependencies

| Dependency | Endpoint & Method | Contract & Notes |
| :--- | :--- | :--- |
| **Customer Order History (Paginated)** | `GET /api/v1/customer/orders` | Query params: `cursor?: string`, `limit?: number` (e.g., `20`). Bearer JWT required (backend enforces `customer_id` ownership). |
| **Expected Summary Fields per Item** | Response `data: CustomerOrderListItem[]`, `meta.pagination: { nextCursor, hasMore }` | Each item provides: `id`/`orderId`, `orderNumber`, `outletName` (from `outlet_name_snapshot`), `category` (`FOOD \| MEAT \| CLOTHING` or label), `itemCount` (or items array length), `paymentMethod` (`COD \| UPI`), `grandTotal` (`numeric/string`), `currencyCode` (`INR`), `orderStatus`, `createdAt` (ISO timestamp), `cancelledBy` / `cancellationReasonCode` (optional for distinguishing `CANCELLED_BY_MERCHANT`). |
| **Backend Work Flagged** | `GET /api/v1/customer/orders` implementation | `backend/src/` is currently a NestJS starter skeleton. Endpoint must return `outletName`, `category` (or merchant category snapshot), `itemCount`, `paymentMethod`, `orderNumber`, `orderStatus`, `grandTotal`, `createdAt`, plus `{ nextCursor, hasMore }` in `meta.pagination`. |
| **Query Caching & Invalidation** | TanStack Query key `['customer', 'orders']` | Invalidated upon order placement (`CUS-ORDER-001`), order cancellation (`CUS-ORDER-002`), and fulfilment proposal response (`CUS-ORDER-003`). |

---

## 9. Interaction & Navigation Specifications

1. **Back Button (`← My Orders`):** `router.canGoBack() ? router.back() : router.replace('/')`.
2. **Pull-to-Refresh (`RefreshControl`):** Only dispatches refresh if `!isOffline && isAuthenticated`; offline shows warning notice instead of wiping loaded list.
3. **Tap Any Ongoing or Past Order Row:**
   - Calls `handleOpenOrderDetail(order)`:
   - Routes to `CUS-ORDER-002` (`/orders/[orderId]`) once built; while `CUS-ORDER-002` route is pending, displays a concise, dismissible info `LahmBanner` (`"Order details for #LHM-... will open here once Order Details (CUS-ORDER-002) is implemented."`) so taps feel responsive and never crash Expo Router.
4. **Tap `"Load more orders"`:**
   - Disabled & shows spinner + `"Loading..."` while `isFetchingNextPage`.
   - Blocked cleanly with inline warning notice if `isOffline`.
   - Preserves existing rendered pages if next-page fetch errors, showing inline retry banner for that page only.
5. **Guest `"Sign in to view orders"` CTA:** Pushes `/auth/phone?context=account`.
6. **Empty `"Continue Shopping"` CTA:** Calls `router.replace('/')`.

---

## 10. Application States

| State | UI Rendering |
| :--- | :--- |
| **Guest (`!isAuthenticated`)** | `GuestOrdersPrompt` (`"Sign in to view your orders"`, explanation + primary `"Sign in to view orders"` CTA -> `/auth/phone?context=account`). No `/customer/orders` call sent. |
| **Initial Loading** | Centered calm loading state (`ActivityIndicator` in `colors.primary` + `"Loading your orders..."`) matching Stitch HTML, or accessible live status. |
| **Populated (Both or Single Section)** | Shows `Ongoing orders` when `ongoingOrders.length > 0`, `Past orders` when `pastOrders.length > 0`, and `"Load more orders"` footer when `hasNextPage` is true. |
| **Empty (`ongoing === 0 && past === 0`)** | `56×56` icon circle (`receipt-outline`), `"No orders yet"`, `"When you place an order from a Food, Meat, or Clothing outlet, it will appear here."`, primary `"Continue Shopping"` button. |
| **Error (No Cached Orders)** | `LahmErrorState` (`"Unable to load orders"`, `"We could not retrieve your order history right now. Please try again."`, `"Retry"` button). |
| **Error with Cached Orders / Pagination Failure** | Keeps visible cached orders + displays `LahmBanner tone="error"` with `"Retry"` action (never wipes existing list). |
| **Offline (`isOffline === true`)** | Displays warning `LahmBanner` (`"You're offline. Showing saved orders."` if cached, or offline error state if none). |
| **401 Expired Session** | Clears stale tokens via `clearAuthTokens()` cleanly and transitions cleanly to Guest Sign-In prompt with informative session-expired notice. |
| **Light & Dark Botanical** | Full semantic color adaptation via `useLahmTheme()`. |

---

## 11. Accessibility & Performance Requirements

- `accessibilityRole="header"` on `"My Orders"`, `"Ongoing orders"`, and `"Past orders"`.
- Full-row composite `accessibilityLabel` on every order card/row reading: `"{Outlet name}, {Status label}, {Category}, {Item count}, {Order reference}, {Formatted INR total}, {Payment method}"` with `accessibilityHint="Opens order details"`.
- All touch targets (`back button`, order cards, `Load more orders`, `Retry`, `Continue Shopping`) `>= 44–48dp`.
- `SectionList` `keyExtractor={(item) => item.id}` with deduplication across paginated pages so refetches/cursor shifts never cause duplicate React keys or layout jumps.
- `tabularNums` on all `#LHM-*` references and `₹` price totals.

---

## 12. Implementation Sequence

1. **Batch 1 — Domain Types & Token-Wired Orders Service:** Create `myOrders.types.ts` and `orders.service.ts` (cursor pagination + status/section classifier), and wire `setOrdersAccessTokenProvider` in `tokenStorage.service.ts`.
2. **Batch 2 — Query Hook (`useMyOrders.ts`):** Implement `useInfiniteQuery` (`['customer', 'orders']`), auth/offline checks, deduplicated Ongoing/Past splitting, `loadMore()`, and `refresh()`.
3. **Batch 3 — UI Components:** Build `MyOrdersHeader.tsx`, `OngoingOrderCard.tsx`, `PastOrderRow.tsx`, and `GuestOrdersPrompt.tsx` using `@lahm/ui` (`LahmStatusPill`, `LahmText`, `LahmButton`) & `@lahm/tokens`.
4. **Batch 4 — Screen & Tab Route Wiring + Verification:** Build `MyOrdersScreen.tsx`, replace `src/app/(tabs)/orders.tsx`, and run `tsc --noEmit` + `lint` + Light/Dark Stitch comparison.

---

## 13. Testing Strategy

1. **Unit & Hook Scenarios:**
   - Status mapper tests: confirms all canonical statuses split correctly into `ongoing` vs `past`, and `CANCELLED_BY_MERCHANT` renders **`"Cancelled by Merchant"`**.
   - Cursor pagination tests: `useMyOrders` appends `nextCursor` pages cleanly, deduplicates repeated order IDs across page boundaries, and hides `"Load more orders"` when `hasMore === false`.
   - Guest & offline guards: no `GET /api/v1/customer/orders` request fired when `isAuthenticated === false` or `isOffline === true`.
   - `401` handling clears stale tokens and displays re-authentication path without crash.
2. **Component & Screen Tests:**
   - Renders Ongoing cards + Past hairline rows dynamically (`Food`, `Meat`, `Clothing`, `COD` & `UPI`).
   - Loading, Empty (`"No orders yet"`), Error (`"Unable to load orders"` + Retry), and Guest states render accurately in Light and Dark themes.
3. **Workspace Validation Commands:**
   - `npx tsc --noEmit` inside `frontend/apps/customer`
   - ESLint check inside `frontend/apps/customer`

---

## 14. Acceptance Criteria

1. `(tabs)/orders.tsx` renders production `MyOrdersScreen` inside the existing 3-tab shell (`Home`, `Orders`, `Account`) without duplicating the bottom tab bar.
2. Ongoing orders appear in `surfaceContainerLow` cards (`radii.md`) and Past orders in hairline-divided rows, using `LahmStatusPill`, `FiraCode_500Medium` (`monoMd` + `tabularNums`) references, and `tabularNums` INR totals.
3. `"Load more orders"` uses real backend cursor pagination (`GET /api/v1/customer/orders`) with zero simulated timeouts or hardcoded orders.
4. `CANCELLED_BY_MERCHANT` displays **`"Cancelled by Merchant"`** explicitly per SRS; `Order Details` guard never crashes while `CUS-ORDER-002` is pending.
5. Guest, Loading, Empty, Error + Retry, Offline, Pull-to-Refresh, and Light/Dark Botanical states all work seamlessly.
6. TypeScript (`tsc --noEmit`) and ESLint pass with zero errors and zero `any`.

---

## 15. Risks & Unresolved Questions

1. **Missing Live Backend Endpoint:** `GET /api/v1/customer/orders` is not yet running in `backend/src/` (NestJS starter skeleton); category name (`Food`/`Meat`/`Clothing`), `itemCount`, `paymentMethod`, and `CANCELLED_BY_MERCHANT` distinction must be emitted on the order list summary DTO.
2. **Date Formatting Rule:** Stitch uses relative `"Today, 5:45 PM"` for today's ongoing orders and `"02 Dec 2026"` for older orders. Ensure formatter respects device local timezone (IST in Chennai launch) cleanly without breaking on malformed dates.
3. **Existing `features/orders/` Directory Coordination:** If `CUS-ORDER-001` (`ORDER_PLACEMENT_RESULT`) is executed first, `features/orders/` will already exist — `MY_ORDERS` components/services should share `features/orders/` cleanly rather than creating a conflicting `features/orderHistory/` folder.

---

## 16. Dependencies Requiring Approval

1. **Backend Summary DTO Contract for `GET /api/v1/customer/orders`:** Confirm backend summary payload includes `outletCategory` (or `category`: `FOOD | MEAT | CLOTHING`), `itemCount`, `paymentMethod`, `orderNumber`, `orderStatus` (distinguishing `CANCELLED_BY_MERCHANT`), `grandTotal`, `createdAt`, and `meta.pagination.{ nextCursor, hasMore }`.
2. **`CUS-ORDER-002` Interim Tap Behavior:** Confirm displaying an informative inline `LahmBanner` notice when tapping an order card until `CUS-ORDER-002` (`/orders/[orderId]`) is implemented.
