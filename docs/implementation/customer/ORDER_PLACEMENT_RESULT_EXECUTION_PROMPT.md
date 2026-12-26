# Execution Agent Prompt — Lahm Customer App: Order Placement Result Screen (`CUS-ORDER-001`)

You are the **UI Execution Agent** for **Project Lahm**. Implement the **Order Placement Result Screen (`CUS-ORDER-001`)** in `frontend/apps/customer` strictly following the approved Stitch design, Lahm Design System (`@lahm/tokens`, `@lahm/ui`), and the verified plan at:
`docs/implementation/customer/ORDER_PLACEMENT_RESULT_IMPLEMENTATION_PLAN.md`

---

## Mandatory Design & Engineering Rules

1. **Stitch Source of Truth:**
   - Project: `Lahm` (`6200892111371167617`)
   - Screen: `Lahm — Order Placement Result` (`node_9740154338579515757`)
   - Local Stitch HTML reference: `design_phase_outputs/ui_designs/customer/lahm_order_placement_result.html`
   - If Stitch MCP tools are mounted in your environment, inspect `node_9740154338579515757` once per §3 of Stitch instructions. If Stitch MCP is unavailable, inspect `design_phase_outputs/ui_designs/customer/lahm_order_placement_result.html` and follow this prompt without guessing or modifying Stitch.
2. **NO Prototype Switcher in Production:**
   - Stitch HTML includes a bottom `"Preview outcome state"` (`Placed | Failed | Uncertain`) switcher. **DO NOT** implement or render that switcher in the React Native app.
3. **NO Hardcoded Production Data:**
   - Never hardcode `#LHM-4821`, `Cedar & Hearth · Adyar`, `₹380`, or `"Cash on Delivery"`. Bind all values dynamically from `POST /api/v1/customer/orders`, checkout quote/cart snapshot, and `GET /api/v1/customer/orders`. Support both `COD` (`"Cash on Delivery"`) and `UPI` (`"UPI"`) dynamically.
4. **Strict Code Quality:**
   - Strict TypeScript (`any` forbidden).
   - Zero hardcoded colors, typography, spacing, or radii — use `@lahm/tokens` and `@lahm/ui` (`LahmText`, `LahmButton`, `LahmBanner`, `useLahmTheme()`), supporting both **Light** and **Dark** themes.
   - Preserve unrelated uncommitted git changes already present in the workspace.

---

## Implementation Scope & Files

### Batch 1 — Domain Types, Ephemeral Store & Reconciliation Service
Create:
1. `frontend/apps/customer/src/features/orders/types/orderResult.types.ts`
   - Define `OrderPlacementOutcome = 'placed' | 'failed' | 'uncertain'`.
   - Define `OrderPlacementContextSnapshot`:
     - `outletId: string`, `outletName: string`
     - `deliveryAddressId: string`, `deliveryAddressLabel?: string | null`
     - `paymentMethod: PaymentMethod` (`'COD' | 'UPI'`)
     - `quoteId: string`, `cartId?: string | null`, `cartVersion: number`
     - `payableTotal: number`
     - `submittedAtIso: string`
   - Define `OrderResultErrorInfo` (`code: string`, `status?: number`, `message: string`, `requiresRequote: boolean`).
   - Define `CustomerOrderSummary` (`orderId`, `orderNumber?`, `outletId?`, `outletName?`, `grandTotal?`, `paymentMethod?`, `status`, `createdAt?`, `idempotencyKey?`, `quoteId?`).
   - Implement strict formatting helpers:
     - `formatOrderReference(orderNumber?: string | null, orderId?: string)`: ensures clean `#` prefix when formatting short order numbers or `#${orderId}`.
     - `formatPaymentMethodDisplay(method: PaymentMethod)`: `'COD' -> 'Cash on Delivery'`, `'UPI' -> 'UPI'`.
     - `formatOrderStatusLabel(status: string)`: `'PENDING_MERCHANT_CONFIRMATION' -> 'Awaiting outlet response'` (and clean human labels for known statuses).

2. `frontend/apps/customer/src/features/orders/stores/useOrderPlacementResultStore.ts`
   - Ephemeral Zustand store storing:
     - `outcome: OrderPlacementOutcome | null`
     - `snapshot: OrderPlacementContextSnapshot | null`
     - `placedOrder: OrderPlacementResult | null`
     - `errorInfo: OrderResultErrorInfo | null`
     - `idempotencyKey: string | null`
   - Actions: `setPlacedResult(...)`, `setFailedResult(...)`, `setUncertainResult(...)`, `promoteReconciledOrder(...)`, `clearOrderResult()`.

