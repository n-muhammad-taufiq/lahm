# Lahm Customer App — Delivery Location (`CUS-LOC-001`) Review Report

**Review Date:** 2026-12-20  
**Reviewer Role:** Independent UI Review & Quality Assurance Agent  
**Application:** Customer App (`frontend/apps/customer`)  
**Screen:** Delivery Location Selector (`CUS-LOC-001`, route `/location`)  
**Final Status:** **CHANGES REQUIRED**

---

## 1. Review Scope & Sources Inspected

| Source | Identifier / Path | Status |
| --- | --- | --- |
| **Stitch Project** | `Lahm` — Project ID: `6200892111371167617` | Verified via `StitchMCP get_screen` (read-only) |
| **Stitch Screen** | `Lahm — Delivery Location` — Screen ID: `node_11940334036696205903` (`390×884`, `MOBILE`, `DESIGN`) | Metadata verified (`screenshot: {}` on MCP) |
| **Stitch Local HTML** | `design_phase_outputs/ui_designs/customer/lahm_delivery_location.html` | Inspected in full (lines 1–563) |
| **Stitch Visual Reference** | User-uploaded screenshot `media_1797760733134_36525bce.png` | Inspected in full |
| **Implementation Plan** | `docs/implementation/customer/DELIVERY_LOCATION_IMPLEMENTATION_PLAN.md` | Inspected in full |
| **Execution Prompt** | `docs/implementation/customer/DELIVERY_LOCATION_EXECUTION_PROMPT.md` | Inspected in full |
| **API & DB Design** | `Lahm – API & Integration Design`, `Lahm – Database Design` (`customer_addresses`, `/service-areas/check`, `/customer/addresses`) | Inspected |
| **Runtime App Screenshots** | Not provided (Light / Dark) | **Unavailable — visual runtime verification incomplete** |

### Implementation Files Inspected
- `frontend/apps/customer/src/app/location.tsx`
- `frontend/apps/customer/src/features/location/screens/LocationScreen.tsx`
- `frontend/apps/customer/src/features/location/components/LocationHeader.tsx`
- `frontend/apps/customer/src/features/location/components/CurrentLocationRow.tsx`
- `frontend/apps/customer/src/features/location/components/LocationMapSlot.tsx`
- `frontend/apps/customer/src/features/location/components/SelectedAddressCard.tsx`
- `frontend/apps/customer/src/features/location/components/SavedAddressesSection.tsx`
- `frontend/apps/customer/src/features/location/hooks/useDeliveryLocation.ts`
- `frontend/apps/customer/src/features/location/hooks/useDeviceLocation.ts`
- `frontend/apps/customer/src/features/location/services/location.service.ts`
- `frontend/apps/customer/src/features/location/types/location.types.ts`
- `frontend/packages/ui/src/LahmInput/LahmSearchBar.tsx` (shared component check)
- `frontend/apps/customer/app.json` (location permission metadata)

---

