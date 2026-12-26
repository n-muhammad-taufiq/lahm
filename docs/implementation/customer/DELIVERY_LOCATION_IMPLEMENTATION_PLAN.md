# Lahm Customer Delivery Location (`CUS-LOC-001`) — Implementation Plan

> **Planning-Only Deliverable.** No application source files have been modified and no Stitch designs have been altered or regenerated. Approval is required before running the Execution Agent.

## Plain-English Overview (For Quick Review)

**What this screen does:** Customers tap the address at the top of Home to open **Delivery Location**. Here they can search for an area/street, detect their location using phone GPS, adjust a map pin, pick from saved addresses (when signed in), and confirm where Lahm should check outlet availability.

**Why it matters even outside delivery zones:** If a customer picks an address outside Chennai's launch areas, Lahm tells them honestly — **without trapping them** — and still lets them browse menus while ordering stays blocked.

**What's wrong with the current version in the repo:** It shows hardcoded fake Chennai addresses to everyone (even guests), draws a fake grey-box map, uses light-only hardcoded colors and tiny fonts, has no GPS logic, no address search, no backend check, and tapping **Confirm Location**, **Edit**, **Add new**, or saved rows does nothing.

**What we are building:** A clean, theme-aware (light + dark) Delivery Location screen wired to the phone's real GPS (`expo-location`), connected straight to Home's shared location state (`useCustomerHomeStore`), with honest loading/empty/error/permission-denied/unserviceable states and **zero fake addresses or fake maps**.

---

## Architecture Summary (For Product Owner Review)

- **Role separation:** The screen gathers the customer's chosen location intent (GPS coords, search result, or saved address). **Lahm's backend** is the sole authority deciding whether that address is serviceable.
- **Guest vs Signed-in:**
  - **Guests:** Can use GPS / pick a location and confirm it for browsing (saved locally in `useCustomerHomeStore`). They do **not** see fake server-saved addresses.
  - **Signed-in customers:** Load their real saved addresses from the backend (`GET /api/v1/customer/addresses`) via **TanStack Query**.
- **How it connects to Home:** Confirming a location updates `useCustomerHomeStore.selectedLocation` and invalidates Home's serviceability & nearby-outlet queries so Home refreshes automatically when the user goes back.
- **Map & Address Search reality:** `expo-location` (real device GPS) **is installed**, but **`react-native-maps` is not installed** and the **map/geocoding vendor is still TBD** in Lahm docs. We isolate the map & search behind clean provider-neutral interfaces so a real vendor drops in cleanly later without rebuilding the screen.

### Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    subgraph App["Customer App (Phone)"]
        LOC["Delivery Location Screen (Light & Dark)"]
        GPS["Device GPS (expo-location)"]
        STORE["Shared Selected Location (useCustomerHomeStore)"]
        QUERY["Smart Data Cache (TanStack Query)"]
        HOME["Home Screen (Auto-refreshes)"]
    end

    subgraph Shared["Shared Packages"]
        TOK["@lahm/tokens"]
        COMP["@lahm/ui (Button, SearchBar, Banner, States)"]
        API["@lahm/api (HTTP Client & Errors)"]
    end

    subgraph Backend["Lahm Backend (Not Live Yet)"]
        SVC["GET /api/v1/service-areas/check"]
        ADDR["GET /api/v1/customer/addresses (Auth)"]
        GEO["Missing: Maps & Geocoding Provider (TBD)"]
    end

    TOK --> COMP --> LOC
    GPS -->|"Foreground coords only"| LOC
    LOC -->|"Confirm updates"| STORE --> HOME
    LOC --> QUERY --> API
    API --> SVC
    API --> ADDR
    API -.->|"Vendor TBD"| GEO
