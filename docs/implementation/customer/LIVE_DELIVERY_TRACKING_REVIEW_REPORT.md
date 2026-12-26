# Lahm Customer App — Live Delivery Tracking Screen (`CUS-TRACK-001`) Independent Review Report

- **Application:** Customer App (`frontend/apps/customer`)
- **Screen:** Live Delivery Tracking (`CUS-TRACK-001` — `src/app/track/[orderId].tsx`)
- **Review Date:** 2026-12-26
- **Verdict:** **APPROVED** *(0 Critical, 0 High; 1 Medium non-blocking edge-case fix recommended, 2 Low improvements; runtime Light & Dark device screenshots and live backend API responses were not run in this static audit)*

---

## 1. Sources Verified Against

1. **Google Stitch (Read-Only MCP + Local Export + Uploaded PNG):**
   - Project `6200892111371167617` (`Lahm`)
   - Screen `projects/6200892111371167617/screens/node_2851041730186869671` (`Lahm — Live Delivery Tracking`, `390×884`, `MOBILE`, `DESIGN`)
   - Local HTML Export: `design_phase_outputs/ui_designs/customer/lahm_live_delivery_tracking.html`
   - Uploaded Stitch Canvas Screenshot: `media_1798264580868_9ae282dc.png`
2. **Approved Plan & Precedents:**
   - `docs/implementation/customer/LIVE_DELIVERY_TRACKING_IMPLEMENTATION_PLAN.md`
   - `frontend/apps/customer/src/features/location/components/LocationMapSlot.tsx`
   - `design_phase_outputs/lahm_cross_application_design_system (2).md`
   - `AGENTS.md`
3. **Inspected Implementation Files:**
   - `frontend/apps/customer/package.json`
   - `frontend/apps/customer/src/app/_layout.tsx`
   - `frontend/apps/customer/src/app/track/[orderId].tsx`
   - `frontend/apps/customer/src/features/orders/types/tracking.types.ts`
   - `frontend/apps/customer/src/features/orders/services/orders.service.ts`
   - `frontend/apps/customer/src/features/orders/hooks/useMyOrders.ts`
   - `frontend/apps/customer/src/features/orders/hooks/useDeliveryTracking.ts`
   - `frontend/apps/customer/src/features/orders/components/TrackingHeader.tsx`
   - `frontend/apps/customer/src/features/orders/components/TrackingMapSlot.tsx`
   - `frontend/apps/customer/src/features/orders/components/TrackingProgressCard.tsx`
   - `frontend/apps/customer/src/features/orders/components/TrackingPartnerCard.tsx`
   - `frontend/apps/customer/src/features/orders/components/TrackingOrderFooterCard.tsx`
   - `frontend/apps/customer/src/features/orders/screens/LiveDeliveryTrackingScreen.tsx`
   - `frontend/apps/customer/src/features/orders/screens/OrderDetailScreen.tsx` & `DeliveryInfoSection.tsx`

---

## 2. Automated Verification Results

| Check | Scope | Command | Exit / Result |
| --- | --- | --- | --- |
| TypeScript (`tsc --noEmit`) | `frontend/apps/customer` | `npm --prefix frontend/apps/customer run build` | **PASS** (`TSC_EXIT=0`, 0 errors) |
| Scoped ESLint | `track/[orderId].tsx`, `_layout.tsx`, `tracking.types.ts`, `orders.service.ts`, `useMyOrders.ts`, `useDeliveryTracking.ts`, `Tracking*.tsx`, `LiveDeliveryTrackingScreen.tsx` | `npx eslint ...` (inside `frontend/apps/customer`) | **PASS** (`SCOPED_ESLINT_EXIT=0`, 0 errors, 0 warnings) |
| Full App ESLint | Entire `frontend/apps/customer` | `npm --prefix frontend/apps/customer run lint` | **FAIL (Pre-existing unrelated)** (`LINT_EXIT=1`: 1 error in pre-existing `src/hooks/use-color-scheme.web.ts:11:5` `react-hooks/set-state-in-effect`; 0 errors in any tracking/orders files) |
| Static Pattern Audit | All 11 tracking route/hook/component/service files | `Select-String` for `#hex`, `<svg`/`Svg`, `Sardar`/`2nd Main`/`Gandhi`/`Cedar`/`Imran`/`LHM-4821`, `Preview tracking`, `any`, `@ts-ignore`, `as never`, shadows/elevation, `customer-design-tokens`, `console.log`, `TODO`/`FIXME`, inline pressed callbacks | **PASS** (Only comment match at `TrackingMapSlot.tsx:30`; 0 violations) |
| Dependency & Git Check | `frontend/apps/customer/package.json` & repo working tree | `git status --short` + `read_file` | **PASS** (`package.json` unmodified; no map SDK added; unrelated `D` deletions untouched) |

