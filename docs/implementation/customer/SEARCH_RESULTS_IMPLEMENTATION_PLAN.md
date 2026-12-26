# Lahm Customer Search Results & Filters (`CUS-SEARCH-002`) — Implementation Plan

> **Planning-Only Deliverable.** No application source files have been modified and no Stitch designs have been altered or regenerated. Approval is required before running the Execution Agent.

## Plain-English Overview (For Quick Review)

**What this screen does:** Tapping the search bar on Home (or links like *See all* / *Browse all*) opens **Search Results & Filters**. Customers type what they want, switch cleanly between **Products** and **Outlets** tabs, open a native bottom sheet to filter by **Category** (**Food, Meat, Clothing — no Grocery**) and **Availability**, sort results (**Relevance**, **Price Low→High**, **Price High→Low**), and tap any product or shop to open its storefront.

**What's wrong with the current version in the repo:** It is a 756-line single file packed with hardcoded fake results and expiring web images, defaults the search box to `"Adyar"`, hardcodes the address (`14 Gandhi Nagar, Adyar`), fakes a loading delay with a timer, locks the filter sheet to **light mode only** (`colorScheme="light"`), and has no API error, offline, pull-to-refresh, or unserviceable-address states.

**What we are building:** A clean, modular, light-and-dark **Search Results & Filters** screen keeping the great **native bottom sheet** (`@expo/ui` `BottomSheet`), wired to the shared location state (`useCustomerHomeStore`), typed honestly around the missing backend search contract, with **zero fake results or invented API URLs**.

---

## Architecture Summary (For Product Owner Review)

