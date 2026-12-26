# Lahm Customer Category Results Screen (`CUS-CAT-001`) — Implementation Plan

> **Planning-Only Deliverable.** No application source files have been modified and no Stitch designs have been altered or regenerated. Approval is required before running the Execution Agent.

## Plain-English Overview (For Quick Review)

**What this screen does:** When a customer taps **Food**, **Meat**, or **Clothing** on Home, they land on **Category Results**. They see their delivery location and bag count at the top, can switch between the 3 categories instantly via tabs (**no Grocery**), search within that category, toggle between **All outlets** and **Open now**, and tap any shop to open its storefront.

**What's wrong with the current version in the repo:** It shows hardcoded fake shops with expiring external image links, a hardcoded address (`14 Gandhi Nagar, Adyar`), a fake cart badge stuck at **`2`** (must hide at `0`!), tiny unreadable `9–12px` fonts, light-mode-only colors, no loading/error/offline/unserviceable states, no pull-to-refresh, no clear-search button, and **only 1 shop (`Cedar & Hearth`) is even clickable**.

**What we are building:** A clean, production-ready, light-and-dark **Category Results** screen using the real Lahm Design System, synced to the customer's selected location and cart count, querying real nearby outlets from the backend (`GET /api/v1/outlets/nearby`), with honest empty/loading/error/unserviceable states and **zero fake shops or hardcoded badges**.

---

## Architecture Summary (For Product Owner Review)

- **Backend is the authority:** Open/closed status, ordering eligibility, delivery windows, and which outlets serve the customer's address all come from Lahm's server — never hardcoded on the phone.
- **Shared state, zero duplication:**
  - Delivery address comes from `useCustomerHomeStore.selectedLocation` (updated automatically when changed in `/location`).
  - Cart badge count reads the **guest count** (Zustand) when signed out, or the **server cart count** (TanStack Query) when signed in — and **hides at `0`**.
  - Nearby outlets use **TanStack Query** keyed by `(location, category)` so switching **Food ↔ Meat ↔ Clothing** caches cleanly without redundant calls.
- **Honest API limit noted:** `GET /api/v1/outlets/nearby` supports location + category, **but does not yet document a server-side item-search parameter (`q`)** inside a category. Filtering fetched outlets by name/description works locally today; searching *inside products* within a category is flagged as a contract gap.

### Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    subgraph App["Customer App (Phone)"]
        CAT["Category Results Screen (Light & Dark)"]
        STORE["Shared State (Location + Guest Cart Count)"]
        QUERY["Smart Data Cache (TanStack Query)"]
        LOC["Delivery Location (/location)"]
        OUTSCR["Outlet Storefront (/outlet/:id)"]
    end

    subgraph Shared["Shared Packages"]
        TOK["@lahm/tokens"]
        COMP["@lahm/ui (Text, Badge, SearchBar, Banner, States)"]
        API["@lahm/api (HTTP Client & Errors)"]
    end

    subgraph Backend["Lahm Backend (Not Live Yet)"]
        OUTAPI["GET /api/v1/outlets/nearby?category=..."]
        SVCAPI["GET /api/v1/service-areas/check"]
        CARTAPI["GET /api/v1/customer/cart (Auth)"]
        GAP["Gap: Server-side item search & openOnly filter"]
    end

    TOK --> COMP --> CAT
    STORE --> CAT
    CAT --> LOC
    CAT --> OUTSCR
    CAT --> QUERY --> API
    API --> OUTAPI
    API --> SVCAPI
    API --> CARTAPI
    API -.->|"Optional contract addition"| GAP