---

## 3. Audit Checklist Summary

### Visual & Layout Fidelity (Light & Dark Botanical)
- **Header (`TrackingHeader.tsx`):** Sticky top bar with `48×48` (`layout.minTouchTarget` + `hitSlop={4}`) back button, `Track #ref` (`headlineSm` + `monoMd` `tabularNums`), outlet subtitle, `LahmStatusPill`, and `36×36` (`hitSlop={4}` -> `44×44` target) circular Refresh button with `ActivityIndicator`.
- **Conditional Alerts (`LiveDeliveryTrackingScreen.tsx:280-367`):** `LahmBanner` renders for Stale/Offline (`Refresh` action), Delayed (`Get help` action), refresh errors (`Retry`), and action notices (`Dismiss`).
- **Map Frame (`TrackingMapSlot.tsx`):** `300px` high `surfaceContainerLow` + `outlineVariant` bordered container matching `LocationMapSlot.tsx` precedent. Includes top-left freshness pill (`accessibilityLiveRegion="polite"`), pre-pickup `assigned` bottom overlay, and post-pickup destination chip. Zero fake SVG grids and zero map SDK additions.
- **Progress Card (`TrackingProgressCard.tsx`):** `surfaceContainerLow` rounded card (`radii.md`) with status heading/subtext, conditional `Estimated arrival` box showing server `etaWindowText` (`tabularNums`) + literal `(estimate)`, and 4-segment bar stepper (`Assigned`, `Picked up`, `On the way`, `Delivered`).
- **Partner Card (`TrackingPartnerCard.tsx`):** `44×44` circular initials avatar, partner display name + `"Verified delivery partner"`, and active-only `Call` button (`minHeight: 40`, `hitSlop={4}`).
- **Footer Card (`TrackingOrderFooterCard.tsx`):** Outlet name, item count + `₹` total (`tabularNums`) + dynamic `COD`/`UPI` payment label, and `Order details >` button (`minHeight: 36`, `hitSlop={4}` -> `44dp` target).
- **Theme Tokens:** Zero hardcoded hexes, zero card shadows/elevation, full `useLahmTheme()` semantic token usage supporting both Light & Dark Botanical palettes.

### SRS Business Rules & Cross-Screen Wiring
- **Zero Prototype Leakage:** `"Preview tracking state"` chip bar and all Stitch placeholder strings (`#LHM-4821`, `Cedar`, `Imran K.`, `Gandhi Nagar`, `Sardar Patel Rd`) are completely absent.
- **Pre-Pickup (`ASSIGNED`):** `deriveTrackingVisualState` (`tracking.types.ts:276-310`) hides ETA (`etaWindowText: null`), disables customer-bound live route (`showCustomerRoute: false`), suppresses partner coordinates from `renderMap` (`isPrePickup ? null : partnerCoords`), and renders `"Partner is travelling to the outlet for pickup."` with pre-pickup overlay.
- **Post-Pickup ETA:** Server-supplied `etaWindowText` is rendered verbatim with literal `(estimate)` badge and never computed client-side.
- **Partner Reassignment:** Polling (`fetchDeliveryTracking`) replaces `query.data` wholesale without client-side stale merge, updating initials/name/contact immediately or hiding `TrackingPartnerCard` if `partner` becomes `null`.
- **`Call` (`tel:`) Gating:** Hidden on `DELIVERED`, `CANCELLED`, or pre-dispatch/no-phone states (`allowContact: false`).
- **Polling & Stale GPS:** `useDeliveryTracking.ts:106-123` polls every `8_000ms` only when `isAppActive && !isOffline && canQueryLive` and stops immediately on `DELIVERED`, `CANCELLED`, offline, or background `AppState`. Stale GPS (`> 90_000ms` or offline) switches to `stage: 'stale'`, raises warning banner (`Refresh`), hides ETA & customer route, and retains last known coordinates labeled `Last known position` / `Last seen ... · Stale`.
- **Cross-Screen Wiring:** `app/_layout.tsx:46` registers `track/[orderId]`. `OrderDetailScreen.tsx:139-147` navigates `/track/[orderId]`. `TrackingOrderFooterCard` navigates `/orders/[orderId]`. `Get help` surfaces `CUS-SUPPORT-001` guard banner. `401` clears tokens cleanly and invalidates `ordersQueryKeys.all`.

