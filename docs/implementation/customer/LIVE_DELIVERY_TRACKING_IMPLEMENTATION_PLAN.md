# Lahm Customer App — Live Delivery Tracking Screen (`CUS-TRACK-001`) Implementation Plan

> **Planning-Only Deliverable:** No application source files or Stitch designs were modified during this analysis.
> **Scope:** Customer App (`frontend/apps/customer`) — Live Delivery Tracking Screen (`CUS-TRACK-001`) at pushed route `src/app/track/[orderId].tsx`.

---

## Plain-English Overview (For Product Owner)

When an order has a delivery partner assigned or is out for delivery, tapping **Track** opens the **Live Delivery Tracking** screen:

1. **Header (`Track #LHM-4821`):** Shows a back button, monospace order code, outlet name, current status pill (`Partner assigned`, `Out for delivery`, `Arriving soon`, `Delayed`, or `Delivered`), and a manual **Refresh (`↻`)** button to force a live resync anytime.
2. **Conditional Alert Banner:** Appears cleanly only when live location updates pause (`Stale / Offline`) or when the backend marks the delivery **Delayed**, giving a clear **Refresh** or **Get help** action.
3. **Map Slot (`300px` top canvas):** Because the third-party map SDK (Google Maps / Mapbox) is still pending provider approval in `API Design §8`, the screen builds a **provider-neutral `TrackingMapSlot`** that preserves Stitch's exact live freshness pill (`Updated 12s ago`, `Waiting for location`, `Last seen Xm ago · Stale`), destination address chip, and pre-pickup notice (`Partner assigned. Live map pin will appear once location sharing starts.`) — without drawing a fake street map or faking GPS movement.
4. **Delivery Progress & Estimate Card:** Shows stage headline, subtext (e.g., partner heading to merchant vs picked up and en route), backend-supplied arrival window tagged **`(estimate)`** (hidden before pickup and after delivery), and Stitch's 4-segment progress bar (**Assigned → Picked up → On the way → Delivered**).
5. **Assigned Delivery Partner Card:** Displays partner initials & name (`"Verified delivery partner"`) and an active **Call** button (`tel:` link only while delivery is active and a backend contact number is supplied; hidden after delivery).
6. **Order Summary Footer Card:** Shows outlet name, item count, total, payment method, and **Order details >** link back to `CUS-ORDER-002`.

All 7 Stitch preview states (`Live`, `Assigned`, `Updating`, `Stale / Offline`, `Approaching`, `Delivered`, `Delayed`) are driven strictly by real backend tracking state and device connectivity — the prototype **"Preview tracking state"** chip bar is strictly excluded from production.

---

## Product-Owner Architecture Summary

| Decision Area | Planned Design | Why It Matters |
| :--- | :--- | :--- |
| **Route Path (`track/[orderId]`)** | Mounts at `src/app/track/[orderId].tsx` (registered in `src/app/_layout.tsx`). | Avoids Expo Router path collisions with sibling dynamic route `src/app/orders/[orderId].tsx` (`CUS-ORDER-002`). |
| **Provider-Neutral Map Slot (`TrackingMapSlot`)** | Mirrors existing `LocationMapSlot` pattern: renders Stitch's `300px` map frame, freshness pill, address chip, no-GPS/stale overlays, and coordinates behind a swappable map-renderer prop until a map vendor is chosen (`API Design §8`). | Prevents adding an unapproved paid maps dependency or drawing a fake hardcoded street grid while making Google Maps/Mapbox drop-in trivial later. |
| **Authoritative REST + Foreground Polling (+ WS-Ready)** | Polls `GET /api/v1/customer/orders/{orderId}` (with live tracking projection) every ~8s ONLY while order is active, online, and `AppState === 'active'`; exposes manual resync (`↻`) and AppState foreground resync; optional WebSocket invalidation adapter ready for `delivery.location.updated` / `delivery.assignment.changed`. | Meets `CUS-IMP-026` & SRS reliability rules (REST is authoritative; terminal states & backgrounding stop polling immediately). |
| **SRS Pre-Pickup & Privacy Safeguards** | Before pickup (`ASSIGNED`), hides ETA & customer-bound map route so UI never implies the order is already on the way to the customer; on reassignment, immediately replaces previous partner name/phone; `Call` appears only on Tracking (`CUS-F08` Entry 032) and disappears after delivery. | Strictly enforces SRS privacy, pre-pickup truth, and reassignment accuracy rules. |
| **No Prototype Chrome** | Excludes Stitch HTML's bottom `"Preview tracking state"` chip bar completely. | Production UI only reflects genuine server & network states. |