```

### User-Flow Diagram

```mermaid
flowchart TD
    IN["Opened from Home / Category / Search / Storefront"] --> SCR["Delivery Location Screen"]
    SCR --> A["Search Area / Street (Provider TBD)"]
    SCR --> B["Use Current Location (Device GPS)"]
    SCR --> C["Adjust Map Pin (Map Provider Slot)"]
    SCR --> D["Pick Saved Address (Signed-in only)"]
    B -->|"Denied"| PD["Inline Permission-Denied Alert"]
    A & B & C & D --> SEL["Selected Address Summary"]
    SEL --> EDIT["Edit / + Add new (Wait for CUS-LOC-002)"]
    SEL --> CFM["Tap Confirm Location"]
    CFM --> CHK["Backend Serviceability Check"]
    CHK -->|"Serviceable"| OK["Update Location & Return to Previous Screen"]
    CHK -->|"Outside Area"| WARN["Show Warning + Allow Continue Browsing"]
    CHK -->|"Error / Offline"| ERR["Inline Error + Retry (No Fake Success)"]
```

---

## 1. Scope & Objectives
- **Application:** Customer App (`frontend/apps/customer`).
- **Screen:** **Delivery Location Selector** (`CUS-LOC-001`, P0).
- **Route:** `/location` ([location.tsx](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/app/location.tsx) → [LocationScreen.tsx](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/location/screens/LocationScreen.tsx)).
- **Entry Points:** Home header location control, Category Results, Search Results, Outlet Storefront (per [MOBILE-DESIGN.md](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/MOBILE-DESIGN.md)).
- **Exit Points:** Back arrow / Android back (pops without changing confirmed location); **Confirm Location** (saves selected location + returns via `router.back()`).
- **Out of Scope:** `CUS-LOC-002` (Add/Edit Delivery Address full form), `CUS-ADDRESS-001` (Saved Addresses management), choosing/purchasing a Maps/Geocoding vendor, modifying Home or backend code.

---

## 2. Repository Findings (Verified Current State)

| Area | Verified Finding | Classification |
| --- | --- | --- |
| **Stack & SDK** | Expo `58.0.22`, React `19.3.0`, RN `0.88.1`, TS `~6.0.3`, NativeWind `^4.2.6`, Expo Router `~58.0.29` | Confirmed |
| **Location Package** | `expo-location` (`~58.0.20`) is **installed**; `app.json` has `NSLocationWhenInUseUsageDescription`, `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION` *(note: copy mentions "butcheries" and uses `locationAlwaysAndWhenInUsePermission` plugin key — should be food/meat/clothing + when-in-use only)* | Confirmed |
| **Map Package** | `react-native-maps` is **NOT installed** in `apps/customer/package.json` | Confirmed |
| **Shared State** | [useCustomerHomeStore.ts](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/home/stores/useCustomerHomeStore.ts) already owns `selectedLocation`, `isAuthenticated`, `isOffline`, and `setSelectedLocation` | Confirmed (Reuse!) |
| **Shared API Client** | `@lahm/api` exports `createLahmApiClient`, `requestApiData`, `LahmApiError`, `isApiConfigured`, `createLahmQueryClient` | Confirmed (Reuse!) |
| **Shared UI & Tokens** | `@lahm/ui` (`LahmThemeProvider`/`useLahmTheme`, `LahmText`, `LahmButton`, `LahmSearchBar`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, `LahmSkeleton`) & `@lahm/tokens` ready | Confirmed (Reuse!) |
| **Existing Prototype** | [LocationScreen.tsx](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/location/screens/LocationScreen.tsx): hardcoded fake Chennai addresses shown to guests, fake static grey-box map, hardcoded light hexes, `8–11px` fonts, sub-44px controls (`back: 40`, `locateButton: 38`), zero GPS/search/serviceability/confirm logic | Confirmed (Replace!) |
| **Backend Status** | `backend/src/` is still the NestJS starter skeleton (zero live endpoints) | Confirmed |
| **Testing & Git** | `tsc --noEmit` & `expo lint` available; **no Jest/RNTL runner installed**. Preserve all pre-existing uncommitted deletions in git | Confirmed |

---

## 3. Stitch Project & Screen References (Read-Only)

| Reference | Identifier / Path | Retrieval Status |
| --- | --- | --- |
| **Stitch Project** | `Lahm` — Project ID: `6200892111371167617` | Verified |
| **Screen** | `Lahm — Delivery Location` — Screen ID: `node_11940334036696205903` (`390×884`, `MOBILE`, `DESIGN`) | Verified via `get_screen` |
| **Design System** | `Lahm — Design System` — `assets/canvas_node_node_262284660945929843` | Verified |
| **Local HTML Export** | [lahm_delivery_location.html](file:///c:/Users/afriq/Documents/company/project-lahm/design_phase_outputs/ui_designs/customer/lahm_delivery_location.html) | Inspected (lines 1–350) |
| **Visual Screenshot** | User-uploaded screenshot (`media_1797760099902_28ead784.png`) | Inspected in full |
| **Dark Mode Variant** | Not present in Stitch | Derive strictly from `@lahm/tokens` `darkTheme` |

---

## 4. Relevant Requirements & Conflicts

### Confirmed Rules
- **Chennai phased launch (`PLT-004`, `PLT-005`):** Exact launch zones remain TBD; backend validates serviceability.
- **Unserviceable browsing (`CUS-005`, `PLT-013`):** Picking an outside-service-area address **must still allow browsing** (Home shows warning banner; Checkout blocks ordering).
- **Point-of-use location only (`MAD` §11):** Request foreground GPS **only when user taps "Use current location"** with clear explanation; **no continuous background location**; client coords are never trusted for financial/delivery authority.
- **Guest vs Auth (`CUS-001`, `CUS-004`):** Guests browse without login; `customer_addresses` belongs strictly to authenticated users (`Home`, `Office`, `Other`).
- **Address field constraints (DB):** `recipient_name` `varchar(160)`, `address_line_1/2` `varchar(240)`, `landmark` `varchar(160)`, `locality` `varchar(120)`, `city/state` `varchar(100)`, `postal_code` `varchar(20)`, `latitude/longitude` `numeric(10,7)`.
- **Honest states & themes:** Light & Dark (system default); zero fake addresses or fake success confirmations.

### Conflicts / Gaps Flagged
1. **Unserviceable Banner Color:** Stitch HTML uses `error` (`#BA1A1A`) inside the outside-service-area card; Design System §1.2/§3.1 (`CUS-005`) uses **`warning`** (`#9A5B00` / `#F5B841`). **Recommendation:** Use `LahmBanner` `tone="warning"` to match Design System & Home banner; reserve `error` for permission denied & API failures.
2. **Fake Map vs Missing Vendor:** Stitch shows an SVG mock Chennai street grid. `react-native-maps` is not installed and Maps/Geocoding vendor is **TBD** in API Design §8. **Recommendation:** Do **not** ship a fake Chennai street drawing pretending to be interactive — render a clean, honest provider-neutral map canvas/placeholder slot wired to real GPS coords + state until the vendor is approved.
3. **`Edit` & `+ Add new` Target Missing:** `CUS-LOC-002` route does not exist yet. Keep controls cleanly guarded (informational notice / disabled state) until `CUS-LOC-002` is built.
4. **Confirming Unserviceable Address:** Stitch shows `"Availability will be checked when you confirm this location."` When backend returns `serviceable: false`, display the warning **and** let the user tap **"Continue Browsing"** (saving `selectedLocation` with `serviceable: false` and returning to Home) or choose another area.
5. **App Config Permission Copy:** `app.json` currently mentions *"find butcheries near you"* and uses `locationAlwaysAndWhenInUsePermission`. Recommend updating to foreground-only copy covering Food, Meat, and Clothing in a small follow-up config edit (confirm before touching `app.json`).

