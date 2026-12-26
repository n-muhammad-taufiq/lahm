# Execution Agent Prompt — Lahm Customer App: Order Details Screen (`CUS-ORDER-002`)

You are the **UI Execution Agent** for **Project Lahm**. Implement the **Order Details Screen (`CUS-ORDER-002`)** in `frontend/apps/customer` at pushed route `src/app/orders/[orderId].tsx`, and connect navigation from `MyOrdersScreen.tsx` and `useOrderPlacementResult.ts`, strictly following:
- `docs/implementation/customer/ORDER_DETAILS_IMPLEMENTATION_PLAN.md`
- `design_phase_outputs/ui_designs/customer/lahm_order_details_timeline.html` (visual reference)
- `AGENTS.md` and `@lahm/tokens` / `@lahm/ui`

---

## Mandatory Design & SRS Rules (Read Carefully Before Coding)

1. **Stitch Source of Truth & MCP Check:**
   - Project: `Lahm` (`6200892111371167617`) | Screen: `Lahm — Order Details & Timeline` (`CUS-ORDER-002`)
   - Local Stitch HTML reference: `design_phase_outputs/ui_designs/customer/lahm_order_details_timeline.html`
   - Check Stitch MCP once if mounted; otherwise inspect `lahm_order_details_timeline.html` without modifying Stitch.
2. **CRITICAL — Check Confirmed Product-Owner Choice on Historical Timeline (`OrderStatusSection.tsx`):**
   - **SRS `CUS-F08` Entry 028** prohibits a historical status-change timeline inside Order Details (`CUS-IMP-025`/`026`), whereas Stitch HTML shows a 6-step `"Order progress"` card.
   - Unless the Product Owner explicitly instructs **Option B (Stitch 6-step milestone list)** when handing you this prompt, implement **Option A (SRS-Strict Default)**: isolate `OrderStatusSection.tsx` as a clean **Current Order Status Card** (current `LahmStatusPill`, stage summary note, delay notice if delayed, exact `deliveredAt` date & time when Delivered, or merchant cancellation reason when Cancelled by Merchant), keeping full step progression for `CUS-TRACK-001`. Make `OrderStatusSection.tsx` cleanly structured if Option B is chosen instead.
3. **Mandatory SRS Additions & Exclusions:**
   - **NO Prototype Switcher:** Never render Stitch's `"Preview lifecycle state"` (`Placed | Preparing | Ready | Assigned | Out for delivery | Delivered | Cancelled`) bottom tab bar.
   - **NO Receipt Download/Share & NO Reorder:** Explicitly deferred in SRS (`CUS-F08` Entries 029 & 030).
   - **Delivery OTP Security Rule:** Render `DeliveryOtpCard` inside `DeliveryInfoSection` **ONLY** when backend returns `deliveryOtp` AND `status` is `PICKED_UP` / `OUT_FOR_DELIVERY`. Hide before pickup and automatically hide when `DELIVERED` or `CANCELLED`. Render exact backend string in `monoMd` (never fabricate or hardcode OTP length).
   - **Delivered Problem / Return Action:** Render **Report an issue / Request return** button **ONLY** when `status === DELIVERED` (and backend permits; **strictly hidden** on Cancelled orders).
   - **Itemised Financial Breakdown:** Render `Items subtotal`, `Delivery fee` (when returned), `Taxes & charges` (when returned), `Discount` (only if > 0), `Payment method`, and `Payable amount` (`tabularNums`).
4. **NO Hardcoded Orders & Strict TypeScript:**
   - Zero `any`, zero hardcoded `#LHM-4821` / sample items, support Light & Dark Botanical themes via `useLahmTheme()`, preserve unrelated git changes.

---

## Implementation Sequence

### Batch 1 — Types, `orders.service.ts` Extension & Query Keys
1. Create `frontend/apps/customer/src/features/orders/types/orderDetail.types.ts`:
   - Define `CustomerOrderDetail`, `OrderDetailItemSnapshot` (incl. `productName`, `variantName`, `imageUrl`, `quantity`, `unitPrice`, `lineTotal`, `customizations[]`, `fulfillableQuantity?`, `unavailableQuantity?`), `OrderDetailAddressSnapshot`, `OrderDetailPartnerSummary`, `OrderPendingProposalSummary`, `OrderEligibleActions`, and optional `OrderTimelineStep[]`.
   - Reuse `formatOrderReference`, `mapOrderStatusDisplay`, `formatOrderCategory`, `formatOrderItemCount` from `myOrders.types.ts` and `formatInrPrice` from `home.types.ts`.
2. Update `frontend/apps/customer/src/features/orders/services/orders.service.ts`:
   - Reuse existing `customerOrdersApiClient` & `hasOrdersAccessToken()` (already registered in `tokenStorage.service.ts`).
   - Add `fetchCustomerOrderDetail(orderId: string): Promise<CustomerOrderDetail>` calling `GET /api/v1/customer/orders/${encodeURIComponent(orderId)}` with defensive unknown->typed parsing.
   - Add `cancelCustomerOrder(params: { orderId: string; idempotencyKey: string; reason?: string }): Promise<CustomerOrderDetail>` calling `POST /api/v1/customer/orders/${encodeURIComponent(params.orderId)}/cancel` with `Idempotency-Key` header.
3. Update `frontend/apps/customer/src/features/orders/hooks/useMyOrders.ts`:
   - Extend `ordersQueryKeys` with `detail: (orderId: string) => [...ordersQueryKeys.all, 'detail', orderId] as const`.