3. `frontend/apps/customer/src/features/orders/services/orderReconciliation.service.ts`
   - Use `cartApiClient` / shared `requestApiData` + `assertAuthToken` pattern from `@lahm/api`.
   - Implement `fetchRecentCustomerOrders(params?: { limit?: number; idempotencyKey?: string }): Promise<CustomerOrderSummary[]>` calling `GET /api/v1/customer/orders`.
   - Parse defensively (never cast blindly).
   - Implement `findMatchingRecentOrder(orders, context)` matching cleanly on `idempotencyKey`, `quoteId`, or same `outletId` created at/after `submittedAtIso` with matching total when backend omits `idempotencyKey`.

### Batch 2 — Reusable Order Result UI Components
Create under `frontend/apps/customer/src/features/orders/components/`:
1. `OrderResultHeader.tsx`
   - Centered `"Lahm"` wordmark using `<LahmText variant="brandWordmark" color={isDark ? 'primary' : 'primaryHover'}>Lahm</LahmText>`.
   - **No back button** on left or right.
2. `OrderOutcomeHero.tsx`
   - Renders `56×56` (`radii.full`) status badge + icon:
     - `placed`: `colors.surfaceContainerLow` circle + `checkmark-circle` (`32px`, `colors.primary`)
     - `failed`: semantic error container tint + `alert-circle` (`32px`, `colors.error`)
     - `uncertain`: semantic warning container tint + `sync-outline` / `warning-outline` (`32px`, `colors.warning`)
   - Renders `LahmText variant="headlineLg"` (`accessibilityRole="header"`, centered):
     - `placed`: `"Order placed successfully"`
     - `failed`: `"Order could not be placed"`
     - `uncertain`: `"Checking order status"`
   - Renders `LahmText variant="bodyMd"` (`onSurfaceVariant`, centered, `maxWidth: 320`):
     - `placed`: `"Your order has been submitted to ${outletName} and is awaiting merchant confirmation."`
     - `failed`: `"Your cart items and delivery address remain saved so you can try again without re-adding your order."`
     - `uncertain`: `"We could not confirm whether your order was received due to a connection timeout. Check your recent orders before retrying to avoid duplicate orders."`
3. `OrderSummaryCard.tsx`
   - Uses `colors.surfaceContainerLow`, `borderColor: colors.outlineVariant`, `borderWidth: 1`, `borderRadius: radii.card`, `padding: spacing.gutterCard`.
   - **`placed` variant:** 5 rows separated by 1px `colors.outlineVariant` dividers:
     1. `Order reference` -> `LahmText variant="monoMd" tabularNums selectable` (`FiraCode_500Medium`)
     2. `Outlet` -> `outletName`
     3. `Order total` -> `formatInrPrice(payableTotal)` (`tabularNums`)
     4. `Payment method` -> `formatPaymentMethodDisplay(paymentMethod)`
     5. `Status` -> `formatOrderStatusLabel(placedOrder.status)` (`colors.primary`, semibold)
   - **`failed` variant:** 2 rows separated by 1px `colors.outlineVariant` divider:
     1. `Outlet` -> `outletName`
     2. `Saved cart total` -> `formatInrPrice(payableTotal)` (`tabularNums`)
   - **`uncertain` variant:** Assurance notice card (`flexDirection: 'row'`, `gap: 12`, `shield-checkmark-outline` `18px` `colors.primary` + `"Your idempotent checkout request prevents duplicate charges or duplicate orders while we verify the result."`).

### Batch 3 — Result Hook, Screen & Route Registration
1. `frontend/apps/customer/src/features/orders/hooks/useOrderPlacementResult.ts`
   - `retryOrder()`:
     - Guard against offline (`isOffline` -> show offline notice without losing cart/state) and concurrent calls.
     - If `errorInfo?.requiresRequote` (e.g., `409` or expired quote): call `validateServerCart()`, `fetchServerCart()`, and `createCheckoutQuote()` first, update snapshot, and generate a **new** `idempotencyKey`.
     - Otherwise (transient `5xx` / confirmed-absent `uncertain`): reuse the preserved `idempotencyKey`.
     - On `200/201` -> call `setPlacedResult(...)`, clear `storefrontQueryKeys.cartDetail` (`queryClient.setQueryData(storefrontQueryKeys.cartDetail, null)`), invalidate `['customer', 'orders']`.
     - On `4xx/5xx` -> update `setFailedResult(...)`.
     - On `TIMEOUT` / `NETWORK_ERROR` -> transition to `setUncertainResult(...)` preserving `idempotencyKey`.
   - `checkOrderStatus()` (used on `uncertain`):
     - Guard against offline and concurrent calls.
     - Query `fetchRecentCustomerOrders({ limit: 10, idempotencyKey })` and `fetchServerCart()` safely.
     - If `findMatchingRecentOrder` finds a created order -> promote to `placed`, clear cart cache (`storefrontQueryKeys.cartDetail` -> `null`), invalidate `['customer', 'orders']`.
     - If server responds cleanly with NO matching order and cart is intact -> update state/notice informing the customer that no order was created and enabling safe `Retry Order` (`failed` / safe retry banner).
     - If network fails/times out again -> show retryable error `LahmBanner`.
   - `viewOrder()`:
     - While `CUS-ORDER-002` (`/orders/[orderId]`) is not yet built, show a helpful `LahmBanner` notice or navigate safely to `/(tabs)/orders` without crashing Expo Router; never leave an unmatched broken deep link.
   - `continueShopping()`:
     - Call `clearOrderResult()` and `router.replace('/')`.
   - `returnToCart()`:
     - Navigate cleanly back to `/cart` (`router.canGoBack() ? router.back() : router.replace('/cart')`), keeping saved cart & delivery address intact.