---

## 5. Screen Structure (Matching Stitch `node_11940334036696205903`)

1. **Sticky Header (`surface`, bottom `1px` `outlineVariant`):** `44×44` circular back button (`surfaceContainerLow`, `arrow-back`), title `"Delivery Location"` (`headlineSm`), subtitle `"Outlet availability depends on your area"` (`bodySm`, `onSurfaceVariant`).
2. **Location Search Bar:** `LahmSearchBar` (`surfaceContainerLow`, `radii.md`, height `48`, `"Search for area, street or address"`, clear button when non-empty) + suggestion dropdown panel (`surface`, `outlineVariant` border, dividers) **only when search provider returns results** (or honest `"Address search unavailable"` notice when provider is unconfigured).
3. **Use Current Location Action:** Pressable row (`surfaceContainerLow`, `radii.md`, minHeight `52`, teal `locate` icon, `"Use current location"` `labelLg` in `primaryHover`/`primary`, `"Detect via device GPS"` `bodySm`, trailing chevron) + loading spinner when detecting + inline permission-denied `LahmBanner` (`tone="error"`) when denied (plus button/hint to open device settings via `Linking.openSettings()`).
4. **Map Location Selector Slot (`height: 224`, `radii.md`, `1px` `outlineVariant`):** Top-left affordance pill (`surface`, `outlineVariant`, `"Tap map to adjust pin"` when interactive / `"Map preview unavailable"` when no provider configured), pin indicator showing active GPS coordinates if detected, bottom-right `44×44` re-center button. Zero fake Chennai streets!
5. **Selected Address Summary Card (`surfaceContainerLow`, `radii.md`, padding `14`):** Teal pin icon, locality title (`titleMd`), address line or formatted GPS coords (`bodyMd`/`bodySm` `onSurfaceVariant`), status note (`"Availability will be checked when you confirm this location."`), right **`Edit`** button (`minHeight: 44`, guarded until `CUS-LOC-002`). Directly beneath: conditional **Outside Service Area** `LahmBanner` (`tone="warning"`) and **Confirmed** `LahmBanner` (`tone="success"`).
6. **Saved Addresses Section:** Header `"Saved addresses"` (`titleMd`) + **`+ Add new`** teal action (`labelSm`, `minHeight: 44`, guarded until `CUS-LOC-002`).
   - **Authenticated:** Hairline-divided list from `GET /api/v1/customer/addresses` showing category icon (`home-outline` / `briefcase-outline` / `location-outline`), label, **`Current`** pill badge (`surfaceContainer`, `onSurfaceVariant`, `rounded-full`) on the active address, full address line, plus loading skeleton / empty / error+Retry states.
   - **Guest:** Honest empty hint (*"Sign in at checkout to view saved addresses"* — zero fake addresses!).