- **Backend is the authority:** Search relevance, availability, open/closed status, prices, and sorting belong on Lahm's server — never hardcoded fake arrays on the phone.
- **Keep what already works:** Reuse the existing native `@expo/ui` `BottomSheet` (`FilterSortSheet.tsx`), `useCustomerHomeStore` (selected address), `checkDeliveryServiceability`, `formatInrPrice`, `@lahm/ui`, and `@lahm/tokens`.
- **Important API gap caught:** `API & Integration Design` has **no documented global search endpoint** yet (no `/api/v1/search` for searching across both Products & Outlets). We isolate the search call inside a clean typed service layer returning `pending_contract` / honest empty states for Products (and optionally querying `GET /api/v1/outlets/nearby` for Outlets when live) — **zero invented URLs, zero fake results**.
- **Smart Sort Rule:** Price sorting (`Low to High` / `High to Low`) only applies to **Products** (outlets don't have a single price).

### Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    subgraph App["Customer App (Phone)"]
        SR["Search Results Screen (Light & Dark)"]
        SHEET["Native Filter & Sort Sheet (@expo/ui BottomSheet)"]
        LOC["Delivery Location (/location)"]
        STORE["Shared Location (useCustomerHomeStore)"]
        OUT["Outlet Storefront (/outlet/:id)"]
        QUERY["Smart Data Cache (TanStack Query)"]
    end

    subgraph Shared["Shared Packages"]
        TOK["@lahm/tokens"]
        COMP["@lahm/ui (Text, Badge, SearchBar, Banner, States)"]
        API["@lahm/api (HTTP Client & Errors)"]
    end

    subgraph Backend["Lahm Backend (Not Live Yet)"]
        OUTAPI["GET /api/v1/outlets/nearby (Outlets tab base)"]
        SVCAPI["GET /api/v1/service-areas/check"]
        GAP["Missing Contract: Global Search API (Products + Outlets + Filters + Sort)"]
    end

    TOK --> COMP --> SR
    TOK --> COMP --> SHEET
    SHEET --> SR
    STORE --> SR
    SR --> LOC
    SR --> OUT
    SR --> QUERY --> API
    API --> OUTAPI
    API --> SVCAPI
    API -.->|"Needs API approval & build"| GAP
```

### User-Flow Diagram

```mermaid
flowchart TD
    IN["From Home Search Bar / See All / Deep Link (/search?q=...)"] --> SCR["Search Results Screen"]
    SCR --> BACK["Back Button (Return to Home)"]
    SCR --> INP["Search Input + Clear Button"]
    SCR --> LOC["Location Context Row (Opens /location) + Result Count"]
    SCR --> TABS["Tabs: Products | Outlets"]
    SCR --> BAR["Filter Chips: Filters (w/ badge) | Sort | Active Removable Pills"]
    BAR --> SH["Native Bottom Sheet: Category | Availability | Sort | Reset | Apply"]
    SCR --> BAN["Warning Banner (Only if unserviceable - no button inside)"]
    SCR --> LIST["Results List (80x80 Thumbnails, Hairline Dividers)"]
    LIST -->|"Tap item/outlet"| ST["Outlet Storefront (/outlet/:outletId)"]
    LIST -->|"No match"| EMP["Empty State + Reset filters"]
```

---

## 1. Scope & Objectives
- **Application:** Customer App (`frontend/apps/customer`).
- **Screen:** **Search Results & Filters** (`CUS-SEARCH-002`, P1 — `Proposed` in Screen Inventory).
- **Route:** `/search` ([search.tsx](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/app/search.tsx) → [SearchResultsScreen.tsx](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/search/screens/SearchResultsScreen.tsx)).
- **Entry Points:** Home search bar, `See all` / `Browse all` / `View merchants`, deep link `/search?q=...`.
- **Exit Points:** Back arrow / Android back (pop, fallback to `/`); location link → `/location`; product or outlet row → `/outlet/[outletId]` *(until `CUS-PRODUCT-001` exists)*.
- **No Tab Bar:** Covers Home tab bar (per [MOBILE-DESIGN.md](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/MOBILE-DESIGN.md) & Stitch).
- **Out of Scope:** Separate recent-search history screen (`CUS-SEARCH-001`), `CUS-PRODUCT-001`, `CUS-CART-001`, `Grocery`, ratings/reviews/coupons.

---

## 2. Repository Findings (Verified Current State)

| Area | Verified Finding | Classification |
| --- | --- | --- |
| **Stack & SDK** | Expo `58.0.22`, React `19.3.0`, RN `0.88.1`, TS `~6.0.3`, NativeWind `^4.2.6`, `@expo/ui` `~58.0.26`, `expo-haptics` | Confirmed |
| **Existing [FilterSortSheet.tsx](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/search/components/FilterSortSheet.tsx)** | Uses native `@expo/ui` `BottomSheet`, `Host`, `RNHostView` + haptics. **Bugs:** hardcoded `colorScheme="light"`, uses light-only `customer-design-tokens.ts` shim, `minHeight: 38` chips | Confirmed (Upgrade!) |
| **Existing [SearchResultsScreen.tsx](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/search/screens/SearchResultsScreen.tsx)** | 756-line monolith; imports fake `searchFixtures.ts` + expiring `lh3` URLs; defaults query to `'Adyar'`; hardcodes `"14 Gandhi Nagar, Adyar"`; fakes tab loading w/ `setTimeout(180)`; light-only shim; zero error/skeleton/refresh/offline/unserviceable states | Confirmed (Refactor & Replace!) |
| **Existing Shared Infrastructure** | `useCustomerHomeStore`, `homeDiscovery.service.ts` (`fetchNearbyOutlets`, `checkDeliveryServiceability`, `isHomeBackendConfigured`), `formatInrPrice`, `@lahm/api`, `@lahm/ui`, `@lahm/tokens` | Confirmed (Reuse!) |
| **Backend Status** | `backend/src/` is still the NestJS starter skeleton (zero live endpoints) | Confirmed |
| **Testing & Git** | `tsc --noEmit` & `expo lint` available; **no Jest/RNTL runner installed**. Preserve all pre-existing uncommitted deletions in git | Confirmed |

---

## 3. Stitch Project & Screen References (Read-Only, Minimal MCP Usage)

| Reference | Identifier / Path | Retrieval Status |
| --- | --- | --- |
| **Stitch Project** | `Lahm` — Project ID: `6200892111371167617` | Verified |
| **Screen** | `Lahm — Search Results & Filters` — Screen ID: `node_15339788851886135437` (`390×884`, `MOBILE`, `DESIGN`) | Verified via **1** `get_screen` call (minimal MCP usage) |
| **Design System** | `assets/canvas_node_node_262284660945929843` | Reused from prior lookup |
| **Local HTML Export** | [lahm_search_results_filters.html](file:///c:/Users/afriq/Documents/company/project-lahm/design_phase_outputs/ui_designs/customer/lahm_search_results_filters.html) | Inspected (lines 1–500) |
| **Visual Screenshot** | User-uploaded screenshot (`media_1797773505299_283c1cc1.png`) | Inspected in full |
| **Dark Mode Variant** | Not present in Stitch | Derive strictly from `@lahm/tokens` `darkTheme` |

---

## 4. Relevant Requirements & Conflicts

### Confirmed Rules
- **Categories (`PLT-002`):** `All`, **Food**, **Meat**, **Clothing** only (**Grocery excluded**).
- **Guest browsing (`CUS-001`, `PLT-013`):** Works without login; shows honest empty/unavailable states.
- **Unserviceable address (`CUS-005`, `CUS-006`):** Warning `LahmBanner` (`tone="warning"`) when `serviceable === false`; **NO separate "Change Address" button inside the banner**.
- **Separated Tabs:** `Products` vs `Outlets` (per Stitch HTML comment & design).
- **Honest pricing & imagery:** `INR ₹` `tabularNums` (`formatInrPrice`), variable delivery windows, zero animal/raw-meat imagery, zero ratings/discounts/loyalty.
- **Light & Dark themes (SRS):** System default + manual override (including inside `FilterSortSheet`!).

### Conflicts / Gaps Flagged
1. **No Global Search Endpoint (Critical):** `API & Integration Design` does **not** define a global product + outlet search API (`GET /api/v1/search`). **Recommendation:** Model `searchProducts` as a clean `pending_contract` slot (zero invented URLs, zero fake results!), and wire `Outlets` tab to documented `GET /api/v1/outlets/nearby` (with optional local query/category/open filter over fetched outlets).
2. **Default Search Query:** Prototype defaults to `'Adyar'`; production must default to `params.q ?? ''` (never pre-fill a fake locality!).
3. **Price Sort on Outlets Tab:** Price sorting (`price-asc` / `price-desc`) has no meaning for Outlets. **Recommendation:** Only display/apply price-sort options when `activeTab === 'products'` (or show neutral note on Outlets tab and reset sort to `relevance`).
4. **Unused `searchFixtures.ts`:** Stop importing it completely; leave file cleanup noted cleanly in report rather than unexpected deletions.
5. **Product Row Navigation:** `CUS-PRODUCT-001` does not exist yet — tapping a product navigates to `/outlet/[outletId]` (matching `MOBILE-DESIGN.md`!).

---

## 5. Screen Structure (Matching Stitch `node_15339788851886135437`)

1. **Sticky Search Header (`surface`, bottom `1px` `outlineVariant`):**
   - Row 1: `44×44` circular back button (`surfaceContainerLow`, `arrow-back`) + `LahmSearchBar` (`flex: 1`, `minHeight: 44`, `surfaceContainerLow`, placeholder `"Search food, meat, clothing, or outlets"`, trailing clear button when `query.length > 0`).
   - Row 2 (context line): Pressable location pin (`colors.primary`) + selected address or `"Select location"` (`bodySm`, `onSurfaceVariant`, → `/location`) | Right result count (`bodySm`, `onSurfaceVariant`, `tabularNums`, e.g., `"4 products"` / `"2 outlets"`).
2. **Underline Result-Type Tabs (`surface`, bottom `1px` `outlineVariant`):** `Products` | `Outlets` (`minHeight: 44`, `gap: 24`, `2px` bottom border `colors.primary`, active `labelLg` `primaryHover`/`primary`).
3. **Optional Unserviceable / Offline Banner:** `LahmBanner` (`tone="warning"`), **no** internal button when unserviceable.
4. **Filter & Sort Chip Bar (horizontal `ScrollView`, no scrollbar):**
   - **`Filters`** outlined pill (`tune`/options icon in `colors.primary` + `labelSm` + numeric `LahmBadge` count when `activeFilterCount > 0`).
   - **`Sort: ...`** tonal pill (`surfaceContainerLow`, `swap-vertical` icon + current sort label).
   - **Active removable filter pills** (filled `colors.primary`/`onPrimary` with trailing `close` icon) for active Category (`Food`/`Meat`/`Clothing`) and Availability (`Available now` / `Open now`).
5. **Results List (`FlatList`, hairline `outlineVariant` dividers top/between/bottom):**
   - **Product row:** Left `80×80` thumbnail (`radii.default`, `expo-image`, `opacity: 0.6` when unavailable); Right title (`titleMd`, muted if unavailable), `"{outlet} • {category}"` (`bodySm`, `onSurfaceVariant`), price (`titleMd`, `tabularNums`, `formatInrPrice`) + `Available` (`primaryHover`/`primary`) or `Unavailable` (`onSurfaceVariant`).
   - **Outlet row:** Left `80×80` thumbnail; Right title + `Open now` / `Closed` (`labelSm`), category (`bodySm`), delivery window (`bodySm`).
6. **Native Filter & Sort Bottom Sheet (`FilterSortSheet.tsx`, `@expo/ui` `BottomSheet`):**
   - Header (`"Filters & Sort"` `headlineSm` + `44×44` close button).
   - **Category** chips (`All`, `Food`, `Meat`, `Clothing`).
   - **Availability** chips (`Show all`, `Available / Open now`).
   - **Sort by** chips (`Relevance`, plus `Price: Low to High` / `Price: High to Low` on `Products` tab).
   - Footer (`borderTop` `outlineVariant`): `Reset` (`secondary` `LahmButton`) + `Apply` (`primary` `LahmButton`).

---

## 6. Component Architecture

- **Reuse from `@lahm/ui`:** `LahmText`, `LahmButton`, `LahmBadge`, `LahmSearchBar`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, `LahmSkeleton`, `useLahmTheme()`.
- **Reuse from Customer App:** `useCustomerHomeStore`, `homeDiscovery.service.ts` (`fetchNearbyOutlets`, `checkDeliveryServiceability`, `isHomeBackendConfigured`), `formatInrPrice`, native `@expo/ui` `BottomSheet` in `FilterSortSheet.tsx`.
- **Decompose `src/features/search/` cleanly:**
  1. `types.ts` — update to strict TS (`numeric(12,2)` price `string | number`, `LaunchCategoryName`, `SearchContractStatus`, zero `any`).
  2. `services/search.service.ts` — documented `fetchNearbyOutlets` bridge for Outlets + explicit `pending_contract` slot for global product/outlet search (**zero invented URLs**).
  3. `hooks/useSearchResults.ts` — TanStack Query + 300ms debounced query + local filter/sort derivation + shared serviceability cache + `RefreshControl`.
  4. `components/SearchHeader.tsx` — back, `LahmSearchBar`, location row, `tabularNums` count.
  5. `components/SearchTabs.tsx` — `Products` | `Outlets` underline tablist.
  6. `components/SearchFilterBar.tsx` — `Filters` (with badge), `Sort`, removable active chips.
  7. `components/SearchResultRow.tsx` — memoized Product & Outlet rows (`80×80` thumbnail).
  8. `components/SearchLoadingSkeleton.tsx` — 4 tonal `80×80` row placeholders.
  9. `components/FilterSortSheet.tsx` — upgrade existing native `@expo/ui` sheet to `useLahmTheme()` (`colorScheme={resolvedScheme}`), `@lahm/tokens`, `LahmText`, `LahmButton`, `44×44` hit targets, Products-only price sort!

---

## 7. Design-System Specifications

| Element | Approved Token / Value |
| --- | --- |
| Background / Dividers | `colors.surface` (`#FFFFFF` / `#111413`), `1px` `colors.outlineVariant` |
| Back button | `44×44`, `radii.full`, `colors.surfaceContainerLow` |
| Search input | `LahmSearchBar` (`surfaceContainerLow`, `radii.md`, height `44–48`) |
| Location / Count | `bodySm` (`12/16`), `colors.onSurfaceVariant`, `tabularNums` on count |
| Tabs | `labelLg` (`15/20`, `600`), `minHeight: 44`, `2px` border `colors.primary` |
| Filter / Sort pills | `radii.full`, visual `minHeight: 36` + `hitSlop={4}`, `labelSm` |
| Thumbnails | `80×80`, `radii.default` (`8`), `surfaceContainerLow` bg, `opacity: 0.6` when unavailable |
| Row title / price | `titleMd` (`15/20`, `600`, `onSurface`, `tabularNums` on `₹`) |
| Status / Meta | `labelSm` (`Open now`/`Available` in `primaryHover`/`primary`, `Closed`/`Unavailable` in `onSurfaceVariant`); `bodySm` meta |
| Bottom Sheet | `@expo/ui` `BottomSheet`, `colorScheme={resolvedScheme}`, `colors.surface`, `LahmButton` footer |

---

## 8. Backend & API Dependencies

| Need | Documented Endpoint | Live? | Notes |
| --- | --- | --- | --- |
| Outlets tab baseline | `GET /api/v1/outlets/nearby` | No | Params: `lat`, `lng`, `postalCode`, optional `category` |
| Serviceability check | `GET /api/v1/service-areas/check` | No | Shared query cache with Home |
| **Global Search (`Products` + `Outlets` + `q` + `sort`)** | **None documented** | No | **Missing API contract** — keep as explicit `pending_contract` slot |

---

## 9. Interaction & Navigation Matrix

| Control | Behavior | Edge Case |
| --- | --- | --- |
| Back arrow / Android back | `router.canGoBack() ? router.back() : router.replace('/')` | Safe cold-start fallback |
| Search input & clear | Debounced (300ms) query; clear empties query & refocuses input | Defaults to `params.q ?? ''` (NOT `'Adyar'`) |
| Location row | `router.push('/location')` | `"Select location"` if unset |
| `Products` / `Outlets` tabs | Instant state switch (no fake 180ms `setTimeout`!) | Reset `price-asc`/`price-desc` sort to `relevance` on Outlets tab if unsupported |
| `Filters` / `Sort` pills | Opens native `@expo/ui` `FilterSortSheet` | Draft state resets on dismiss without Apply |
| Active removable chips | Clears that individual filter immediately | Updates badge count & list immediately |
| Product / Outlet row | `router.push({ pathname: '/outlet/[outletId]', params: { outletId } })` | Works for open/closed & available/unavailable |
| Empty state `Reset filters` | Resets `query`, `category`, `availability`, `sortBy` | Single clear recovery path |
| Pull to refresh | `RefreshControl` refetches active queries | Offline shows warning banner |

---

## 10. Application States Covered
- Initial loading (`SearchLoadingSkeleton` — 4 tonal `80×80` rows)
- Pull-to-refresh (`RefreshControl` `colors.primary`)
- Empty results (`"No matching results"` + **`Reset filters`**)
- Contract pending (`Products` global search API unavailable → honest notice, zero fake items!)
- Backend unconfigured (`EXPO_PUBLIC_API_URL` unset → honest notice, zero fake items!)
- API error (`LahmErrorState` + explicit **Retry**)
- Offline (`LahmBanner` `tone="warning"`)
- Unserviceable address (`LahmBanner` `tone="warning"`, **no** internal button)
- Light & Dark themes (including **`FilterSortSheet` `colorScheme`**!)

---

## 11. Accessibility & Performance
- Every control `>= 44×44` (`hitSlop={4}` on `36px` visual chips).
- Roles: `tablist`/`tab` + `selected`, `button`, `search`, `liveRegion="polite"` on count/empty/error.
- 300ms debounced search; `FlatList` with `keyboardShouldPersistTaps="handled"`, `keyboardDismissMode="on-drag"`, memoized `SearchResultRow`, `expo-image` (`recyclingKey`, `contentFit="cover"`, `transition={150}`).
- Preserve native `@expo/ui` `BottomSheet` + `expo-haptics` (zero new dependencies).

---

## 12. Implementation Sequence (5 Small Batches)

| Batch | Focus | Expected Files | Gate |
| --- | --- | --- | --- |
| **1** | Types & Search Service | `src/features/search/types.ts`, `services/search.service.ts` | Zero `any`, zero fake arrays, explicit `pending_contract` slot |
| **2** | Search Hook | `src/features/search/hooks/useSearchResults.ts` | Debounce 300ms, TanStack Query, shared Home store/serviceability |
| **3** | Upgrade `FilterSortSheet` + 5 Components | `components/FilterSortSheet.tsx`, `SearchHeader.tsx`, `SearchTabs.tsx`, `SearchFilterBar.tsx`, `SearchResultRow.tsx`, `SearchLoadingSkeleton.tsx` | Full Light & Dark (incl. native sheet `colorScheme`), `44×44`, `@lahm/tokens`/`@lahm/ui` only |
| **4** | Rebuild `SearchResultsScreen.tsx` | `screens/SearchResultsScreen.tsx` | Removes fake fixtures, `'Adyar'` default, fake `setTimeout`; all §10 states |
| **5** | Verify & Compare vs Stitch | `tsc --noEmit`, `expo lint`, static checks, Light/Dark vs Stitch | 0 errors; honest gap report |

---

## 13. Testing Strategy & Acceptance Criteria
- **Static checks:** `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`), `npm --prefix frontend/apps/customer run lint`, zero `searchFixtures` imports, zero `lh3.googleusercontent.com`, zero hardcoded hexes, zero `any`, zero `Grocery`, zero `colorScheme="light"` hardcoding, zero `setTimeout` fake loading. *(No Jest/RNTL runner installed yet.)*
- **Functional:** Default query `''` (or `params.q`); clear refocuses; `Products`/`Outlets` tabs switch cleanly; `FilterSortSheet` respects dark/light mode, drafts cancel on dismiss, Reset/Apply work, active chips remove individually; price sort applies to Products only; unserviceable banner has no internal button; rows navigate to `/outlet/[outletId]`.
- **Visual vs Stitch:** Header, context line, `Products | Outlets` tabs, horizontal filter/sort chips, `80×80` hairline rows, and bottom sheet match Stitch `node_15339788851886135437` in Light & Dark mode.

---

## 14. Risks, Unresolved Questions & Decisions Requiring Approval
1. **Missing Global Search API (`API Design` gap):** Confirm keeping `Products` search as an honest `pending_contract` slot and wiring `Outlets` to documented `GET /api/v1/outlets/nearby` (with zero fake results) until a global `/api/v1/search` contract is approved *(recommended)*.
2. **Default Empty Query:** Confirm changing default query from `'Adyar'` → `params.q ?? ''` *(recommended)*.
3. **Price Sort on Outlets Tab:** Confirm hiding/scoping `Price: Low to High` / `Price: High to Low` to `Products` tab only *(recommended)*.
4. **Unused `searchFixtures.ts`:** Stop importing it everywhere; confirm whether to delete `src/features/search/data/searchFixtures.ts` now or keep untouched until cleanup.
5. **No Automated Test Runner Yet:** Remains a separate task.