2. `frontend/apps/customer/src/features/orders/screens/OrderPlacementResultScreen.tsx` & `frontend/apps/customer/src/app/order-result.tsx`
   - Intercept Android `BackHandler`:
     - On `placed`: act like `continueShopping()` (`router.replace('/')`), preventing back navigation to submitted Checkout.
     - On `failed` / `uncertain`: act like `returnToCart()`.
   - Render recovery `LahmEmptyState` if `/order-result` is opened without an active store entry.
   - Render dynamic `LahmBanner` notices (offline warning, sanitized `failed` error detail, `checkOrderStatus` notice).
   - Ensure `accessibilityLiveRegion="polite"` on result transitions and `>= 48dp` touch targets.
3. `frontend/apps/customer/src/app/_layout.tsx`
   - Add `<Stack.Screen name="order-result" options={{ gestureEnabled: false }} />`.

### Batch 4 — Wire Cart & Checkout Handoff
1. `frontend/apps/customer/src/features/cart/hooks/useCartCheckout.ts`
   - Update `submitOrder()`:
     - Keep offline block inline on Checkout (no network write dispatched).
     - Keep guest check (`guest_auth_required`) routing to Phone/OTP -> Customer Details as already implemented.
     - When `placeCustomerOrder(...)` succeeds: write `setPlacedResult(...)` into `useOrderPlacementResultStore`, clear `idempotencyRef`, clear `['customer', 'cart']` cache (`syncServerCartCache(null)` + invalidate `['customer', 'orders']`), return `'placed'`.
     - When `placeCustomerOrder(...)` throws `TIMEOUT` or `NETWORK_ERROR`: preserve `idempotencyRef`, write `setUncertainResult(...)` into `useOrderPlacementResultStore` (cart untouched!), return `'uncertain'`.
     - When `placeCustomerOrder(...)` throws server `4xx/5xx` (including `409`): write `setFailedResult(...)` into `useOrderPlacementResultStore` (`requiresRequote: error.status === 409`), keep cart & address intact (trigger background cart/quote refresh on `409`), return `'failed'`.
2. `frontend/apps/customer/src/features/cart/screens/CartCheckoutScreen.tsx`
   - Remove the temporary inline `if (placedOrder)` block (lines 155–197).
   - In `handlePlaceOrder`:
     - `'guest_auth_required'` -> existing auth guard / navigation.
     - `'placed'` -> `router.replace('/order-result')`.
     - `'failed'` or `'uncertain'` -> `router.push('/order-result')`.

---

## Verification Checklist (Run Before Reporting Done)

1. Run TypeScript check in `frontend/apps/customer` (`npx tsc --noEmit` / workspace script) — must pass with **0 errors**.
2. Run ESLint in `frontend/apps/customer` — must pass cleanly.
3. Verify visually (Light & Dark modes) against `design_phase_outputs/ui_designs/customer/lahm_order_placement_result.html`:
   - Centered `Satisfy` `"Lahm"` header with **no back button**
   - Placed (5-row card, `FiraCode_500Medium` reference, teal status, `"View Order"` + `"Continue Shopping"`)
   - Failed (error icon, saved cart message, 2-row summary, `"Retry Order"` + `"Return to Cart & Checkout"`)
   - Uncertain (warning icon, idempotency assurance card, `"Check Order Status"` + `"Return to Cart & Checkout"`)
   - **Zero** prototype outcome preview bar in the rendered screen.
4. Report exact commands run, pass/fail output, any backend endpoint dependencies (`GET /api/v1/customer/orders` + `CUS-ORDER-002` route placeholder), and any remaining issues honestly.