7. **Sticky Bottom Footer (`surface`, top `1px` `outlineVariant`, safe-area bottom inset):** Full-width **`Confirm Location`** `LahmButton` (`primary`, `minHeight: 48`, `loading` during serviceability check, `disabled` when no draft location is selected).

---

## 6. Component Architecture

- **Reuse from `@lahm/ui`:** `LahmText`, `LahmButton`, `LahmSearchBar`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, `LahmSkeleton`, `useLahmTheme()`.
- **Reuse from Customer App:** `useCustomerHomeStore` (sync confirmed location back to Home!).
- **New Focused Components (`src/features/location/components/`):**
  1. `LocationHeader.tsx` — back button + title + subtitle
  2. `CurrentLocationRow.tsx` — GPS trigger + loading + permission-denied alert + Open Settings
  3. `LocationMapSlot.tsx` — provider-neutral map container (`height: 224`) ready for future `react-native-maps` adapter; shows real GPS coords state cleanly with no fake Chennai grid
  4. `SelectedAddressCard.tsx` — summary card + `Edit` trigger + conditional unserviceable/confirmed banners
  5. `SavedAddressesSection.tsx` — guest hint vs authenticated hairline-divided list (`Current` pill) + loading/empty/error states
- **New Data/Service Files (`src/features/location/`):**
  - `types/location.types.ts` (strict TS, `numeric(10,7)` coords, DB-aligned address fields, zero `any`)
  - `services/location.service.ts` (wraps `GET /api/v1/service-areas/check`, `GET /api/v1/customer/addresses`, + provider-neutral geocoding adapter interface with `provider_unconfigured` status)
  - `hooks/useDeviceLocation.ts` (foreground `expo-location` permission request + `getCurrentPositionAsync` + optional `reverseGeocodeAsync` guarded safely + error/denied handling)
  - `hooks/useDeliveryLocation.ts` (TanStack Query for saved addresses + serviceability check mutation/call + query invalidation on confirm)

---

## 7. Design-System Specifications

