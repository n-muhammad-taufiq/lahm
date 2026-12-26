# Execution Agent Prompt — Lahm Customer App: Live Delivery Tracking Screen (`CUS-TRACK-001`)

You are the **UI Execution Agent** for **Project Lahm**. Implement the **Live Delivery Tracking Screen (`CUS-TRACK-001`)** in `frontend/apps/customer` at pushed route `src/app/track/[orderId].tsx`, strictly following:
- `docs/implementation/customer/LIVE_DELIVERY_TRACKING_IMPLEMENTATION_PLAN.md`
- `design_phase_outputs/ui_designs/customer/lahm_live_delivery_tracking.html`
- `AGENTS.md`, `@lahm/tokens`, and `@lahm/ui`

---

## Mandatory Design & Engineering Rules

1. **Stitch & MCP Check:**
   - Project: `Lahm` (`6200892111371167617`) | Screen: `Lahm — Live Delivery Tracking` (`CUS-TRACK-001`)
   - Inspect Stitch MCP once if mounted; otherwise use `design_phase_outputs/ui_designs/customer/lahm_live_delivery_tracking.html` without modifying Stitch.
2. **NO Fake SVG Street Map & NO Unapproved Map Dependencies:**
   - Do **NOT** install `react-native-maps` / Mapbox / Google Maps (provider is still TBD in `API Design §8`) and do **NOT** draw Stitch's hardcoded `<svg>` Chennai street grid or hardcoded pixel coordinates.
   - Implement `TrackingMapSlot.tsx` following the repo's established `LocationMapSlot.tsx` pattern (`300px` `surfaceContainerLow` frame with `outlineVariant` border, top-left freshness pill, pre-pickup/no-GPS overlay, live partner coordinate summary / future `renderMap` adapter prop, and bottom-left destination address chip).
3. **NO Prototype Switcher & NO Hardcoded Orders:**
   - **DO NOT** render Stitch's bottom `"Preview tracking state"` chip bar (`Live | Assigned | Updating | Stale / Offline | Approaching | Delivered | Delayed`).
   - Never hardcode `#LHM-4821`, `Imran K.`, `Cedar & Hearth · Adyar`, `₹380`, or static ETAs.
4. **SRS Pre-Pickup, Reassignment, Estimate & Stop-Condition Rules:**
   - Pre-pickup (`ASSIGNED`): state clearly partner is heading to the outlet to collect the order; do NOT imply order is on the way to the customer, hide customer-bound route, and hide ETA.
   - Post-pickup (`PICKED_UP` / `OUT_FOR_DELIVERY` / `APPROACHING`): display backend ETA strictly marked `(estimate)`.
   - Reassignment: render partner solely from latest authoritative response so any reassignment updates name/initials/contact immediately.
   - Terminal states (`DELIVERED` / `CANCELLED`): stop polling, hide `Call`, hide ETA.
5. **Strict TypeScript (`any` forbidden), Light & Dark Botanical themes via `useLahmTheme()`, preserve unrelated git changes.**

---

## Implementation Sequence

### Batch 1 — Types, `orders.service.ts` Tracking Reader & Query Keys
1. Create `frontend/apps/customer/src/features/orders/types/tracking.types.ts`:
   - `TrackingVisualStage = 'assigned' | 'live' | 'updating' | 'stale' | 'approaching' | 'delivered' | 'delayed' | 'cancelled' | 'pre_dispatch'`
   - `TrackingCoordinates = { latitude: number; longitude: number }`
   - `TrackingPartnerInfo = { id: string; displayName: string; initials: string; contactPhone: string | null }`
   - `DeliveryTrackingSnapshot`: `{ orderId, orderNumber, outletId, outletName, itemCount, grandTotal, paymentMethod, orderStatus, deliveryStatus, pickedUpAt, deliveredAt, etaWindowText, isDelayed, delayMessage, destinationLabel, destinationFormattedAddress, destinationCoordinates, partner, partnerLocation: { coordinates, updatedAt, isStale } | null }`.
   - Implement pure helpers: `deriveTrackingVisualState({ snapshot, isOffline, isFetching, nowMs })`, `formatRelativeAge(iso, nowMs)`, `computeInitials(name)`.
2. Update `frontend/apps/customer/src/features/orders/services/orders.service.ts`:
   - Reuse existing `customerOrdersApiClient` & `hasOrdersAccessToken()` (already wired in `tokenStorage.service.ts`).
   - Add `fetchDeliveryTracking(orderId: string): Promise<DeliveryTrackingSnapshot>` calling `GET /api/v1/customer/orders/${encodeURIComponent(orderId)}` with defensive unknown->typed parsing (supporting nested `delivery` object or flat tracking fields).
3. Update `frontend/apps/customer/src/features/orders/hooks/useMyOrders.ts`:
   - Extend `ordersQueryKeys` with `tracking: (orderId: string) => [...ordersQueryKeys.all, 'tracking', orderId] as const`.