---

## Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    Detail["Order Details\n(CUS-ORDER-002)"] -->|"router.push /track/[orderId]"| TrackScreen["Live Delivery Tracking\n(/track/[orderId] | CUS-TRACK-001)"]
    TrackScreen --> Hook["useDeliveryTracking(orderId)\n(TanStack Query + AppState Poll + Resync)"]
    Hook -->|"Authoritative Read"| Service["orders.service.ts\nGET /api/v1/customer/orders/{orderId}"]
    Service --> Backend["Lahm Backend\n(Delivery Status + Partner + Last GPS + ETA)"]
    Hook -->|"Real-Time Signal (Optional WS)"| WS["Future WebSocket Invalidator\n(delivery.location.updated)"]
    TrackScreen --> MapSlot["TrackingMapSlot\n(Provider-Neutral Frame + Overlays)"]
    TrackScreen -->|"Call (tel:)"| Dialer["Native Phone Dialer"]
    TrackScreen -->|"Order details >"| DetailGuard["/orders/[orderId] (Guarded Until Built)"]
```

## Tracking Lifecycle & State Diagram

```mermaid
stateDiagram-v2
    [*] --> Loading: Open /track/[orderId]
    Loading --> ErrorState: Failed / 403 / 404 (Retry)
    Loading --> AssignedPrePickup: ASSIGNED (No Customer-Bound Route / No ETA)

    AssignedPrePickup --> OutForDelivery: Partner Picks Up Order
    OutForDelivery --> LiveActive: Fresh GPS + ETA (estimate)
    LiveActive --> Approaching: Backend marks APPROACHING
    LiveActive --> Delayed: Backend sets isDelayed + delayMessage
    LiveActive --> StaleOrOffline: GPS Stale (>90s) or Network Offline
    StaleOrOffline --> LiveActive: Resync / Reconnect Success

    Approaching --> Delivered: OTP Verified & Delivered (Stop Polling + Hide Call)
    LiveActive --> Delivered: OTP Verified & Delivered
