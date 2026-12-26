# Execution Agent Prompt — Lahm Customer App: My Orders Screen (`CUS-ORDERS-001`)

You are the **UI Execution Agent** for **Project Lahm**. Implement the **My Orders Screen (`CUS-ORDERS-001`)** in `frontend/apps/customer`, replacing the placeholder in `src/app/(tabs)/orders.tsx`, strictly following Stitch design `Lahm — My Orders`, `@lahm/tokens`, `@lahm/ui`, and the verified plan at:
`docs/implementation/customer/MY_ORDERS_IMPLEMENTATION_PLAN.md`

---

## Mandatory Design & Engineering Rules

1. **Stitch Source of Truth:**
   - Project: `Lahm` (`6200892111371167617`) | Screen: `Lahm — My Orders` (`CUS-ORDERS-001`)
   - Local Stitch HTML reference: `design_phase_outputs/ui_designs/customer/lahm_my_orders.html`
   - If Stitch MCP tools are mounted, inspect `Lahm — My Orders` once per §3; if unavailable, rely on `design_phase_outputs/ui_designs/customer/lahm_my_orders.html` without modifying Stitch.
2. **NO Duplicate Bottom Tab Bar:**
   - `src/app/(tabs)/_layout.tsx` already renders the 3-tab bottom bar (`Home`, `Orders`, `Account`). Render only the screen header + scrollable content inside `MyOrdersScreen`.
3. **NO Hardcoded Orders or Simulated Pagination:**
   - Never hardcode `#LHM-4821`, `#LHM-4819`, `#LHM-4790`, `#LHM-4764`, `#LHM-4741`, or `setTimeout` pagination.
   - Fetch real orders with TanStack Query `useInfiniteQuery` via `GET /api/v1/customer/orders`.
4. **Strict Code Quality:**
   - Strict TypeScript (`any` forbidden).
   - Use `@lahm/tokens` and `@lahm/ui` (`LahmStatusPill`, `LahmErrorState`, `LahmEmptyState`, `LahmBanner`, `LahmButton`, `LahmText`, `useLahmTheme()`) across Light & Dark themes.
   - Preserve all unrelated git changes in the repo.
   - Check whether `src/features/orders/` already exists (from `CUS-ORDER-001`). Extend `src/features/orders/` cleanly without duplicating `orders.service` parsers.

---

## Implementation Sequence

### Batch 1 — Types, Token-Wired Service & Token Provider Registration
1. Create `frontend/apps/customer/src/features/orders/types/myOrders.types.ts`:
   - `OrderListCategory = 'FOOD' | 'MEAT' | 'CLOTHING' | string`
   - `CustomerOrderListItem`: `{ id, orderNumber, outletId?, outletName, category, itemCount, paymentMethod, grandTotal, currencyCode, status, createdAt, cancelledBy? }`
   - `CustomerOrderListPage`: `{ items: CustomerOrderListItem[]; nextCursor: string | null; hasMore: boolean }`
   - Implement pure mappers:
     - `mapOrderStatusDisplay(status: string, cancelledBy?: string | null)`: returns `{ label: string; tone: LahmStatusTone; section: 'ongoing' | 'past'; isCancelledVisual: boolean }`.
       - Ongoing statuses (`PENDING_MERCHANT_CONFIRMATION` -> `"Awaiting response"`/`warning`, `ACCEPTED` / `PREPARING` / `READY_FOR_PICKUP` -> clean human label/`info` or `success`, `PARTIAL_FULFILMENT_PROPOSED` -> `"Proposal pending"`/`warning`, `PICKED_UP` / `OUT_FOR_DELIVERY` -> `"Out for delivery"`/`info`).
       - Past statuses (`DELIVERED` / `COMPLETED` -> `"Delivered"`/`success`, **`CANCELLED_BY_MERCHANT` -> `"Cancelled by Merchant"`/`neutral` (per SRS)**, `CANCELLED` / `CANCELLED_BY_CUSTOMER` -> `"Cancelled"`/`neutral`, `MERCHANT_REJECTED` / `EXPIRED` / `FAILED` -> `"Cancelled"` or `"Rejected"`/`neutral`, `isCancelledVisual: true`).
     - `formatOrderItemCount(count: number)`: `1 -> "1 item"`, `N -> "${N} items"`.
     - `formatOrderCategory(category: string)`: `'FOOD' -> 'Food'`, `'MEAT' -> 'Meat'`, `'CLOTHING' -> 'Clothing'`.
     - `formatOrderTimestamp(iso: string, section: 'ongoing' | 'past')`: today's ongoing orders render `"Today, 5:45 PM"`; past/older orders render `"02 Dec 2026"` cleanly using safe `Intl.DateTimeFormat`.

