# Execution Prompt: Implement Lahm Customer Delivery Location Screen (`CUS-LOC-001`)

## Role & Mission
You are the **UI Execution Agent** implementing the production-ready **Delivery Location Screen (`CUS-LOC-001`)** in `frontend/apps/customer` on top of `@lahm/tokens`, `@lahm/ui`, `@lahm/api`, and existing Home state (`useCustomerHomeStore`).

**Read first before editing any file:**
1. `docs/implementation/customer/DELIVERY_LOCATION_IMPLEMENTATION_PLAN.md`
2. `AGENTS.md`
3. `design_phase_outputs/lahm_cross_application_design_system (2).md`
4. `frontend/apps/customer/MOBILE-DESIGN.md`
5. `frontend/apps/customer/src/features/home/stores/useCustomerHomeStore.ts`

## Mandatory Stitch MCP Verification (Read-Only)
- **Project:** `Lahm` — Project ID: `6200892111371167617`
- **Screen:** `Lahm — Delivery Location` — Screen ID: `node_11940334036696205903` (`390×884`, `MOBILE`, `DESIGN`)
- **Design System Asset:** `assets/canvas_node_node_262284660945929843`
- **Local HTML Reference:** `design_phase_outputs/ui_designs/customer/lahm_delivery_location.html`
- Call `get_screen` (read-only) to confirm you have the latest approved version. **Do NOT modify or regenerate any Stitch screen.**

## Non-Negotiable Rules
1. **Strict TypeScript:** Zero `any`, zero `@ts-ignore`, zero unsafe casts.
2. **Zero Fake / Hardcoded Data:** Remove the prototype hardcoded `savedAddresses` (`14 Gandhi Nagar`, `28 2nd Avenue`) and the fake static grey-box Chennai map (`GANDHI NAGAR`, `ADYAR`, `2ND MAIN RD`). **Never** show fake saved addresses to guests or pretend a mock SVG is an interactive live map.
3. **Zero Invented Endpoints:** Only call documented endpoints: `GET /api/v1/service-areas/check` (public/guest) and `GET /api/v1/customer/addresses` (**authenticated users only** — never call when guest!). Do NOT invent geocoding/autocomplete API URLs; keep search/reverse-geocode behind a provider-neutral adapter that returns `provider_unconfigured` honestly when no vendor is configured.
4. **No Unapproved Dependencies:** Do NOT install `react-native-maps` or a geocoding SDK (provider is TBD in API Design §8). Use already-installed `expo-location` (`~58.0.20`) for **foreground-only** device GPS requested strictly on user tap (`Use current location`).
5. **No Hardcoded Design Values:** Use `@lahm/tokens` and `useLahmTheme()` exclusively; reuse `LahmText`, `LahmButton`, `LahmSearchBar`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, and `LahmSkeleton`. Full **Light & Dark** support (system default).
6. **Honest Business Rules (`CUS-005`, `PLT-013`, `MAD` §11):**
   - Outside service area (`serviceable === false`) **must NOT trap the user** — show `LahmBanner` (`tone="warning"` to match Design System & Home) and let the user tap **"Continue Browsing"** (saves `selectedLocation` and returns to Home, where Home displays the top warning banner).
   - Never fake a `"Confirmed — eligible!"` success banner when the backend check fails or `EXPO_PUBLIC_API_URL` is unset.
   - `Edit` and `+ Add new` target `CUS-LOC-002` (not built yet) — guard honestly without crashing or leaving silent dead buttons.
   - Every tappable control `>= 44×44` (`back`, `re-center`, `Edit`, `+ Add new`, clear search, saved rows, `Confirm Location`).
7. **Preserve Git State & Scope:** Do NOT revert unrelated pre-existing uncommitted deletions in git. Do NOT modify Home, `app.json` (only flag the permission copy in your report), backend code, or build `CUS-LOC-002`.