```

---

## 1. Scope & Objectives

Implement **Live Delivery Tracking (`CUS-TRACK-001`)** in `frontend/apps/customer`:
- Add pushed route `src/app/track/[orderId].tsx` registered in `src/app/_layout.tsx`.
- Extend `src/features/orders/` with delivery tracking types, `orders.service.ts` tracking read/normalization (reusing existing Bearer-token wired `customerOrdersApiClient`), AppState-aware active polling + manual resync (`useDeliveryTracking`), provider-neutral `TrackingMapSlot`, and Stitch-faithful UI cards.
- Strictly enforce all SRS pre-pickup, post-pickup, stale/offline, delay, partner reassignment, and stop-condition rules without adding unapproved map SDK dependencies or fake street SVGs.

---

## 2. Repository Findings

1. **Dependencies (`frontend/apps/customer/package.json`):**
   - `react-native-maps` / `@rnmapbox/maps` are **NOT** installed (`API Design §8` marks Maps/Routing provider unresolved).
   - `LocationMapSlot.tsx` (`src/features/location/components/LocationMapSlot.tsx`) establishes the exact repo precedent: a clean `surfaceContainerLow` + `outlineVariant` map slot framing coordinates, status pill, and provider-pending caption without drawing fake vector streets.
2. **Existing Orders Infrastructure (`frontend/apps/customer/src/features/orders/`):**
   - `orders.service.ts` is already wired to `tokenStorage.service.ts` (`setOrdersAccessTokenProvider`).
   - `useMyOrders.ts` defines `ordersQueryKeys` (`all`, `list`).
   - `src/app/orders/[orderId].tsx` (`CUS-ORDER-002`) is planned but **not yet created** in `src/app/` (so linking back via `"Order details >"` needs a safe guard until `CUS-ORDER-002` lands).
3. **Reusable Shared UI (`@lahm/ui` & `@lahm/tokens`):**
   - `LahmStatusPill` (`info`, `warning`, `success`, `neutral`, `error`), `LahmBanner`, `LahmErrorState`, `LahmEmptyState`, `LahmText` (`headlineSm`, `titleMd`, `bodyMd`, `bodySm`, `labelSm`, `monoMd`, `tabularNums`), `useLahmTheme()`.

---

## 3. Stitch Project & Screen References

| Field | Value |
| :--- | :--- |
| **Stitch Project Name & ID** | `Lahm` (`6200892111371167617`) |
| **Stitch Screen Name** | `Lahm — Live Delivery Tracking` (`CUS-TRACK-001`) |
| **Canvas Size** | `390 × 884` (`MOBILE`, `DESIGN`) |
| **Local Design HTML Inspected** | `design_phase_outputs/ui_designs/customer/lahm_live_delivery_tracking.html` (lines 1–675, full) |
| **Uploaded Screenshot Inspected** | `media_1798263510841_6908ec51.png` |
| **Stitch MCP Status** | **Unavailable in current session (`server name StitchMCP not found`).** Visual inspection relied on complete local HTML `lahm_live_delivery_tracking.html` and uploaded screenshot per Stitch MCP §6. |

---

## 4. Relevant Product Requirements & Discrepancies

### Confirmed Requirements
- **SRS `BISMILLAHIR RAHMANIR RAHEEM` lines 3035–3042:**
  - Before pickup (`ASSIGNED`): show that a Delivery Partner is assigned and travelling to the merchant; **must NOT imply the order is already travelling to the customer before pickup**.
  - After pickup (`PICKED_UP` / `OUT_FOR_DELIVERY`): display partner's live location and **estimated** arrival time (`(estimate)` — never guaranteed).
- **SRS `CUS-F08` Entry 032, 039, 040 & lines 3180–3183:**
  - Partner contact (`Call`) is displayed on **Order Tracking** (`CUS-TRACK-001`), never retained after reassignment (must immediately show the newly assigned partner), and hidden when delivery is completed/cancelled.
  - GPS staleness alone must never trigger client-side reassignment guesses; display honest stale/last-seen notice.
- **Customer Master Plan & Backlog `CUS-IMP-026`:**
  - Only valid server transitions shown; active polling + foreground/reconnect REST resynchronization; clear stop conditions when terminal (`DELIVERED` / `CANCELLED` / unassignable) or backgrounded; honest fallback when partner/map data is unavailable.

### Conflicts & Resolutions

| # | Conflict / Gap | Resolution |
| :---: | :--- | :--- |
| **1** | **Fake SVG Chennai Street Map in Stitch HTML:** Stitch HTML draws a static `<svg>` street grid (`Sardar Patel Rd`, `2nd Main Rd`) and CSS `%` pins (`left: 101px; top: 175px`). | **Mandatory Alignment with `LocationMapSlot` & `AGENTS.md §16`:** Do **not** render a fake static SVG map or fake moving pins. Build `TrackingMapSlot` with Stitch's `300px` frame, top-left freshness pill, no-GPS/pre-pickup overlay, bottom destination address chip, and formatted live partner/destination coordinates + route-pending notice behind a clean swappable `MapAdapter` interface ready for `react-native-maps` once provider is approved. |
| **2** | **Tracking Endpoint Contract (`API Design §5.2`):** API Design lists `GET /customer/orders/{orderId}` (order details/tracking) and WebSocket event `delivery.location.updated` (`§7.3`), without a separate `/customer/orders/{orderId}/tracking` REST path. | Read authoritative tracking snapshot from `GET /api/v1/customer/orders/{orderId}` (supporting tracking sub-object fields when returned, or dedicated tracking query endpoint if backend adds `/tracking`). Document exact required fields cleanly in Section 8. |
| **3** | **Prototype `"Preview tracking state"` Chip Bar:** Stitch HTML renders 7 interactive preview chips at the bottom. | **Mandatory Exclusion:** Never render preview chips in production. All 7 visual stages (`assigned`, `live`, `updating`, `stale`, `approaching`, `delivered`, `delayed`) derive purely from live server status + GPS freshness + connectivity. |
| **4** | **Partner Direct Phone Privacy:** Stitch shows a `Call` button; `API Design` leaves masked telephony vs direct phone open. | Enable `Call` (`Linking.openURL('tel:...')`) ONLY when backend supplies `partner.contactPhone` (or masked bridge number) while delivery is active (`allowContact`); omit or disable cleanly if omitted by backend privacy policy. |

---

## 5. Screen Structure

1. **Sticky Header (`TrackingHeader`):**
   - `colors.surface`, bottom border `layout.hairlineWidth` `colors.outlineVariant`, horizontal padding `16px`, vertical padding `10px`.
   - Left: `44×44` circular back button (`colors.surfaceContainerLow`, `arrow-back` `22px`) + Title `Track ` (`headlineSm`) + `{orderReference}` (`monoMd`, `tabularNums`) + subtitle `{outletName}` (`bodySm`, `onSurfaceVariant`).
   - Right: `<LahmStatusPill tone={...} label={...} />` + circular `36×36` (min 44dp hitSlop) refresh icon button (`refresh-outline`, spinning/disabled while manual resync in flight, `accessibilityLabel="Refresh tracking state"`).
2. **Conditional Alert Banner (`LahmBanner` / Notice):**
   - Shown ONLY when:
     - **Offline or Stale GPS:** `warning` banner (`"Location temporarily unavailable"` — `"Live updates paused. Showing last known position; exact location may differ."`) with **`Refresh`** action button.
     - **Delayed:** `warning` banner (`"Delivery delayed"` — backend `delayMessage`) with **`Get help`** action button (guarded toward `CUS-SUPPORT-001`).
3. **Scrollable Body (`ScrollView` with `RefreshControl`, `padding: 16`, `gap: 16`):**
   - **Map Canvas (`TrackingMapSlot`):** `height: 300`, `borderRadius: radii.md` (`12`), `backgroundColor: colors.surfaceContainerLow`, `borderWidth: 1`, `borderColor: colors.outlineVariant`:
     - Top-left floating pill (`surface` + `outlineVariant` 1px border): status icon (`radio`/`sync`/`time`/`checkmark-circle`/`locate`) + freshness copy (`"Updated Xs ago"`, `"Updating location..."`, `"Waiting for location"`, `"Last seen Xm ago · Stale"`, or `"Delivered at ..."`).
     - Center provider-neutral status view:
       - If pre-pickup (`ASSIGNED`): shows outlet -> delivery stage summary + Stitch's bottom overlay (`"Partner assigned. Live map pin will appear once location sharing starts."`).
       - If picked up with live coordinates (`partnerLocation !== null`): displays partner pin summary, formatted `monoMd` coordinates / distance indicator (or mounts approved map renderer when configured), without fake SVG streets.
     - Bottom-left destination address chip (`location-sharp` + truncated delivery address snapshot).
   - **Delivery Progress & Estimate Card (`TrackingProgressCard`):**
     - `colors.surfaceContainerLow`, `radii.md`, `padding: 14`, `gap: 12`.
     - Stage headline (`titleMd`, e.g., `"Partner assigned"`, `"Out for delivery"`, `"Partner approaching"`, `"Delivery delayed"`, `"Order delivered"`) + descriptive subtext (server-driven, pre-pickup explicitly states travelling to outlet).
     - Conditional ETA Box (`colors.surface`, `outlineVariant` 1px border, `radii.default`, `paddingHorizontal: 12`, `paddingVertical: 8`): rendered **ONLY after pickup and before delivery when backend `etaWindowText` is present** (`schedule` icon + `"Estimated arrival"` + `{etaWindowText}` `tabularNums` + `"(estimate)"`).
     - 4-Step Horizontal Segment Bar (`grid` 4 columns, `gap: 6`): **`Assigned`** | **`Picked up`** | **`On the way`** | **`Delivered`** (`6px` tall pill bars in `colors.primary` for reached/current vs `colors.surfaceContainerHigh` for upcoming, label highlighted `primaryHover`/`primary` for active step).
   - **Delivery Partner Card (`TrackingPartnerCard`):**
     - Rendered when `partner !== null`. `colors.surfaceContainerLow`, `radii.md`, `padding: 14`.
     - Left: `44×44` circular avatar (`colors.surface`, `outlineVariant` border) showing partner initials (e.g., `IK`) + Partner name (`titleMd`, `numberOfLines={1}`) + `"Verified delivery partner"` (`bodySm`, `onSurfaceVariant`).
     - Right: `"Call"` button (`colors.surface`, `outlineVariant` 1px border, `call-outline`, `minHeight: 40` / `>= 44dp` hitSlop) shown **ONLY while active & `partner.contactPhone` is supplied** (hidden when Delivered/Cancelled).
   - **Order Summary Access Card (`TrackingOrderFooterCard`):**
     - `colors.surface`, `outlineVariant` 1px border, `radii.md`, `padding: 14`:
       - Left: `{outletName}` (`titleMd`) + `"{itemCount} • {formatInrPrice(grandTotal)} • {paymentMethod}"` (`bodySm`, `tabularNums`).
       - Right: `"Order details"` + `chevron-forward` (`primaryHover` / `primary`) -> navigates to `/orders/[orderId]` (guarded cleanly if `CUS-ORDER-002` route isn't mounted yet).

---

## 6. Component Architecture & File Plan

| File Path | Action | Responsibility |
| :--- | :--- | :--- |
| `frontend/apps/customer/src/features/orders/types/tracking.types.ts` | Create | Strict TS contracts: `DeliveryTrackingSnapshot`, `TrackingVisualStage` (`'assigned' \| 'live' \| 'updating' \| 'stale' \| 'approaching' \| 'delivered' \| 'delayed' \| 'cancelled'`), `TrackingCoordinates`, `TrackingPartnerInfo`, `deriveTrackingVisualState(...)`, `formatRelativeAge(...)`. |
| `frontend/apps/customer/src/features/orders/services/orders.service.ts` | Modify | Add `fetchDeliveryTracking(orderId)` (calls `GET /api/v1/customer/orders/{orderId}` and extracts authoritative tracking snapshot, delivery coordinates, ETA, delay flags, partner info, and order summary) reusing `customerOrdersApiClient` & `hasOrdersAccessToken`. |
| `frontend/apps/customer/src/features/orders/hooks/useMyOrders.ts` | Modify | Add `tracking: (orderId: string) => [...ordersQueryKeys.all, 'tracking', orderId] as const` inside `ordersQueryKeys`. |
| `frontend/apps/customer/src/features/orders/hooks/useDeliveryTracking.ts` | Create | Manages `useQuery`, `AppState`-aware ~8s foreground polling while active (`!isTerminal && !isOffline && appState === 'active'`), 1s lightweight ticker ONLY to format relative age cleanly (`"Updated 12s ago"`) without extra API calls, stale detection (`> 90s` or backend flag), manual resync, safe `tel:` calling, and `401` session cleanup. |
| `frontend/apps/customer/src/features/orders/components/TrackingHeader.tsx` | Create | Sticky header with back arrow, `Track #ref`, outlet subtitle, `LahmStatusPill`, and manual `Refresh` button. |
| `frontend/apps/customer/src/features/orders/components/TrackingMapSlot.tsx` | Create | `300px` provider-neutral map canvas with top freshness pill, pre-pickup/no-GPS overlay, live partner coordinate summary (and clean `renderMap` adapter hook for future Google Maps/Mapbox), stale tinting, and destination chip. |
| `frontend/apps/customer/src/features/orders/components/TrackingProgressCard.tsx` | Create | Status heading/subtext, post-pickup-only `(estimate)` ETA box, and 4-segment `Assigned / Picked up / On the way / Delivered` progress bar. |
| `frontend/apps/customer/src/features/orders/components/TrackingPartnerCard.tsx` | Create | Initials avatar + partner name + active-only `Call` button. |
| `frontend/apps/customer/src/features/orders/components/TrackingOrderFooterCard.tsx` | Create | Compact outlet + item/total/payment summary with `"Order details >"` navigation link. |
| `frontend/apps/customer/src/features/orders/screens/LiveDeliveryTrackingScreen.tsx` | Create | Orchestrates loading, error/403/404 (`LahmErrorState`), no-partner/cancelled fallback (`LahmEmptyState`), conditional stale/delay `LahmBanner`, scroll content with `RefreshControl`, and `Order details` guard. |
| `frontend/apps/customer/src/app/track/[orderId].tsx` | Create | Dynamic Expo Router screen passing `orderId` to `<LiveDeliveryTrackingScreen orderId={orderId} />`. |
| `frontend/apps/customer/src/app/_layout.tsx` | Modify | Register `<Stack.Screen name="track/[orderId]" />`. |