2. Create (or merge into existing `features/orders/services/`) `frontend/apps/customer/src/features/orders/services/orders.service.ts`:
   - Configure `ordersApiClient = createLahmApiClient(...)` + `setOrdersAccessTokenProvider` & `hasOrdersAccessToken` & `isOrdersBackendConfigured` (same pattern as `cartCheckout.service.ts`).
   - `fetchCustomerOrdersPage(params: { cursor?: string | null; limit?: number }): Promise<CustomerOrderListPage>`:
     - Calls `GET /api/v1/customer/orders` with `cursor` (if present) and `limit: params.limit ?? 20`.
     - Reads `envelope.data` (defensive array/record parsing) and `envelope.meta?.pagination` (`nextCursor`, `hasMore`).

3. Update `frontend/apps/customer/src/features/auth/services/tokenStorage.service.ts`:
   - Import `setOrdersAccessTokenProvider` and invoke `setOrdersAccessTokenProvider(provider)` inside `wireCustomerTokenProviders()`.

### Batch 2 — TanStack Infinite Query Hook (`useMyOrders.ts`)
Create `frontend/apps/customer/src/features/orders/hooks/useMyOrders.ts`:
- Export `ordersQueryKeys = { all: ['customer', 'orders'] as const, list: () => [...ordersQueryKeys.all, 'list'] as const }`.
- Read `isAuthenticated` and `isOffline` from `useCustomerHomeStore`.
- Check `hasOrdersAccessToken()` & `isOrdersBackendConfigured()`.
- Enable `useInfiniteQuery` ONLY when `isBackendConfigured && isAuthenticated && hasAuthToken && !isOffline` (and preserve cached pages in memory when `isOffline` flips true!).
- Combine pages into deduplicated `ongoingOrders` and `pastOrders` using `mapOrderStatusDisplay`.
- Handle `401` by calling `clearAuthTokens()` cleanly and notifying the screen.
- Expose: `isBackendConfigured`, `isAuthenticated`, `isOffline`, `ongoingOrders`, `pastOrders`, `isInitialLoading`, `isRefreshing`, `isFetchingNextPage`, `hasNextPage`, `loadError`, `paginationError`, `refresh()`, `loadMore()`.

### Batch 3 — Order History UI Components
Create under `frontend/apps/customer/src/features/orders/components/`:
1. `MyOrdersHeader.tsx`:
   - Sticky bar on `colors.surface`, bottom border `layout.hairlineWidth` `colors.outlineVariant`, horizontal padding `spacing.pageMargin` (`16`), vertical padding `10`.
   - `44×44` circular back button (`colors.surfaceContainerLow` / pressed `colors.surfaceContainer`, `arrow-back` `22px` `colors.onSurface`, `accessibilityLabel="Back to Home"`) + `<LahmText variant="headlineSm" color="onSurface" accessibilityRole="header">My Orders</LahmText>`.