## Approved Visual Structure (Match Stitch `node_11940334036696205903`)
1. **Sticky Header (`surface`, bottom `1px` `outlineVariant`):** `44×44` circular back button (`surfaceContainerLow`, `arrow-back`), `"Delivery Location"` (`headlineSm`), `"Outlet availability depends on your area"` (`bodySm`, `onSurfaceVariant`).
2. **Search Bar:** `LahmSearchBar` (`surfaceContainerLow`, `radii.md`, height `48`, placeholder `"Search for area, street or address"`, clear button) + suggestion dropdown panel (only when adapter returns results; honest unavailable message when provider TBD).
3. **Use Current Location Action:** Row (`surfaceContainerLow`, `radii.md`, minHeight `52`, teal `locate` icon, `"Use current location"`, `"Detect via device GPS"`, chevron) + inline spinner while fetching + inline `LahmBanner` (`tone="error"`) on permission denial with an **Open Settings** button (`Linking.openSettings()`).
4. **Map Selector Slot (`height: 224`, `radii.md`, `1px` `outlineVariant`):** Clean provider-neutral container (NO fake Chennai streets!). Shows active GPS coordinates if detected, clear honest message when interactive map provider is not configured, top-left pill, and `44×44` bottom-right re-center button when coordinates exist.
5. **Selected Address Summary Card (`surfaceContainerLow`, `radii.md`, padding `14`):** Teal pin, locality title (`titleMd`), address/formatted coords (`bodySm` `onSurfaceVariant`), status note (`"Availability will be checked when you confirm this location."`), right `Edit` button (`minHeight: 44`, guarded). Directly below: conditional `LahmBanner` (`tone="warning"` outside service area + `"Continue Browsing"`, or `tone="success"` confirmed).
6. **Saved Addresses Section:** Header `"Saved addresses"` (`titleMd`) + `+ Add new` teal action (`labelSm`, `minHeight: 44`, guarded).
   - **Authenticated:** Hairline-divided list from `GET /api/v1/customer/addresses` with `home-outline`/`briefcase-outline`/`location-outline`, **`Current`** pill (`surfaceContainer`, `radii.full`), loading skeleton, empty state, and error+Retry.
   - **Guest:** Honest empty hint (*"Sign in at checkout to view saved addresses"*).
7. **Sticky Footer (`surface`, top `1px` `outlineVariant`, safe-area bottom inset):** Full-width `Confirm Location` `LahmButton` (`primary`, `minHeight: 48`, `loading` during check, disabled when no draft location).

## Implementation Batches (Execute Sequentially)
1. **Batch 1 — Types & Service (`src/features/location/`):**
   - `types/location.types.ts` (strict types aligned with DB `customer_addresses` & `service-areas/check`, `numeric(10,7)` coords).
   - `services/location.service.ts` (`checkServiceability`, `fetchSavedAddresses`, provider-neutral `searchLocations` adapter returning `provider_unconfigured` honestly when no vendor configured).
2. **Batch 2 — Hooks (`src/features/location/hooks/`):**
   - `useDeviceLocation.ts` (foreground `expo-location` permission request on tap, `getCurrentPositionAsync`, best-effort `reverseGeocodeAsync` wrapped safely, clean error/denied states, unmount guard).
   - `useDeliveryLocation.ts` (TanStack Query for saved addresses gated on `isAuthenticated`, serviceability check on confirm, `useCustomerHomeStore.setSelectedLocation(...)`, invalidates `['home', 'serviceability']` and `['home', 'outlets']`).
3. **Batch 3 — Components (`src/features/location/components/`):**
   - `LocationHeader.tsx`
   - `CurrentLocationRow.tsx`
   - `LocationMapSlot.tsx`
   - `SelectedAddressCard.tsx`
   - `SavedAddressesSection.tsx`
4. **Batch 4 — Screen Wiring:**
   - Replace prototype `src/features/location/screens/LocationScreen.tsx`.
   - Use `KeyboardAvoidingView` (`padding` on iOS) + `ScrollView` (`keyboardShouldPersistTaps="handled"`).
   - Handle ALL states: initial loading, GPS loading, confirm loading, success, guest hint, empty saved addresses, permission denied/GPS off/timeout, outside service area (`Continue Browsing`), offline/API error+Retry, backend unconfigured, Light & Dark modes.
5. **Batch 5 — Verification & Stitch Comparison:**
   - Run `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`).
   - Run `npm --prefix frontend/apps/customer run lint`.
   - Search `src/features/location/` to confirm zero hardcoded hexes, zero `any`, zero fake Gandhi Nagar / Anna Nagar addresses, zero invented API URLs.
   - Visually compare Light & Dark modes against Stitch `node_11940334036696205903` where preview/simulator is available; report honestly if unavailable.

## Required Final Report
1. Summary of implemented behavior (including honest handling of missing map/geocoding vendor, missing live backend, and unbuilt `CUS-LOC-002`).
2. Exact list of files created/modified.
3. Commands run and exact pass/fail results (`build`, `lint`, static checks).
4. Visual comparison vs Stitch (Light & Dark) and any deviations.
5. Unresolved dependencies & reminder about `app.json` foreground-only location permission copy.
6. Confirmation that unrelated git deletions and Home files were untouched.