## 2. Automated Verification Results

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`) | **0 errors in `location.tsx` & `src/features/location/`** (`BUILD_EXIT=2` due to pre-existing out-of-scope `src/features/search/screens/SearchResultsScreen.tsx:140`) |
| ESLint | `npm --prefix frontend/apps/customer run lint` (`expo lint`) | **0 errors / 0 warnings in `location.tsx` & `src/features/location/`** (`LINT_EXIT=1` due to pre-existing out-of-scope `OutletStorefrontScreen.tsx:42` warning and `use-color-scheme.web.ts:11` error) |
| Static Audit | `Select-String` across `src/app/location.tsx` & `src/features/location/` | **PASS** for hex literals, `any`, `as never`, `@ts-ignore`, fake addresses (`Gandhi`, `Anna Nagar`, `2nd Avenue`, `600020`, `600102`), shadows, `console.log`, `TODO`/`FIXME`; **FAIL** on `style={({ pressed }) => [` (**8 hits** — `LOC-001`) |
| Unit / Component Tests | Not available | **NOT RUN** — no Jest/RNTL test runner is installed in `frontend/apps/customer/package.json` |

---

## 3. Dimension Summaries

- **Visual Review:** **CHANGES REQUIRED.** Layout hierarchy, tokens, typography, radii, flat borders, honest map placeholder (no fake Chennai SVG streets), and sticky footer match the approved Stitch screen (`node_11940334036696205903` / `lahm_delivery_location.html` / `media_1797760733134_36525bce.png`). However, `LOC-001` strips **all styles** from 8 `Pressable` elements on Android under `react-native-css-interop@0.2.6`, and no live Light/Dark device screenshots were provided.
- **Functional Review:** **CHANGES REQUIRED.** Core flows (foreground GPS request, permission-denied banner + Settings link, honest `provider_unconfigured` search notice, auth-gated saved addresses, unserviceable warning + `"Continue Browsing"`, duplicate-confirm guard, Home query invalidation) are well-structured. Issues remain around `LOC-001` (broken pressable layout), `LOC-003` (re-opening `/location` loses confirmed address line), `LOC-004` (stale status note), `LOC-005` (map re-center overwrites saved address with GPS), `LOC-006` (non-dismissible interim notice & enabled `Edit` when draft is null), and `LOC-010` (missing GPS timeout).
- **Backend & Data Integrity:** **PASS with dependency notes.** Zero fake addresses, zero fake maps, zero invented endpoints, zero fake `"Confirmed!"` states when API URL is unset. Strictly calls only `GET /api/v1/service-areas/check` (public/guest) and `GET /api/v1/customer/addresses` (auth-gated with `hasLocationAccessToken()`). Validates response shapes with `parseServiceability` / `parseSavedAddress`. Note: live backend, maps/geocoding vendor, and `setLocationAccessTokenProvider` caller are pending dependencies (not defects in this screen).
- **Engineering Quality:** **Good** (strict TS, clean separation of types/services/hooks/components, zero `any`, zero hardcoded colors, clean `LahmSearchBar` / `LahmButton` / `LahmBanner` reuse), except `LOC-001`, `LOC-007` (stale search promise / catch masking), and `LOC-008` (redundant double commit on `unverified_saved`).
- **Security & Authorization:** **PASS with note.** Foreground-only GPS requested strictly on user tap; `GET /api/v1/customer/addresses` is gated behind `isAuthenticated && hasLocationAccessToken()`; client coordinates are never treated as authoritative serviceability. Pre-existing `app.json` permission wording (`LOC-009`) still references always-and-when-in-use and `"butcheries"`.

---

## 4. Detailed Findings

### Critical Findings

#### `LOC-001` — `Pressable` Callback `style` Wiped to `{}` Under `react-native-css-interop@0.2.6`
- **Severity:** Critical
- **Category:** Visual / Functional / Android Compatibility
- **File paths & lines:**
  - `frontend/apps/customer/src/features/location/components/LocationHeader.tsx:27` (`backButton`)
  - `frontend/apps/customer/src/features/location/components/CurrentLocationRow.tsx:32` (`row`)
  - `frontend/apps/customer/src/features/location/components/LocationMapSlot.tsx:82` (`recenterButton`)
  - `frontend/apps/customer/src/features/location/components/SelectedAddressCard.tsx:63` (`editButton`)
  - `frontend/apps/customer/src/features/location/components/SavedAddressesSection.tsx:64` (`addButton`)
  - `frontend/apps/customer/src/features/location/components/SavedAddressesSection.tsx:135` (`row`)
  - `frontend/apps/customer/src/features/location/screens/LocationScreen.tsx:136` (`clearButton`)
  - `frontend/apps/customer/src/features/location/screens/LocationScreen.tsx:186` (`suggestionRow`)
- **Description:** All 8 raw `Pressable` components pass `style={({ pressed }) => [...]}`. This project uses `nativewind@4.2.6` (`react-native-css-interop@0.2.6`), whose `applyRules` (`native-interop.js:562`) spreads function styles via `{ ...declaration }`, turning them into `{}` and destroying every layout and visual style on Android (already proven on the Customer Home screenshot as `HOME-021`).
- **Evidence:** Confirmed via `Select-String` (8 exact matches above) and verified root cause in `frontend/node_modules/react-native-css-interop/dist/runtime/native/native-interop.js:562`.
- **Expected behavior:** Every `Pressable` preserves its flex direction, sizing (`minHeight: 44/52`), background, border, radius, absolute positioning (`recenterButton`), and pressed feedback.
- **Actual behavior:** All 8 controls lose their styles on native (header back circle unstyled, `Use current location` stacks vertically with no card fill, map re-center loses absolute positioning, `Edit`/`+ Add new`/saved rows lose row layout and padding).
- **Recommended correction:** Replace `style={({ pressed }) => [...]}` with static style arrays + `useState(false)` via `onPressIn`/`onPressOut` (matching the pattern already applied to Customer Home and `@lahm/ui`). Extract tiny row/item components for mapped lists (`suggestionRow`, saved address `row`) so hooks are never called in loops.
- **Blocks approval:** **Yes**

---

### High Findings

#### `LOC-002` — Missing Live Runtime Screenshots (Light & Dark)
- **Severity:** High (Verification Gate)
- **Category:** Visual Review
- **File path:** N/A (runtime verification artifact)
- **Description:** No Light or Dark running-app screenshots of the implemented Delivery Location screen were supplied or captured.
- **Evidence:** Stitch reference (`media_1797760733134_36525bce.png` and `lahm_delivery_location.html`) was inspected, and `StitchMCP get_screen` returned `screenshot: {}`.
- **Expected behavior:** Visual accuracy verified against actual rendered Light & Dark screenshots (especially after fixing `LOC-001`).
- **Actual behavior:** Runtime visual verification could not be completed.
- **Recommended correction:** After fixing `LOC-001`, capture and attach Light and Dark Android/iOS screenshots covering default/guest state, GPS-detected state, permission-denied state, and outside-service-area banner.
- **Blocks approval:** **Yes**

---

### Medium Findings

#### `LOC-003` — Confirmed Address Line Lost When Re-opening `/location`
- **Severity:** Medium
- **Category:** Functional / State Persistence
- **File paths & lines:**
  - `frontend/apps/customer/src/features/location/hooks/useDeliveryLocation.ts:36-57`
  - `frontend/apps/customer/src/features/location/hooks/useDeliveryLocation.ts:139-147`
- **Description:** `commitLocationToHome` saves `{ id, label, postalCode, latitude, longitude }` to `useCustomerHomeStore`, discarding `draft.addressLine`. Re-opening `/location` reconstructs `draftLocation.addressLine` as `"Coordinates: 12.99000, 80.25000"` or `"Saved selection from your current session"`.
- **Evidence:** Direct inspection of `useDeliveryLocation.ts` lines 40–55 and 141–147.
- **Expected behavior:** Re-opening Delivery Location preserves the street address summary the customer just confirmed.
- **Actual behavior:** Shows raw coordinates or generic fallback text instead of the confirmed address line.
- **Recommended correction:** Optionally add `addressLine?: string` to `HomeSelectedLocation` (in `home.types.ts`) and preserve it in `commitLocationToHome` and initial `draftLocation` hydration.
- **Blocks approval:** No

#### `LOC-004` — Stale `"Availability will be checked..."` Note Shown When Empty or After Verification
- **Severity:** Medium
- **Category:** UI/UX / Visual Fidelity
- **File path & line:** `frontend/apps/customer/src/features/location/components/SelectedAddressCard.tsx:52-54`
- **Description:** The note `"Availability will be checked when you confirm this location."` renders unconditionally—even when `draftLocation === null` and even after `confirmOutcome` transitions to `'unserviceable'`, `'confirmed'`, `'unverified_saved'`, or `'error'`.
- **Evidence:** In Stitch `lahm_delivery_location.html:488`, `#serviceability-status-note` is hidden once confirmed/unserviceable.
- **Expected behavior:** Hide the note when no draft is selected or when a verification outcome banner is displayed.
- **Actual behavior:** Contradictory helper copy remains visible alongside outcome banners.
- **Recommended correction:** Render the status note only when `draftLocation !== null && confirmOutcome.kind === 'idle'`.
- **Blocks approval:** No

#### `LOC-005` — Map Re-center Button Overwrites Selected Saved/Search Address With GPS
- **Severity:** Medium
- **Category:** Functional / UX
- **File paths & lines:**
  - `frontend/apps/customer/src/features/location/screens/LocationScreen.tsx:212-217`
  - `frontend/apps/customer/src/features/location/components/LocationMapSlot.tsx:76-90`
- **Description:** In the map slot, tapping the re-center button (`onRecenter`) triggers `handleUseCurrentLocation()`, which runs a new foreground GPS request and **replaces** whatever saved/search address the user selected (even though the button only appears when `activeCoordinates` exist for *any* draft source).
- **Evidence:** `LocationScreen.tsx:213-215` calls `void handleUseCurrentLocation()`.
- **Expected behavior:** Either re-center the map on the selected address's pin (once a map provider is mounted) or clarify/disable the button when a non-GPS draft is active.
- **Actual behavior:** Silently overwrites the user's chosen saved/search address with device GPS.
- **Recommended correction:** Clearly separate `"Re-center on selected pin"` (active once map vendor exists) from `"Use current GPS"` so saved addresses are never unexpectedly replaced.
- **Blocks approval:** No

#### `LOC-006` — Non-Dismissible Interim Notice & `Edit` Enabled With No Draft Selected
- **Severity:** Medium
- **Category:** Functional / UX
- **File paths & lines:**
  - `frontend/apps/customer/src/features/location/screens/LocationScreen.tsx:241-252`
  - `frontend/apps/customer/src/features/location/components/SelectedAddressCard.tsx:58-71`
- **Description:** Tapping `Edit` or `+ Add new` renders `interimNotice` (`LahmBanner`) with no dismiss button—it stays visible until the user changes location. Additionally, `Edit` remains enabled even when `draftLocation === null`.
- **Evidence:** Direct inspection of `LocationScreen.tsx:241-252` and `SelectedAddressCard.tsx:58-62`.
- **Expected behavior:** Users can dismiss interim info notices, and `Edit` is disabled when no address is selected.
- **Actual behavior:** Notice persists indefinitely without selection change; `Edit` is tappable with no selected address.
- **Recommended correction:** Pass a `Dismiss` `LahmButton` (`variant="tertiary"`) to `interimNotice`'s `action` slot, and set `disabled={!draftLocation}` with muted styling on `Edit`.
- **Blocks approval:** No

#### `LOC-007` — Search Handler Lacks Stale/Unmount Guard & Masks Errors as `provider_unconfigured`
- **Severity:** Medium
- **Category:** Engineering Quality / Reliability
- **File path & lines:** `frontend/apps/customer/src/features/location/hooks/useDeliveryLocation.ts:96-109`
- **Description:** `handleSearchQueryChange` calls `searchLocations` asynchronously without checking if the component is mounted or if the query changed before resolution; its `.catch()` also unconditionally maps any error to `{ status: 'provider_unconfigured', results: [] }`.
- **Evidence:** Lines 97–108 of `useDeliveryLocation.ts`.
- **Expected behavior:** Ignore stale/unmounted responses and distinguish provider-unconfigured from real network/provider errors once a vendor is plugged in.
- **Actual behavior:** Safe today while `searchLocations` is synchronous-stubbed, but fragile once real geocoding is connected.
- **Recommended correction:** Track a request sequence ref + mounted ref and add a `'error'` branch to `LocationSearchResult` when wiring the real geocoding adapter.
- **Blocks approval:** No

#### `LOC-009` — Pre-Existing `app.json` Permission Copy Mentions Background Scope & `"butcheries"`
- **Severity:** Medium (Pre-existing / Flagged by Plan)
- **Category:** Security / Permissions / Domain Copy
- **File path & lines:** `frontend/apps/customer/app.json:12, 48-52`
- **Description:** `NSLocationWhenInUseUsageDescription` reads `"find butcheries near you"` (omits Food & Clothing), and the `expo-location` plugin uses `locationAlwaysAndWhenInUsePermission` even though Lahm strictly requests foreground-only GPS (`MAD §11`).
- **Evidence:** Inspected `frontend/apps/customer/app.json` lines 10–14 and 47–54.
- **Expected behavior:** Foreground-only wording (`locationWhenInUsePermission`) referencing Food, Meat, and Clothing delivery availability.
- **Actual behavior:** Legacy butcher-only and always-and-when-in-use permission key remain in `app.json`.
- **Recommended correction:** Update in a focused config follow-up (requires approval before modifying `app.json`).
- **Blocks approval:** No (out of `CUS-LOC-001` code scope per execution prompt).

#### `LOC-010` — `Location.getCurrentPositionAsync` Has No Timeout Guard
- **Severity:** Medium
- **Category:** Reliability / Android Performance
- **File path & lines:** `frontend/apps/customer/src/features/location/hooks/useDeviceLocation.ts:94-96`
- **Description:** `Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })` runs without a timeout. Indoors or on low-end Android devices with poor GPS lock, the row can stay stuck in `'locating'` (disabled) indefinitely.
- **Evidence:** Direct inspection of `useDeviceLocation.ts:94-96`.
- **Expected behavior:** Bound GPS detection (e.g., 15s timeout) and transition to a recoverable error state with retry guidance.
- **Actual behavior:** Relies entirely on OS/hardware completion.
- **Recommended correction:** Race `getCurrentPositionAsync` against a clean timeout (`clearTimeout` in `finally`).
- **Blocks approval:** No

---

### Low Findings

#### `LOC-008` — Redundant Double Commit on `unverified_saved` `"Continue Browsing"`
- **Severity:** Low
- **Category:** Code Quality / Performance
- **File path & lines:** `frontend/apps/customer/src/features/location/hooks/useDeliveryLocation.ts:171-180, 211-217`
- **Description:** When `!isBackendConfigured`, `confirmDraftLocation()` calls `commitLocationToHome(draftLocation)` immediately, and then tapping `"Continue Browsing"` calls `commitLocationToHome(draftLocation)` a second time (redundant store write + double query invalidation).
- **Recommended correction:** Either skip committing inside `confirmDraftLocation()` until `"Continue Browsing"` is tapped, or simply call `onConfirmedReturn()` when `confirmOutcome.kind === 'unverified_saved'`.
- **Blocks approval:** No

#### `LOC-011` — Missing `accessibilityLiveRegion` on `warning` (`unserviceable`) Banner
- **Severity:** Low
- **Category:** Accessibility
- **File path & line:** `frontend/packages/ui/src/LahmFeedback/LahmBanner.tsx:31-32`
- **Description:** `LahmBanner` sets `accessibilityLiveRegion="polite"` only when `tone === 'error'`. Outside-service-area (`tone="warning"`) and confirmed (`tone="success"`) updates are not automatically announced to screen readers (Plan §11).
- **Recommended correction:** Enable `accessibilityLiveRegion="polite"` for `warning` (or add an optional `liveRegion` prop).
- **Blocks approval:** No

#### `LOC-012` — Minor Empty Search / `Current` Pill / Token Provider Wiring Notes
- **Severity:** Low
- **Category:** UX / Dependencies
- **File paths & lines:**
  - `frontend/apps/customer/src/features/location/screens/LocationScreen.tsx:161` — No `"No matching areas found"` state rendered when `searchResult.status === 'ok' && results.length === 0`.
  - `frontend/apps/customer/src/features/location/screens/LocationScreen.tsx:88-91` — When user has a confirmed saved address and picks a new GPS draft, `activeSavedId` keeps marking the old saved address as `"Current"` (technically accurate for confirmed address, slightly ambiguous beside a GPS summary card).
  - `frontend/apps/customer/src/features/location/services/location.service.ts:18-21` — `setLocationAccessTokenProvider` has zero callers yet (cross-screen auth dependency, same pattern as Home's `setHomeAccessTokenProvider`).
  - `frontend/apps/customer/src/features/location/services/location.service.ts:116-123` — Query params (`lat`, `lng`, `postalCode`) match `homeDiscovery.service.ts`, though API Design §5.1 has not finalized exact parameter names yet.
  - `frontend/apps/customer/src/features/location/hooks/useDeliveryLocation.ts:185-189` — `setConfirmOutcome({ kind: 'confirmed' })` is followed synchronously by `onConfirmedReturn()` (`router.back()`), so the success banner is never seen.
  - `frontend/apps/customer/package.json` — No Jest/RNTL unit test runner installed yet.
- **Blocks approval:** No

---

## 5. Summary of Required Corrections Before Approval

1. **Must Fix (`LOC-001` — Critical):** Replace all 8 `Pressable style={({ pressed }) => [...]}` usages across `LocationHeader.tsx`, `CurrentLocationRow.tsx`, `LocationMapSlot.tsx`, `SelectedAddressCard.tsx`, `SavedAddressesSection.tsx`, and `LocationScreen.tsx` with static style arrays + `onPressIn`/`onPressOut` pressed state.
2. **Must Provide (`LOC-002` — High):** Light & Dark runtime screenshots of the updated Delivery Location screen verifying header, search bar, GPS row, map slot, summary card, saved addresses state, and sticky footer on Android/iOS.
3. **Recommended Alongside Fixes (Medium):** `LOC-003` (preserve `addressLine`), `LOC-004` (hide stale status note), `LOC-005` (decouple map re-center from GPS overwrite), `LOC-006` (dismissible `interimNotice` + disable `Edit` when empty), `LOC-007` (stale-search guard & error branch), `LOC-010` (GPS timeout guard).
4. **Tracked Separately:** `LOC-009` (`app.json` foreground-only permission wording), `setLocationAccessTokenProvider` auth integration, `CUS-LOC-002`, maps/geocoding vendor selection, Jest/RNTL setup, and 3 pre-existing out-of-scope lint/TS issues.