```

### User-Flow Diagram

```mermaid
flowchart TD
    IN["Opened from Home Category Tile or Deep Link (/category/Food)"] --> SCR["Category Results Screen"]
    SCR --> BACK["Back Button (Return to Home / Previous)"]
    SCR --> LOC["Header Address (Opens /location)"]
    SCR --> BAG["Header Bag + Badge (Hidden when 0)"]
    SCR --> TABS["Category Tabs: Food | Meat | Clothing"]
    SCR --> SRCH["Search Outlets / Items + Clear Button"]
    SCR --> FLT["Filter Pills: All outlets | Open now + Count"]
    SCR --> BAN["Warning Banner (Only if unserviceable - no button inside)"]
    SCR --> LIST["Scrollable 16:9 Outlet Cards (Open now / Closed)"]
    LIST -->|"Tap outlet"| ST["Outlet Storefront (/outlet/:outletId)"]
    LIST -->|"No match"| EMP["Empty State: Change location OR Reset filters"]
```

---

## 1. Scope & Objectives
- **Application:** Customer App (`frontend/apps/customer`).
- **Screen:** **Category Results** (`CUS-CAT-001`, P0).
- **Route:** `/category/[category]` ([`[category].tsx`](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/app/category/%5Bcategory%5D.tsx) → [CategoryResultsScreen.tsx](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/category/screens/CategoryResultsScreen.tsx)).
- **Entry Points:** Home category tiles (`Food`, `Meat`, `Clothing`) and cold-start deep links (`/category/:category`).
- **Exit Points:** Back button / Android back (pop, fallback to `/` on cold start); location row → `/location`; outlet card → `/outlet/[outletId]`; bag → safe guarded state until `CUS-CART-001` exists.
- **No Tab Bar:** Covers the Home tab bar when pushed (per [MOBILE-DESIGN.md](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/MOBILE-DESIGN.md) & Stitch).
- **Out of Scope:** `CUS-SEARCH-001/002`, `CUS-STORE-001`, `CUS-CART-001`, `Grocery`, ratings/reviews/discounts/sort sheets (not in Stitch Category Results!).

---

## 2. Repository Findings (Verified Current State)

| Area | Verified Finding | Classification |
| --- | --- | --- |
| **Stack & SDK** | Expo `58.0.22`, React `19.3.0`, RN `0.88.1`, TS `~6.0.3`, NativeWind `^4.2.6`, Expo Router `~58.0.29` | Confirmed |
| **Shared UI & Tokens** | `@lahm/tokens` (light/dark, `Manrope`, `Satisfy`, `Fira Code`) & `@lahm/ui` (`LahmText`, `LahmBadge`, `LahmSearchBar`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, `LahmSkeleton`, `useLahmTheme`) ready | Confirmed (Reuse!) |
| **Shared State & API** | [useCustomerHomeStore.ts](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/home/stores/useCustomerHomeStore.ts) holds `selectedLocation`, `guestDistinctCartCount`, `isAuthenticated`, `isOffline`; [homeDiscovery.service.ts](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/home/services/homeDiscovery.service.ts) already has `fetchNearbyOutlets`, `checkDeliveryServiceability`, `fetchAuthenticatedCartCount`, `isHomeBackendConfigured` | Confirmed (Reuse!) |
| **Existing Prototype** | [CategoryResultsScreen.tsx](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/category/screens/CategoryResultsScreen.tsx): hardcoded fake outlets w/ expiring `lh3.googleusercontent.com` URLs, hardcoded `"14 Gandhi Nagar, Adyar"`, cart badge stuck at **`2`**, light-only shim (`customer-design-tokens.ts`), tiny `9–12px` fonts, sub-44px filter pills & cart button, only `cedar-hearth` clickable, zero loading/error/offline/unserviceable/refresh/clear-search states | Confirmed (Replace!) |
| **Backend Status** | `backend/src/` is still the NestJS starter skeleton (zero live endpoints) | Confirmed |
| **Testing & Git** | `tsc --noEmit` & `expo lint` available; **no Jest/RNTL runner installed**. Preserve all pre-existing uncommitted deletions in git | Confirmed |

---

## 3. Stitch Project & Screen References (Read-Only)

| Reference | Identifier / Path | Retrieval Status |
| --- | --- | --- |
| **Stitch Project** | `Lahm` — Project ID: `6200892111371167617` | Verified |
| **Screen** | `Lahm — Category Results` — Screen ID: `node_11677181511860198475` (`390×1398`, `MOBILE`, `DESIGN`) | Verified via `get_screen` |
| **Design System** | `Lahm — Design System` — `assets/canvas_node_node_262284660945929843` | Verified |
| **Local HTML Export** | [lahm_category_results.html](file:///c:/Users/afriq/Documents/company/project-lahm/design_phase_outputs/ui_designs/customer/lahm_category_results.html) | Inspected (lines 1–360) |
| **Visual Screenshot** | User-uploaded screenshot (`media_1797760955366_c9b6a9d2.jpg`) | Inspected in full |
| **Dark Mode Variant** | Not present in Stitch | Derive strictly from `@lahm/tokens` `darkTheme` |

---

## 4. Relevant Requirements & Conflicts

### Confirmed Rules
- **Categories (`PLT-002`):** **Food**, **Meat**, **Clothing** only — **Grocery strictly excluded**.
- **Guest browsing (`CUS-001`, `PLT-013`):** Works without login; displays clearly when no outlets are open/available/serviceable.
- **Unserviceable address (`CUS-005`, `CUS-006`):** Warning banner at top when `serviceable === false`; browsing remains enabled; **NO separate "Change Address" button inside the banner** (use the header location row!).
- **Cart badge (`CUS-F07`):** Count of **distinct products** (incl. unavailable); **hidden when `0`**.
- **Honest delivery copy (`PLT-006`):** Variable realistic windows (`20–30 min delivery`, `Same-day delivery`, `Next-day delivery`); zero 10-min guarantees; zero ratings/discounts/loyalty invented.
- **Respectful imagery (Screen Inventory §8):** Zero animal/raw-meat imagery for Meat outlets (herbs, spice pairings, wrapped kraft/parchment parcels).
- **Light & Dark themes (SRS):** System default + manual override via `useLahmTheme()`.

### Conflicts / Gaps Flagged
1. **Unserviceable Banner (`CUS-006` vs Stitch):** Stitch HTML does not show the unserviceable banner; required whenever selected address returns `serviceable === false` (use `LahmBanner` `tone="warning"` with **zero** internal button).
2. **Item-Level Search Inside Category:** Stitch placeholder reads `"Search outlets or items in Food"`, yet `API Design §5.1` does **not** define a `q` item-search parameter on `GET /api/v1/outlets/nearby`. **Recommendation:** Filter fetched outlets locally by name/description/category today, and document backend `q` (outlet + product match) as an optional API enhancement.
3. **Cart Route Missing:** Header bag button has no `/cart` route yet — guard safely until `CUS-CART-001` exists.
4. **Closed Outlet Navigation:** Existing prototype disabled all outlets except `cedar-hearth`. **Fix:** Every outlet with a valid `id` opens `/outlet/[outletId]` so customers can inspect even closed outlets (per `CUS-001` / `PLT-013`, browsing stays enabled while checkout is blocked!).

---

## 5. Screen Structure (Matching Stitch `node_11677181511860198475`)

1. **Sticky Top Header (`surface`, bottom `1px` `outlineVariant`):**
   - Left: `44×44` circular back button (`surfaceContainerLow`, `arrow-back`).
   - Center (`flex: 1`, `minWidth: 0`): Active category title (`headlineSm`, e.g., `"Food"`) + pressable address sub-row (`location` pin in `colors.primary` + selected address or `"Select location"` in `bodySm` `onSurfaceVariant` + `chevron-down`) → pushes `/location`.
   - Right: `44×44` circular bag button (`surfaceContainerLow`, `bag-outline`) + `LahmBadge` top-right (**strictly hidden when `count === 0`**).
2. **Underline Category Tabs (`surface`, bottom `1px` `outlineVariant`):**
   - 3 horizontal tabs: **Food**, **Meat**, **Clothing** (`minHeight: 44`, `gap: 24`, active bottom border `2px` `colors.primary`, active text `labelLg` in `colors.primaryHover` light / `colors.primary` dark; inactive `colors.onSurfaceVariant`).
3. **Optional Unserviceable / Offline Banner:** Below tabs / top of list header — `LahmBanner` (`tone="warning"`), **no** internal button when unserviceable.
4. **List Header (inside `FlatList` `ListHeaderComponent`):**
   - **Search Input:** `LahmSearchBar` (`surfaceContainerLow`, `radii.md`, height `48`, placeholder `` `Search outlets or items in ${activeCategory}` ``, trailing clear button when `query.length > 0`).
   - **Filter Row:** Left pill group (**`All outlets`**, **`Open now`** — active: `colors.primary` / `onPrimary`; inactive: `surfaceContainerLow` / `onSurface`; `radii.full`, `minHeight: 36` wrapped with `hitSlop={4}` for `44px` tap target!) + Right outlet count (`bodySm`, `onSurfaceVariant`, `tabularNums`, e.g., `"4 outlets"` / `"1 outlet"`).
5. **Outlet List (`FlatList`, `gap: 20` / `marginBottom: 20`):**
   - Flat borderless editorial cards (`radii.md` image with `aspectRatio: 16/9`, `expo-image` `contentFit="cover"`).
   - Title row: Outlet name · locality (`titleMd`, `onSurface`, `flex: 1`, `numberOfLines={1}`) + status label (`labelSm`, **`Open now`** in `primaryHover`/`primary` or **`Closed`** in `onSurfaceVariant`).
   - Detail line: `category • description` (`bodySm`, `onSurfaceVariant`, `numberOfLines={1}`).
   - Delivery/hours line: honest delivery window or opening time (`bodySm`, `onSurfaceVariant`).
6. **States inside `FlatList`:** Geometry-matched `LahmSkeleton` while loading; `LahmEmptyState` (or Stitch dual-button empty card with **`Change delivery location`** primary → `/location` + **`Reset filters`** secondary); `LahmErrorState` with **Retry**; pull-to-refresh (`RefreshControl` `colors.primary`).

---

## 6. Component Architecture

- **Reuse from `@lahm/ui`:** `LahmText`, `LahmButton`, `LahmBadge`, `LahmSearchBar`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, `LahmSkeleton`, `useLahmTheme()`.
- **Reuse from Customer App:** `useCustomerHomeStore`, `homeDiscovery.service.ts` (add optional `category?: LaunchCategoryName` param to `fetchNearbyOutlets` — backward-compatible with Home!), `checkDeliveryServiceability`, `fetchAuthenticatedCartCount`, `isHomeBackendConfigured`.
- **New Focused Components (`src/features/category/components/`):**
  1. `CategoryHeader.tsx` — back button, category title + location trigger, circular bag button + conditional `LahmBadge`
  2. `CategoryTabs.tsx` — Food / Meat / Clothing underline tablist
  3. `CategoryFilterBar.tsx` — `All outlets` / `Open now` pill toggle + `tabularNums` count
  4. `CategoryOutletCard.tsx` — flat `16:9` outlet card (clickable for **all** outlets with valid `id`)
  5. `CategoryLoadingSkeleton.tsx` — tonal `LahmSkeleton` matching `16:9` cards
- **New Data/Hook Files (`src/features/category/`):**
  - `types/category.types.ts` (strict TS reusing `LaunchCategoryName`, `HomeOutletSummary`, zero `any`)
  - `hooks/useCategoryOutlets.ts` (TanStack Query keyed by `['category', 'outlets', activeCategory, locKey]` + reuses Home's `serviceability` & `cart` queries!)

---

## 7. Design-System Specifications

| Element | Approved Token / Value |
| --- | --- |
| Surface / Dividers | `colors.surface` (`#FFFFFF` / `#111413`), `1px` `colors.outlineVariant` |
| Back / Bag circular buttons | `colors.surfaceContainerLow`, `radii.full`, `44×44` |
| Title | `headlineSm` (`19/26`, `600`, `colors.onSurface`) |
| Location row | `location` pin (`14`, `colors.primary`) + `bodySm` `colors.onSurfaceVariant` + `chevron-down` (`14`) |
| Cart badge | `LahmBadge` (`colors.primary` / `onPrimary`) — **hidden when `count === 0`** |
| Category tabs | `labelLg` (`15/20`, `600`), `minHeight: 44`, `2px` bottom indicator `colors.primary` |
| Search bar | `LahmSearchBar` (`surfaceContainerLow`, `radii.md`, height `48`) |
| Filter pills | `radii.full`, `labelSm` (`12/16`, `600`), active `primary`/`onPrimary`, inactive `surfaceContainerLow`/`onSurface` |
| Count label | `bodySm` (`12/16`), `colors.onSurfaceVariant`, **`tabularNums`** |
| Outlet image | `aspectRatio: 16 / 9`, `radii.default` (`8`) or `radii.md` (`12`), flat (zero shadow) |
| Outlet name / status | `titleMd` (`15/20`, `600`, `onSurface`) / `labelSm` (`primaryHover` or `onSurfaceVariant`) |
| Outlet detail / delivery | `bodySm` (`12/16`, `400`, `onSurfaceVariant`) |
| Spacing | `pageMargin: 16`, `gutterMd: 16`, `gutterSm: 8`, `section: 28` (list gap `20`) |