2. `OngoingOrderCard.tsx`:
   - Container: `colors.surfaceContainerLow` (pressed `colors.surfaceContainer`), `borderRadius: radii.md` (`12`), `padding: 14`.
   - Top row: left stack (`outletName` in `titleMd` `onSurface` `numberOfLines={1}`; `${category} • ${formattedDateTime}` in `bodySm` `onSurfaceVariant`) + right `<LahmStatusPill label={statusDisplay.label} tone={statusDisplay.tone} />`.
   - Bottom row (`borderTopWidth: layout.hairlineWidth`, `borderTopColor: colors.outlineVariant`, `paddingTop: 10`, `marginTop: 8`): left `{orderRef}` (`monoMd` `tabularNums` `onSurfaceVariant`) + ` • ${itemCount} • ${paymentMethod}` (`bodySm` `onSurfaceVariant`); right `${formatInrPrice(grandTotal)}` (`titleMd` `tabularNums` `onSurface`) + `chevron-forward` (`18px` `onSurfaceVariant`).
   - Full-row `accessibilityRole="button"` with rich `accessibilityLabel` and `>= 48dp` target.
3. `PastOrderRow.tsx`:
   - Flat hairline-divided row (`paddingVertical: 14`, `paddingHorizontal: 4`, bottom border `layout.hairlineWidth` `colors.outlineVariant` except last or wrapped cleanly with top+bottom section borders matching Stitch):
   - Left (`flex: 1`, `gap: 2`):
     - Top sub-row: `outletName` (`titleMd` `onSurface` `numberOfLines={1}`) + compact `<LahmStatusPill />`
     - Meta line: `${category} • ${formattedDate} • ${itemCount}` (`bodySm` `onSurfaceVariant`)
     - Footer line: `{orderRef}` (`monoMd` `tabularNums` `onSurfaceVariant`) + ` • ${formatInrPrice(grandTotal)}` (`titleMd` `tabularNums`, `onSurfaceVariant` when `isCancelledVisual`, else `onSurface`) + ` ${paymentMethod}` (`bodySm` `onSurfaceVariant`)
   - Right: `chevron-forward` (`20px`, `onSurfaceVariant`).
4. `GuestOrdersPrompt.tsx`:
   - Calm centered container using `colors.surfaceContainerLow`, `receipt-outline` icon in circle, `"Sign in to view your orders"`, explanation `"Verify your mobile number to view ongoing deliveries and past order receipts."`, and `<LahmButton variant="primary" label="Sign in to view orders" onPress={onSignInPress} />`.

### Batch 4 — Screen Assembly, Route Replacement & Verification
1. Create `frontend/apps/customer/src/features/orders/screens/MyOrdersScreen.tsx`:
   - Safe area top (`SafeAreaView edges={['top']}`), `<MyOrdersHeader />`.
   - Render `GuestOrdersPrompt` when `!isAuthenticated` -> navigates `router.push({ pathname: '/auth/phone', params: { context: 'account' } })`.
   - Render calm loading view (`ActivityIndicator` + `"Loading your orders..."`) on initial fetch.
   - Render `<LahmErrorState title="Unable to load orders" description="We could not retrieve your order history right now. Please try again." ... />` when initial fetch fails without cached data.
   - Render Empty State (`56×56` `surfaceContainerLow` circle + `receipt-outline`, `"No orders yet"`, `"When you place an order from a Food, Meat, or Clothing outlet, it will appear here."`, `"Continue Shopping"` -> `router.replace('/')`) when loaded list is empty.
   - Render populated `SectionList` with `Ongoing orders` (`OngoingOrderCard`) and `Past orders` (`PastOrderRow`), `RefreshControl` (refresh disabled when offline), offline `LahmBanner` when offline, pagination error banner when next-page fails, and `"Load more orders"` footer button (`colors.surface`, `colors.outlineVariant` 1px border) when `hasNextPage` is true.
   - Tapping any order calls safe `handleOpenOrder(order)` which routes cleanly when `CUS-ORDER-002` exists and otherwise shows a dismissible non-crashing `LahmBanner` notice (`"Order details (CUS-ORDER-002) for ${ref} will open here once Order Details is built."`).
2. Update `frontend/apps/customer/src/app/(tabs)/orders.tsx` to export `<MyOrdersScreen />`.
3. Run `npx tsc --noEmit` and ESLint in `frontend/apps/customer`, compare UI states (Light & Dark) against `lahm_my_orders.html`, and report exact validation results and any remaining dependencies honestly.