*(Cross-screen note: Once `CUS-ORDER-002` `OrderDetailScreen` / `DeliveryInfoSection` exists, wire its `"Track"` button to `router.push({ pathname: '/track/[orderId]', params: { orderId } })`.)*

---

## 7. Design-System & Theme Compliance

- Semantic colors exclusively from `useLahmTheme()`: `surface`, `surfaceContainerLow`, `surfaceContainer`, `surfaceContainerHigh`, `outlineVariant`, `onSurface`, `onSurfaceVariant`, `primary`, `primaryHover`, `onPrimary`, `info`, `warning`, `success`, `error`.
- Typography: `headlineSm` (`Track`), `monoMd` (`#LHM-*`, coordinates with `tabularNums`), `titleMd` (headings, partner initials/name), `bodySm` (subtitles, ETA disclaimer, address chip), `labelSm` (pills, segment labels, CTA labels, `tabularNums` ETA range).
- Zero hardcoded colors, Light & Dark Botanical ready.

---

## 8. Backend & Data Integration Contracts

| Source | Endpoint / Channel | Required Authoritative Payload Fields |
| :--- | :--- | :--- |
| **Order & Tracking Snapshot** | `GET /api/v1/customer/orders/{orderId}` (Bearer JWT, customer ownership validated) | `id`, `orderNumber`, `orderStatus`, `outlet: { id, name }`, `deliveryAddressSnapshot: { label, formattedAddress, latitude, longitude }`, `itemCount`, `grandTotal`, `paymentMethod`, `deliveredAt?`, `pickedUpAt?`, `isDelayed`, `delayMessage?`, `etaWindowText?` (post-pickup only), `delivery: { status, partner: { id, displayName, initials?, contactPhone? } \| null, partnerLocation?: { latitude, longitude, updatedAt, isStale? } \| null }`. |
| **Real-Time Signal (Future)** | WebSocket event `delivery.location.updated` & `delivery.assignment.changed` | Treated strictly as an invalidation/resync trigger calling `queryClient.invalidateQueries(ordersQueryKeys.tracking(orderId))`, never replacing REST authority. |
| **Stop Conditions** | Client + Server status | Polling stops immediately on `DELIVERED`, `COMPLETED`, `CANCELLED*`, `FAILED`, `!isAuthenticated`, `isOffline`, or `AppState !== 'active'`. |