### Batch 2 — `useOrderDetail` Hook
Create `frontend/apps/customer/src/features/orders/hooks/useOrderDetail.ts`:
- Read `isAuthenticated`, `isOffline` from `useCustomerHomeStore`.
- Query `ordersQueryKeys.detail(orderId)` via `useQuery` (enabled only when `orderId.trim().length > 0 && isOrdersBackendConfigured() && isAuthenticated && hasOrdersAccessToken() && !isOffline`).
- Track `AppState` foreground state; poll (`refetchInterval: 15_000`) ONLY when status is ongoing/non-terminal, `!isOffline`, and app is active.
- On `401`, stop querying and clear auth tokens via `clearAuthTokens()`.
- Implement `cancelOrder()` (`useMutation` with idempotency key preserved across same failed/timed-out attempt; invalidates `ordersQueryKeys.detail(orderId)` and `ordersQueryKeys.list()` on success; on `409` race conflict, immediately refetches order detail and shows an informative notice that merchant already responded).
- Implement pull-to-refresh `refresh()` honoring offline guard.

### Batch 3 — Order Detail Components
Create under `frontend/apps/customer/src/features/orders/components/`:
1. `OrderDetailHeader.tsx`: Sticky header (`←` 44×44 circular button, `Order ` + `monoMd` `orderNumber`, placed date/time, right `<LahmStatusPill />`).
2. `OrderStatusSection.tsx`: Renders SRS Option A Current Status Card (or Option B 6-step milestone card if explicitly instructed by Product Owner), plus exact `deliveredAt` timestamp when Delivered, delay notice when delayed, and merchant cancellation reason when Cancelled by Merchant.
3. `DeliveryInfoSection.tsx`: Renders `surfaceContainerLow` card with `location-sharp` + delivery address snapshot, conditional `DeliveryOtpCard` (strictly post-pickup & pre-delivery when `deliveryOtp` present), and assigned partner + `Track` CTA (or pre-assignment note).
4. `OrderOutletCard.tsx`: Outlet name, category + locality, and `"View outlet"` button (`router.push({ pathname: '/outlet/[outletId]', params: { outletId } })`).
5. `OrderItemsSection.tsx`: Hairline-bordered vertical list using `expo-image` (`64×64`, `surfaceContainerLow` placeholder if `imageUrl` missing), variant/customization lines, `qty × price` (`tabularNums`), right line total (`tabularNums`), and optional partial-fulfilment adjustment label.
6. `OrderPaymentSummaryCard.tsx`: `Items subtotal`, optional `Delivery fee`, optional `Taxes & charges`, optional `Discount`, `Payment method`, hairline divider, and `Payable amount` (`headlineSm`, `tabularNums`).
7. `OrderActionsSection.tsx`:
   - Conditional `Cancel order` button (`canCancel === true` only, opens `Alert.alert` confirmation before calling `cancelOrder()`).
   - Conditional `Report an issue` / `Request return` button (`status === DELIVERED` & backend eligible only, guarded safely until `CUS-RETURN-001` / `CUS-ISSUE-001` exist).
   - `Get help with this order` button (guarded safely until `CUS-SUPPORT-001` exists).

### Batch 4 — Screen, Route Registration & Integration Wiring
1. Create `frontend/apps/customer/src/features/orders/screens/OrderDetailScreen.tsx` & `frontend/apps/customer/src/app/orders/[orderId].tsx`:
   - Handle invalid/missing `orderId`, unauthenticated guest gate, loading state, `403`/`404`/error (`LahmErrorState` + Retry), offline warning `LahmBanner` keeping cached data, pending fulfilment proposal banner (`CUS-ORDER-003` guard), and safe downstream guards (`Track`, `Help`, `Return/Issue`).
2. Update `frontend/apps/customer/src/app/_layout.tsx` to register `<Stack.Screen name="orders/[orderId]" />`.
3. Update `frontend/apps/customer/src/features/orders/screens/MyOrdersScreen.tsx`:
   - Update `handleOpenOrder` to `router.push({ pathname: '/orders/[orderId]', params: { orderId: order.id } })` and remove temporary `SelectedOrderGuardNotice` banner state.
4. Update `frontend/apps/customer/src/features/orders/hooks/useOrderPlacementResult.ts`:
   - Update `viewOrder` to read `placedOrder?.orderId`, clear transient result store (`clearOrderResult()`), and `router.replace({ pathname: '/orders/[orderId]', params: { orderId: placedOrder.orderId } })` (falling back safely to `openOrdersTab` if `orderId` missing).

---

## Verification Checklist

1. Run `npx tsc --noEmit` in `frontend/apps/customer` — **0 errors**.
2. Run ESLint in `frontend/apps/customer` — **0 errors**.
3. Verify visually (Light & Dark Botanical) against `lahm_order_details_timeline.html`:
   - Header (`Order #ref`, timestamp, status pill)
   - Chosen Status/Progress section (SRS Option A vs Stitch Option B)
   - Delivery info + post-pickup Delivery OTP rule + conditional `Track` button
   - Outlet card + Ordered items with `expo-image` thumbnails + Itemised Payment Summary
   - Conditional `Cancel order` (pre-acceptance only), `Report issue/return` (delivered only), `Get help with this order`
   - Zero prototype `"Preview lifecycle state"` switcher, zero receipt download, zero reorder.
4. Report changed files, exact command results, backend contract dependencies, and how SRS conflicts were resolved.