### Batch 2 — Active Polling & Resync Hook (`useDeliveryTracking.ts`)
Create `frontend/apps/customer/src/features/orders/hooks/useDeliveryTracking.ts`:
- Read `isAuthenticated`, `isOffline` from `useCustomerHomeStore`.
- Subscribe to React Native `AppState` (`isAppActive`).
- `useQuery` (`ordersQueryKeys.tracking(orderId)`):
  - Enabled only when `orderId.trim().length > 0 && isOrdersBackendConfigured() && isAuthenticated && hasOrdersAccessToken() && !isOffline`.
  - `refetchInterval`: returns `8_000` ONLY when tracking is active/ongoing (`!isTerminal && isAppActive && !isOffline`); returns `false` on terminal states or offline/background.
- Trigger lightweight `nowMs` interval (10s) ONLY while active to keep relative timestamp (`Updated 12s ago`) accurate without extra API requests.
- On `401`: stop querying and clear auth tokens via `clearAuthTokens()`.
- Provide `refresh()` (manual header `↻` + pull-to-refresh + stale banner retry), `callPartner()` (`Linking.openURL` with `canOpenURL` guard + user-safe error feedback), and `openOrderDetails()` (checks safely or routes to `/orders/[orderId]` when `CUS-ORDER-002` exists, else shows a clean inline guard banner).

### Batch 3 — Tracking UI Components
Create under `frontend/apps/customer/src/features/orders/components/`:
1. `TrackingHeader.tsx`: Sticky header with `44×44` circular back button, `Track ` (`headlineSm`) + `orderNumber` (`monoMd` `tabularNums`), outlet subtitle, `<LahmStatusPill />`, and `36×36` (min 44dp hitSlop) refresh button (`isRefreshing` feedback).
2. `TrackingMapSlot.tsx`: `300px` `surfaceContainerLow` + `outlineVariant` 1px border (`radii.md`):
   - Top-left floating pill showing freshness icon + `"Updated Xs ago"` / `"Updating location..."` / `"Waiting for location"` / `"Last seen Xm ago · Stale"` / `"Delivered at ..."`.
   - Center provider-neutral status/coordinate block (and `renderMap` optional extension prop) showing pre-pickup overlay `"Partner assigned. Live map pin will appear once location sharing starts."` when `partnerLocation === null` pre-pickup, or live formatted coordinates + partner name / `"Last known"` badge when stale.
   - Bottom-left destination address chip (`location-sharp` + formatted address).
3. `TrackingProgressCard.tsx`:
   - `surfaceContainerLow` card (`radii.md`, `padding: 14`, `gap: 12`): headline + subtext (`"Partner is heading to {outletName}..."` before pickup vs picked-up/approaching/delivered messages).
   - Conditional ETA box (ONLY post-pickup & pre-delivery when `etaWindowText` is non-null): `"Estimated arrival"`, `{etaWindowText}` (`tabularNums`), `"(estimate)"`.
   - 4-step horizontal progress bar: `Assigned` | `Picked up` | `On the way` | `Delivered` using `colors.primary` and `colors.surfaceContainerHigh`.
4. `TrackingPartnerCard.tsx`: Initials avatar (`44×44`), partner name + `"Verified delivery partner"`, and active-only `"Call"` button (`allowContact && partner.contactPhone !== null`).
5. `TrackingOrderFooterCard.tsx`: Outlined card with outlet name, `"{itemCount} • {formatInrPrice(grandTotal)} • {paymentMethod}"` (`tabularNums`), and `"Order details >"` action.

### Batch 4 — Screen, Route Registration & Cross-Screen Wiring
1. Create `frontend/apps/customer/src/features/orders/screens/LiveDeliveryTrackingScreen.tsx` & `frontend/apps/customer/src/app/track/[orderId].tsx`:
   - Handle invalid `orderId`, unauthenticated guest gate (`/auth/phone?context=account`), loading state, `LahmErrorState`, pre-assignment empty/status state, conditional stale/offline or delayed `LahmBanner`, `RefreshControl`, and safe `Get help` / `Order details` guards.
2. Update `frontend/apps/customer/src/app/_layout.tsx` to register `<Stack.Screen name="track/[orderId]" />`.
3. Note: If `src/features/orders/components/DeliveryInfoSection.tsx` (`CUS-ORDER-002`) is already present in your workspace when you execute this prompt, wire its `Track` button to `router.push({ pathname: '/track/[orderId]', params: { orderId } })`.

---

## Verification Checklist

1. Run `npx tsc --noEmit` in `frontend/apps/customer` — **0 errors**.
2. Run ESLint in `frontend/apps/customer` — **0 errors**.
3. Visually verify (Light & Dark Botanical) against `lahm_live_delivery_tracking.html`:
   - Header, conditional alert banner (`Stale/Offline` & `Delayed`), `300px` `TrackingMapSlot`, ETA `(estimate)` rule, 4-segment stepper, partner initials & active-only `Call`, and footer `Order details >` card.
   - Confirm **zero** prototype `"Preview tracking state"` chips, **zero** fake SVG street grid, and **zero** hardcoded `#LHM-4821` sample data.
4. Report modified files, exact validation output, and any backend contract gaps honestly.