---

## 8. Backend & API Dependencies

| Need | Documented Endpoint | Live? | Query / Notes |
| --- | --- | --- | --- |
| Outlets by category & location | `GET /api/v1/outlets/nearby` | No | Params: `lat`, `lng`, `postalCode`, `category` (`Food`/`Meat`/`Clothing`) |
| Serviceability check | `GET /api/v1/service-areas/check` | No | Shared query cache with Home |
| Auth cart count | `GET /api/v1/customer/cart` | No | Shared query cache with Home; guest = Zustand |
| **Outlet + item search `q` & `openOnly` server filter** | **Not documented** | No | **Optional contract gap** — client-filters fetched outlets cleanly today |

*(Note: Ensure `HomeOutletSummary` or `CategoryOutletItem` handles optional `description` & `openingInfo` gracefully without inventing fake strings when omitted by the API!)*

---

## 9. Interaction & Navigation Matrix

| Control | Action | Edge Case |
| --- | --- | --- |
| Back arrow / Android back | `router.canGoBack() ? router.back() : router.replace('/')` | Safe cold-start deep link fallback |
| Header location row | `router.push('/location')` | Shows `"Select location"` if none set |
| Bag button | Safe guarded feedback until `CUS-CART-001` exists | Badge strictly hidden at `0` |
| Category tab (`Food`/`Meat`/`Clothing`) | Switch `activeCategory`, call `router.setParams({ category })`, clear/keep search cleanly (keep `openOnly` filter!) | Case-insensitive route param normalization; fallback to `'Food'` on unknown slug (e.g., `/category/Grocery` → `'Food'`) |
| Search input & clear | Debounced local filter over loaded outlets; clear icon resets `query` | Keyboard-friendly (`keyboardShouldPersistTaps="handled"`) |
| `All outlets` / `Open now` pills | Toggle `openOnly` filter; updates `accessibilityState={{ selected }}` and count | Instant toggle |
| Outlet card | `router.push({ pathname: '/outlet/[outletId]', params: { outletId: item.id } })` | Works for **both** open and closed outlets! |
| Empty state buttons | `Change delivery location` → `/location`; `Reset filters` → clear `query` & `openOnly` | Single clear recovery path |
| Pull to refresh | `RefreshControl` refetches outlets + serviceability | Shows offline banner if offline |