---

## 9. Interaction & Navigation Behavior

- **Back (`←`):** `router.canGoBack() ? router.back() : router.replace('/(tabs)/orders')`.
- **Manual Refresh (`↻`) & Pull-to-Refresh & Banner `Refresh`:** Refetches tracking query if online; shows honest offline notice if offline.
- **Banner `Get help` (Delayed):** Safely guarded toward `CUS-SUPPORT-001` (shows non-crashing info banner if Support screen is not built yet).
- **Partner `Call`:** Opens `Linking.openURL('tel:' + sanitizedPhone)` after checking `Linking.canOpenURL`; handles failure cleanly with an alert/banner without leaking internal error details.
- **`Order details >`:** Navigates to `/orders/[orderId]` if mounted (`OrderDetailScreen` exists), or shows a non-crashing inline notice if `CUS-ORDER-002` hasn't been created yet.

---

## 10. Application States Matrix

- **Unauthenticated / `401`:** Stop polling, `clearAuthTokens()`, offer Sign In (`/auth/phone?context=account`).
- **Initial Loading:** Calm centered `ActivityIndicator` + `"Loading live tracking..."`.
- **Error (`403`/`404`/Server Error):** `LahmErrorState` when uncached, or non-destructive error `LahmBanner` keeping last valid tracking snapshot visible.
- **No Partner Assigned Yet / Pre-Tracking Stage (`PLACED` / `PREPARING` / `READY`):** Honest status card explaining the outlet is still preparing the order and tracking begins once a partner is assigned, with link to `Order details`.
- **All 7 Stitch States Derived Dynamically:**
  1. `assigned` (pre-pickup: no customer-bound route, no ETA, `Waiting for location` pill + no-GPS overlay)
  2. `live` (picked up, fresh GPS `< 90s`, `(estimate)` ETA, active step `On the way`, active `Call`)
  3. `updating` (manual refresh / background refetch in flight, `"Updating location..."` pill)
  4. `stale` (`isOffline` OR GPS age `> 90s` OR backend `isStale`: warning pill `"Last seen Xm ago · Stale"` + warning banner)
  5. `approaching` (backend `ARRIVING_SOON` / `APPROACHING`: `Arriving soon` primary pill, updated subtext + COD reminder when `COD`)
  6. `delivered` (`DELIVERED` / `COMPLETED`: `Delivered` pill, `"Delivered at ..."` pill, step 4 filled, ETA hidden, `Call` hidden, polling stopped)
  7. `delayed` (`isDelayed === true`: `Delayed` warning pill + delay `LahmBanner` with `Get help`)