| Element | Approved Token / Value |
| --- | --- |
| Background / Dividers | `colors.surface` (`#FFFFFF` / `#111413`); `layout.hairlineWidth` (`1px`) `colors.outlineVariant` |
| Back button / Re-center button | `surfaceContainerLow` / `surface`, `radii.full`, **`44×44` minimum** |
| Title / Section Heading | `headlineSm` (`19/26`, `600`) header; `titleMd` (`15/20`, `600`) sections & address title |
| Subtitle / Address / Note | `bodySm` (`12/16`, `400`) & `bodyMd` (`14/20`, `400`), `colors.onSurfaceVariant` |
| Action row / Summary card / Search | `colors.surfaceContainerLow`, `radii.md` (`12`), flat (zero shadow) |
| Primary action label (`Use current location`) | `labelLg` (`15/20`, `600`), light `colors.primaryHover` / dark `colors.primary` |
| `Current` pill badge | `colors.surfaceContainer`, `colors.onSurfaceVariant`, `radii.full`, `labelSm` |
| Unserviceable / Denied / Confirmed banners | `LahmBanner` (`warning` / `error` / `success`) |
| Confirm button | `LahmButton` `variant="primary"`, `minHeight: 48`, `loading` + tap lock |
| Spacing | `pageMargin: 16`, `gutterMd: 16`, `gutterCard: 12`, `gutterSm: 8` |

---

## 8. Backend & API Dependencies

| Need | Documented Endpoint | Live? | Auth | Notes |
| --- | --- | --- | --- | --- |
| Check serviceability | `GET /api/v1/service-areas/check` | No | Public/Guest | Query: `latitude`, `longitude` (or address/postal) → `{ serviceable, serviceAreaId?, serviceAreaName?, message? }`; invalidates Home queries on confirm |
| List saved addresses | `GET /api/v1/customer/addresses` | No | **Auth required** | Returns customer's saved addresses (`Home`/`Office`/`Other`, `isDefault`, coords); **never call when guest!** |
| **Address search / autocomplete** | **None documented** | No | Public | **Missing:** Maps/geocoding provider TBD (API Design §8). Use clean adapter returning `provider_unconfigured` honestly |
| **Reverse geocoding (pin/GPS → text)** | **None documented** | No | Public | `expo-location` `reverseGeocodeAsync` works on native as best-effort device helper, **never** authoritative for serviceability |

---

## 9. Interaction & Navigation Matrix

| Control | Action & Outcome | Edge Case / Guard |
| --- | --- | --- |
| Back arrow / Android back | `router.back()` without mutating `selectedLocation` | Discard draft cleanly |
| Search input | Debounced query (300ms) through geocoding adapter; clear button empties input | Shows honest unavailable/empty state if provider TBD |
| `Use current location` | Request foreground permission → fetch GPS → optional device reverse geocode → set draft location | Permission denied → inline alert + `Linking.openSettings()`; GPS disabled/timeout → recoverable error |
| Map pin / Re-center | Interactive when map provider connected; centers on draft coords | Provider unconfigured → clear non-deceptive slot, no fake interaction |
| Saved address row (Auth) | Sets draft location + highlights `Current` selection | Only visible/fetched when authenticated |
| `Edit` / `+ Add new` | Guarded until `CUS-LOC-002` route exists | Show honest inline message (`disabled` or toast — zero dead tap / zero crash) |
| `Confirm Location` | Calls `GET /api/v1/service-areas/check` → if serviceable, saves to `useCustomerHomeStore`, invalidates Home queries, `router.back()`; if unserviceable, shows warning banner + `"Continue Browsing"` (saves `serviceable: false` & pops); if API unconfigured/error, saves coordinates with **honest unverified warning** OR shows Retry (no fake "Confirmed!" message!) | Disabled while no draft selected or request in flight (duplicate-tap guard) |

---

## 10. Application States Covered
- Initial loading (saved addresses `LahmSkeleton` for authenticated users)
- Background / GPS loading (spinner inside `Use current location`, prevent duplicate taps)
- Serviceability check in flight (`Confirm Location` loading spinner)
- Success (brief confirmed banner + return to previous screen)
- Guest state (no saved addresses fetched; honest sign-in note)
- Empty saved addresses (authenticated user with 0 saved addresses → `LahmEmptyState`)
- Permission denied / GPS off / timeout (inline `LahmBanner` `tone="error"` + Open Settings hint)
- Outside service area (`LahmBanner` `tone="warning"` + `"Continue Browsing"` — **never traps user**)
- Offline / API error / Backend unconfigured (explicit error + Retry — **zero fake success or fake addresses**)
- Light & Dark themes (system default + manual override via `useLahmTheme()`)

---