---

## 4. Findings

### TRACK-001 (Medium — Non-Blocking Edge Case)
- **Category:** Functional / Data Validation
- **Location:** `frontend/apps/customer/src/features/orders/services/orders.service.ts:781-786` & `frontend/apps/customer/src/features/orders/hooks/useDeliveryTracking.ts:234`
- **Issue:** `parseTrackingPartner` falls back to `maskedPhone` as `contactPhone`:
  ```ts
  const contactPhone =
    (partnerRecord ? readNullableString(partnerRecord, 'contactPhone') : null) ??
    (partnerRecord ? readNullableString(partnerRecord, 'phone') : null) ??
    (partnerRecord ? readNullableString(partnerRecord, 'maskedPhone') : null) ??
    readNullableString(raw, 'partnerContactPhone');
  ```
  `allowContact` enables the `Call` CTA whenever `contactPhone` is truthy, and `callPartner` strips non-`[\d+]` characters (`rawPhone.replace(/[^\d+]/g, '')`). If the backend omits a dialable relay/contact phone and returns only a masked display string (e.g., `"+91 •••••• 4821"` or `"+91 98*** **210"`), the `Call` button renders and attempts to open `tel:+914821`.
- **Recommended Fix:** Do not promote `maskedPhone` into `contactPhone` for `tel:` calling, and reject strings containing mask characters (`*`, `•`, `x`/`X`) before setting `contactPhone` / enabling `Call`.

### TRACK-002 (Low — Maintainability / Listener Churn)
- **Category:** Performance / Hook Lifecycle
- **Location:** `frontend/apps/customer/src/features/orders/hooks/useDeliveryTracking.ts:139-159`
- **Issue:** The `AppState.addEventListener('change', ...)` effect depends on the whole `query` object returned by `useQuery`, whose reference changes on renders/state updates, re-subscribing the `AppState` listener repeatedly during active 8s/10s ticks.
- **Recommended Fix:** Destructure `query.refetch` and read terminal state / latest snapshot via refs or narrower primitive dependencies so the `AppState` listener registers only once per `canQueryLive` change.

### TRACK-003 (Low — Defensive Status Normalization)
- **Category:** Data Parsing / Edge Case
- **Location:** `frontend/apps/customer/src/features/orders/types/tracking.types.ts:356` & `frontend/apps/customer/src/features/orders/services/orders.service.ts:889`
- **Issue:** Delay detection checks only the boolean `isDelayed` field (`readOptionalBoolean(raw, 'isDelayed') ?? false`). If a backend response communicates delay via `orderStatus: 'DELAYED'` or `deliveryStatus: 'DELAYED'` with `isDelayed` omitted, `deriveTrackingVisualState` renders `'Out for delivery'` (`'live'`) instead of `'delayed'`.
- **Recommended Fix:** Treat `normalizedOrder === 'DELAYED' || normalizedDelivery === 'DELAYED'` as delayed alongside `snapshot.isDelayed`.

---

## 5. Runtime Verification Gaps (Honest Reporting)
- **Light & Dark Botanical Device Screenshots:** Not provided in the submission; layout, contrast, font scaling, and Dark mode surfaces were verified via `@lahm/tokens` / `@lahm/ui` code inspection against `lahm_live_delivery_tracking.html` and `media_1798264580868_9ae282dc.png`, not live emulator/device renders.
- **Live Backend Contract Runtime Test:** End-to-end polling (`GET /api/v1/customer/orders/{orderId}`), 8s interval transitions, partner reassignment payloads, `tel:` dialer launch, and 401/offline runtime transitions could not be executed without a live backend server and device session.

---

## 6. Final Decision
**APPROVED** for engineering quality, design fidelity, token compliance, and SRS compliance (`0 Critical`, `0 High`, `TSC_EXIT=0`, `SCOPED_ESLINT_EXIT=0`), subject to capturing runtime Light & Dark Botanical screenshots when exercising the app against the live backend and addressing `TRACK-001` (`maskedPhone` guard) before serving masked partner phone payloads.