---

## 11. Accessibility & Performance

- `accessibilityRole="header"` on `Track #ref` and section card titles (`Delivery partner`, `Order summary`).
- `accessibilityLiveRegion="polite"` on stage headline, freshness timestamp pill, and delay/stale alert banner.
- All interactive buttons (`←`, `↻`, `Call`, `Order details >`, banner actions) maintain `>= 44–48dp` target / hitSlop.
- Clean timer cleanup on unmount and `AppState` blur so zero timers/pollers leak in background.

---

## 12. Implementation Sequence

1. **Batch 1 — Tracking Types & Service (`tracking.types.ts`, `orders.service.ts`, `useMyOrders.ts`):** Define strict contracts, stale/stage classifier, `fetchDeliveryTracking`, and `ordersQueryKeys.tracking`.
2. **Batch 2 — Polling & Resync Hook (`useDeliveryTracking.ts`):** Implement `useQuery`, AppState-gated active polling, 1s age label ticker, `401` cleanup, manual resync, and `tel:` call helper.
3. **Batch 3 — Tracking UI Components (`TrackingHeader`, `TrackingMapSlot`, `TrackingProgressCard`, `TrackingPartnerCard`, `TrackingOrderFooterCard`):** Implement Light & Dark Botanical components using `@lahm/ui` & `@lahm/tokens`.
4. **Batch 4 — Screen, Route Registration & Verification (`LiveDeliveryTrackingScreen.tsx`, `app/track/[orderId].tsx`, `app/_layout.tsx`):** Assemble all states, guard unbuilt Order Details/Support links safely, run `tsc --noEmit` + ESLint + Light/Dark Stitch comparison.