## 11. Accessibility & Performance Requirements
- Every interactive control `>= 44×44` (`back`, `re-center`, `Edit`, `+ Add new`, clear search, saved rows, `Confirm Location`).
- Clear `accessibilityRole`, `accessibilityLabel`, and `accessibilityState` (`disabled`, `busy`, `selected` on active saved address).
- Permission denied & unserviceable alerts announce via `accessibilityLiveRegion="polite"`.
- Keyboard handling: `KeyboardAvoidingView` (`padding` on iOS) + `keyboardShouldPersistTaps="handled"` on `ScrollView`.
- Debounce search input (300ms); clean unmount cancellation for GPS / async checks; zero `FlatList` nested inside `ScrollView` (bounded saved-address list uses `.map()`).

---

## 12. Implementation Sequence (5 Small Batches)

| Batch | Focus | Expected Files | Acceptance Gate |
| --- | --- | --- | --- |
| **1** | Types, Geocoding Adapter & Service Layer | `src/features/location/types/location.types.ts`, `services/location.service.ts` | Zero `any`, zero fake addresses, documented endpoints only |
| **2** | GPS & Query Hooks | `src/features/location/hooks/useDeviceLocation.ts`, `useDeliveryLocation.ts` | Clean foreground-only GPS, denied/timeout handling, TanStack Query scoped to `isAuthenticated` |
| **3** | Modular Location Components | `src/features/location/components/*` (5 focused components) | `@lahm/tokens` & `@lahm/ui` only; `44×44` targets; no fake Chennai SVG map; Light & Dark |
| **4** | Rebuild `LocationScreen.tsx` & Wire Home Store | `src/features/location/screens/LocationScreen.tsx` | All §10 states work; Confirm updates `useCustomerHomeStore` + invalidates Home queries |
| **5** | Verification & Stitch Comparison | Static checks + Light/Dark visual check vs Stitch `node_11940334036696205903` | `tsc --noEmit` & `expo lint` pass; deviations reported honestly |

---

## 13. Testing Strategy & Acceptance Criteria
- **Static checks:** `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`), `npm --prefix frontend/apps/customer run lint`, zero forbidden hexes / `any` / fake Gandhi Nagar/Anna Nagar arrays. *(Note: No Jest/RNTL runner installed yet.)*
- **Functional:** Guests see zero fake saved addresses; `Use current location` requests foreground permission only & handles deny/error/success; `Confirm Location` guards duplicates, calls serviceability check, never fakes success when API is unconfigured, allows continuing to browse when unserviceable, and updates Home header location.
- **Visual vs Stitch:** Header, search bar, current-location card, map slot geometry, selected-address summary, saved-addresses divider layout, `Current` pill, and sticky primary `Confirm Location` footer match Stitch `node_11940334036696205903` in Light & Dark mode.

---

## 14. Risks, Unresolved Questions & Decisions Requiring Approval
1. **Map & Geocoding Provider (TBD):** Confirm keeping a **clean provider-neutral map slot** (zero fake Chennai street drawing, zero unapproved `react-native-maps` dependency added yet) until the Maps/Geocoding vendor is approved *(recommended)*.
2. **Backend Unconfigured Behavior on Confirm:** When `EXPO_PUBLIC_API_URL` is unset or `service-areas/check` fails, confirm **not** showing a fake "Confirmed — eligible!" banner — instead allow saving the draft coordinates as **unverified location** (or show Retry clearly). *(Recommended: explicit error + Retry when backend call fails; honest "unverified" notice when API URL is unset.)*
3. **Unserviceable Banner Tone:** Confirm using `tone="warning"` (`#9A5B00` / `#F5B841`) per Design System §1.2/§3.1 rather than Stitch HTML's `error` (`#BA1A1A`). *(Recommended for consistency with Home.)*
4. **`app.json` Location Permission Copy:** Approve a tiny follow-up edit changing `"find butcheries near you"` / always-and-when-in-use wording to **when-in-use only** covering Food, Meat, and Clothing.
5. **Unbuilt `CUS-LOC-002`:** Confirm `Edit` and `+ Add new` show a clean disabled/informational state until Add/Edit Delivery Address is built.
6. **Automated Test Runner:** Confirm Jest/RNTL remains a separate task.