---

## 10. Application States Covered
- Initial loading (`CategoryLoadingSkeleton` — 3 tonal `16:9` cards)
- Pull-to-refresh (content stays visible + `colors.primary` spinner)
- Category switch loading (smooth placeholder or `keepPreviousData: false` so Food outlets never flash under Meat!)
- Empty results (dual actions: **Change delivery location** + **Reset filters**)
- Backend unconfigured (`EXPO_PUBLIC_API_URL` unset → honest notice, zero fake outlets!)
- API error (`LahmErrorState` + explicit **Retry**)
- Offline banner (`LahmBanner` `tone="warning"`)
- Unserviceable address (`LahmBanner` `tone="warning"`, **no** internal button)
- No location selected (`"Select location"` in header; outlets fetch still works without coords or prompts cleanly)
- Light & Dark themes (system default + manual override)

---

## 11. Accessibility & Performance
- Every tappable element `>= 44×44` (use `hitSlop={4}` on `36px` visual filter pills so they look exact to Stitch while remaining 44px accessible!).
- Proper roles: `tablist` / `tab` + `accessibilityState={{ selected }}`, `button`, `header`, `liveRegion="polite"` on count/empty/error notices.
- `FlatList` (NOT `ScrollView` + `.map()`!) with stable `keyExtractor`, memoized `renderItem` / `CategoryOutletCard`, `expo-image` (`contentFit="cover"`, `transition={150}`, `cachePolicy="memory-disk"`).
- Query caching per `(category, locKey)` (`staleTime: 2 min`).