---

## 13. Testing Strategy

1. **Unit & Hook Scenarios:**
   - Pre-pickup (`ASSIGNED`) hides ETA and customer-bound route (`showNoGpsOverlay = true`, `eta = null`).
   - Reassignment replaces old partner name/initials/contact cleanly without stale retention.
   - Stale GPS (`> 90s` or `isOffline`) transitions to `stale` state with warning banner without dropping last known data.
   - Terminal states (`DELIVERED`, `CANCELLED`) stop polling (`refetchInterval = false`) and hide `Call`.
2. **Workspace Validation:** `npx tsc --noEmit` and ESLint inside `frontend/apps/customer`.

---

## 14. Acceptance Criteria

1. `/track/[orderId]` renders all 7 lifecycle/connectivity states dynamically in Light and Dark themes without any prototype preview chip bar or hardcoded `#LHM-4821` data.
2. `TrackingMapSlot` faithfully preserves Stitch's visual chrome and overlays without fake vector street grids or unapproved map dependencies, cleanly abstracting future Google Maps / Mapbox integration.
3. Pre-pickup strictly indicates partner is heading to outlet (never implies order is travelling to customer) and hides ETA until pickup.
4. Partner reassignment immediately updates partner info; `Call` hides after delivery; terminal states and backgrounding stop polling cleanly.
5. TypeScript (`tsc --noEmit`) and ESLint pass with zero errors and zero `any`.

---

## 15. Risks & Unresolved Questions

1. **Map SDK Provider Selection (`API Design §8`):** Maps/geocoding/routing vendor remains TBD; `TrackingMapSlot` leaves a clean adapter boundary until Product Owner selects a provider.
2. **Tracking Read Contract (`GET /customer/orders/{orderId}` vs Dedicated `/tracking`):** Confirm whether `GET /api/v1/customer/orders/{orderId}` returns live `partnerLocation`, `etaWindowText`, `isDelayed`, `delayMessage`, and `partner.contactPhone`, or whether backend will expose `/api/v1/customer/orders/{orderId}/tracking`.
3. **Partner Call Privacy Model:** Confirm whether `contactPhone` returned to Customer App is a masked proxy bridge or direct number, and exact expiry after delivery.

---

## 16. Dependencies Requiring Approval

1. **Provider-Neutral `TrackingMapSlot` Until Map Vendor Approval:** Confirm using the `LocationMapSlot`-consistent provider-neutral canvas (preserving Stitch pills, chips, overlays, and live coordinates) rather than adding an unapproved maps SDK or fake street SVG.
2. **Partner `Call` Masked Number vs Direct Number & WebSocket Deferral:** Confirm REST foreground polling (~8s) as initial transport with WebSocket adapter hook ready, and confirm backend provides authorized partner contact string.