---

## 12. Implementation Sequence (5 Small Batches)

| Batch | Focus | Expected Files | Gate |
| --- | --- | --- | --- |
| **1** | Extend `fetchNearbyOutlets` & Category Types | `homeDiscovery.service.ts` (optional `category` param), `src/features/category/types/category.types.ts` | Backward compatible w/ Home; zero `any` |
| **2** | Query Hook | `src/features/category/hooks/useCategoryOutlets.ts` | Reuses Home store + cache keys; handles unconfigured/error/empty |
| **3** | 5 Focused Components | `src/features/category/components/*` | `@lahm/tokens`/`@lahm/ui` only; `44×44`; `expo-image`; Light & Dark |
| **4** | Rebuild `CategoryResultsScreen.tsx` | `src/features/category/screens/CategoryResultsScreen.tsx` | Zero fake outlets / badge `2` / `lh3` URLs; all §10 states |
| **5** | Verify & Compare vs Stitch | `tsc --noEmit`, `expo lint`, Home regression check, Light/Dark vs Stitch | 0 errors; honest gap report |

---

## 13. Testing Strategy & Acceptance Criteria
- **Static checks:** `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`), `npm --prefix frontend/apps/customer run lint`, zero hardcoded hexes / `any` / `lh3.googleusercontent.com` / fake outlet fixtures / hardcoded badge `2` / `Grocery`. *(Note: No Jest/RNTL runner installed yet.)*
- **Functional:** Cold-start `/category/Meat` opens Meat tab; unknown category (e.g., `/category/Grocery`) falls back to `Food`; cart badge hides at `0`; unserviceable banner has zero internal button; `Open now` hides closed outlets & updates `tabularNums` count; every outlet card navigates to `/outlet/[outletId]`; empty state offers both actions; pull-to-refresh & Retry work; Home still builds with zero regression.
- **Visual vs Stitch:** Header, underline tabs (`Food | Meat | Clothing`), search bar, pill filters + count, and flat `16:9` outlet cards match Stitch `node_11677181511860198475` in Light & Dark mode.

---

## 14. Risks, Unresolved Questions & Decisions Requiring Approval
1. **Item-Level Search Inside Category:** Confirm filtering fetched outlets locally until backend supports a `q` (outlet + product match) parameter on `GET /api/v1/outlets/nearby` *(recommended)*.
2. **Closed Outlet Tap Behavior:** Confirm letting customers tap **Closed** outlets to view menus (browsing allowed, ordering blocked), instead of disabling them like the old prototype *(recommended per `CUS-001`/`PLT-013`)*.
3. **Cart Badge / Bag Action:** Confirm safe guarded state until `CUS-CART-001` is implemented.
4. **Filter Pill Touch Height:** Stitch renders `36px` tall pills; keep visual `36px` height with `hitSlop={4}` to hit `44×44` accessibility target.
5. **No Automated Test Runner Yet:** Remains a separate task.
