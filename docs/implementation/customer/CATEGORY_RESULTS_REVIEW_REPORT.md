# Lahm Customer App — Category Results (`CUS-CAT-001`) Review Report

**Review Date:** 2026-12-20  
**Reviewer Role:** Independent UI Review & Quality Assurance Agent  
**Application:** Customer App (`frontend/apps/customer`)  
**Screen:** Category Results (`CUS-CAT-001`, route `/category/[category]`)  
**Final Status:** **CHANGES REQUIRED**

---

## 1. Review Scope & Sources Inspected

| Source | Identifier / Path | Status |
| --- | --- | --- |
| **Stitch Project** | `Lahm` — Project ID: `6200892111371167617` | Verified via `StitchMCP get_screen` (read-only) |
| **Stitch Screen** | `Lahm — Category Results` — Screen ID: `node_11677181511860198475` (`390×1398`, `MOBILE`, `DESIGN`) | Metadata verified (`screenshot: {}` on MCP) |
| **Stitch Local HTML** | `design_phase_outputs/ui_designs/customer/lahm_category_results.html` | Inspected in full (lines 1–571) |
| **Stitch Visual Reference** | User-uploaded screenshot `media_1797761365804_e0e010fc.jpg` | Inspected in full |
| **Implementation Plan** | `docs/implementation/customer/CATEGORY_RESULTS_IMPLEMENTATION_PLAN.md` | Inspected in full |
| **API Design** | `Lahm – API & Integration Design` (`§5.1`, `GET /api/v1/outlets/nearby`, `/service-areas/check`, `/customer/cart`) | Inspected |
| **Runtime App Screenshots** | Not provided (Light / Dark) | **Unavailable — visual runtime verification incomplete** |

### Implementation Files Inspected
- `frontend/apps/customer/src/app/category/[category].tsx`
- `frontend/apps/customer/src/features/category/screens/CategoryResultsScreen.tsx`
- `frontend/apps/customer/src/features/category/components/CategoryHeader.tsx`
- `frontend/apps/customer/src/features/category/components/CategoryTabs.tsx`
- `frontend/apps/customer/src/features/category/components/CategoryFilterBar.tsx`
- `frontend/apps/customer/src/features/category/components/CategoryOutletCard.tsx`
- `frontend/apps/customer/src/features/category/components/CategoryLoadingSkeleton.tsx`
- `frontend/apps/customer/src/features/category/hooks/useCategoryOutlets.ts`
- `frontend/apps/customer/src/features/category/types/category.types.ts`
- `frontend/apps/customer/src/features/home/services/homeDiscovery.service.ts` (lines 80–135 — `fetchNearbyOutlets` extension)

---

## 2. Automated Verification Results

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`) | **0 errors in `src/app/category/` & `src/features/category/`** (`BUILD_EXIT=2` due to pre-existing out-of-scope `src/features/search/screens/SearchResultsScreen.tsx:140`) |
| ESLint | `npm --prefix frontend/apps/customer run lint` (`expo lint`) | **0 errors / 0 warnings in `src/app/category/` & `src/features/category/`** (`LINT_EXIT=1` due to pre-existing out-of-scope `OutletStorefrontScreen.tsx:42` warning & `use-color-scheme.web.ts:11` error) |
| Static Audit | `Select-String` across `src/app/category/` & `src/features/category/` | **PASS** for hex literals, `any`, `as never`, `@ts-ignore`, `lh3.googleusercontent`, fake outlets (`Cedar`, `Al-Marwa`, `Noor Bakery`, `Deccan Spice`, `Al-Barakah`, `Safa Atelier`, `Gandhi Nagar`), `Grocery`, shadows, `console.log`, `TODO`/`FIXME`; **FAIL** on `style={({ pressed }) => [` (**8 hits** — `CAT-001`) |
| Unit / Component Tests | Not available | **NOT RUN** — no Jest/RNTL test runner installed in `frontend/apps/customer/package.json` |

---

## 3. Dimension Summaries

- **Visual Review:** **CHANGES REQUIRED.** Layout structure, header hierarchy, underline tabs (`Food | Meat | Clothing`), search bar, filter pills (`All outlets` / `Open now`), `tabularNums` count, flat `16:9` outlet cards, and design tokens match Stitch (`node_11677181511860198475` / `lahm_category_results.html` / `media_1797761365804_e0e010fc.jpg`). However, `CAT-001` destroys **all styles** on 8 `Pressable` elements on Android under `react-native-css-interop@0.2.6`, and no Light/Dark runtime device screenshots were provided (`CAT-002`).
- **Functional Review:** **CHANGES REQUIRED.** Good navigation (`router.canGoBack()` fallback to `/`, `router.setParams` on tab switch, unknown category fallback to `'Food'`, all outlet cards tappable to `/outlet/[outletId]`, pull-to-refresh, dismissible bag notice). Blocked by `CAT-001` (broken interactive layouts) and `CAT-003` (`orderingEnabled` ignored on cards and `Open now` filter).
- **Backend & Data Integrity:** **PASS (with `CAT-003` status integrity defect & pending deps).** Zero fake outlets, zero expiring `lh3` image URLs, zero hardcoded badge `2`, zero `Grocery`, zero invented endpoints. Calls only `GET /api/v1/outlets/nearby` (with backward-compatible optional `category` param), `GET /api/v1/service-areas/check`, and auth-gated `GET /api/v1/customer/cart`. Live backend, server-side `q`/`openOnly` filter params, `setHomeAccessTokenProvider` wiring, and `/cart` route remain pending dependencies.
- **Engineering Quality:** Clean modular component split, strict TS, zero `any`, `memo` on `CategoryOutletCard`, hoisted `OutletListSeparator`, `FlatList` (no nested scroll views), `expo-image` with `memory-disk` cache, proper query cache reuse (`homeQueryKeys`). Minor issues in `CAT-004`, `CAT-005`, `CAT-006`, `CAT-007`.
- **Security & Authorization:** **PASS.** Cart badge count is auth-gated (`hasHomeAccessToken()`); guest browsing works without login; category param is strictly normalized to `Food` / `Meat` / `Clothing` (`Grocery` falls back to `'Food'`).

---

## 4. Detailed Findings

### Critical Findings

#### `CAT-001` — `Pressable` Callback `style` Wiped to `{}` Under `react-native-css-interop@0.2.6`
- **Severity:** Critical
- **Category:** Visual / Functional / Android Compatibility
- **File paths & lines:**
  - `frontend/apps/customer/src/features/category/components/CategoryFilterBar.tsx:28` (`All outlets` pill)
  - `frontend/apps/customer/src/features/category/components/CategoryFilterBar.tsx:55` (`Open now` pill)
  - `frontend/apps/customer/src/features/category/components/CategoryHeader.tsx:50` (`backButton`)
  - `frontend/apps/customer/src/features/category/components/CategoryHeader.tsx:77` (`locationRow`)
  - `frontend/apps/customer/src/features/category/components/CategoryHeader.tsx:103` (`bagButton`)
  - `frontend/apps/customer/src/features/category/components/CategoryOutletCard.tsx:45` (`card`)
  - `frontend/apps/customer/src/features/category/components/CategoryTabs.tsx:34` (`tab`)
  - `frontend/apps/customer/src/features/category/screens/CategoryResultsScreen.tsx:191` (`clearButton`)
- **Description:** All 8 raw `Pressable` elements pass `style={({ pressed }) => [...]}`. Under `nativewind@4.2.6` (`react-native-css-interop@0.2.6`), `native-interop.js:562` spreads function styles via `{ ...declaration }` into `{}`, stripping every style property on Android (already proven on the Customer Home screenshot as `HOME-021`).
- **Evidence:** Confirmed via `Select-String` (8 exact matches above) and `frontend/node_modules/react-native-css-interop/dist/runtime/native/native-interop.js:562`.
- **Expected behavior:** Every `Pressable` retains its circle/pill fills, borders, underline active indicator, flex row layout, gap, minHeight, and pressed feedback.
- **Actual behavior:** Back/bag buttons, location row, category tabs, filter pills, clear button, and outlet card gaps all collapse/lose styling on native.
- **Recommended correction:** Replace `style={({ pressed }) => [...]}` with static style arrays + `useState(false)` via `onPressIn`/`onPressOut` (matching the fixed Home & Delivery Location pattern). Extract a tiny `CategoryTabItem` component inside `CategoryTabs.tsx` so hooks are never called in a loop.
- **Blocks approval:** **Yes**

---

### High Findings

#### `CAT-002` — Missing Live Runtime Screenshots (Light & Dark)
- **Severity:** High (Verification Gate)
- **Category:** Visual Review
- **File path:** N/A (runtime verification artifact)
- **Description:** No Light or Dark running-app screenshots of the implemented Category Results screen were supplied or captured.
- **Evidence:** Stitch reference (`media_1797761365804_e0e010fc.jpg` and `lahm_category_results.html`) was inspected, and `StitchMCP get_screen` returned `screenshot: {}`.
- **Expected behavior:** Visual verification completed against real rendered Light & Dark screenshots (especially after fixing `CAT-001`).
- **Actual behavior:** Runtime visual verification could not be completed.
- **Recommended correction:** After fixing `CAT-001`, capture and share Light and Dark Android/iOS screenshots (including `Food` / `Meat` / `Clothing` tabs, empty state, and error/unconfigured state).
- **Blocks approval:** **Yes**

#### `CAT-003` — `orderingEnabled` Ignored on Outlet Cards and `Open now` Filter; `deliveryWindow` Masks Closed/Paused State
- **Severity:** High
- **Category:** Business Rules / Data Integrity
- **File paths & lines:**
  - `frontend/apps/customer/src/features/category/components/CategoryOutletCard.tsx:26-29`
  - `frontend/apps/customer/src/features/category/hooks/useCategoryOutlets.ts:98-103`
- **Description:**
  1. `CategoryOutletCard` derives `statusText` solely from `outlet.isOpen` (`outlet.isOpen ? 'Open now' : 'Closed'`), ignoring `outlet.orderingEnabled === false`. An open outlet whose ordering is paused displays `"Open now"` in teal.
  2. `timingText` uses `outlet.deliveryWindow?.trim() || outlet.openingInfo?.trim() || null`, which displays a delivery window even when the outlet is **Closed** or **Ordering paused**.
  3. `useCategoryOutlets` checks `if (openOnly && !outlet.isOpen)` without checking `outlet.orderingEnabled`, so paused outlets appear under `"Open now"`.
- **Evidence:** Direct inspection of `CategoryOutletCard.tsx:26-29` and `useCategoryOutlets.ts:98-103`.
- **Expected behavior:** Per `API Design §5.1` (*"Do not imply that an outlet can accept an order unless the backend confirms its current status and serviceability"*), show `"Ordering paused"` when `isOpen && !orderingEnabled`, show `openingInfo` (not `deliveryWindow`) when closed/paused, and filter `"Open now"` by `outlet.isOpen && outlet.orderingEnabled`.
- **Actual behavior:** Open-but-paused outlets appear orderable, and closed outlets can still show `deliveryWindow`.
- **Recommended correction:** Compute `const canOrder = outlet.isOpen && outlet.orderingEnabled;` and `statusText = !outlet.isOpen ? 'Closed' : outlet.orderingEnabled ? 'Open now' : 'Ordering paused'`; show `timingText = canOrder ? (outlet.deliveryWindow?.trim() || outlet.openingInfo?.trim() || null) : (outlet.openingInfo?.trim() || null)`; update `openOnly` filter to `if (openOnly && !(outlet.isOpen && outlet.orderingEnabled)) return false;`.
- **Blocks approval:** **Yes**

---

### Medium Findings

#### `CAT-004` — Generic Error Copy Hides `LahmApiError` Details; Serviceability & Cart Errors Silent
- **Severity:** Medium
- **Category:** Error Handling / Reliability
- **File paths & lines:**
  - `frontend/apps/customer/src/features/category/screens/CategoryResultsScreen.tsx:218-232`
  - `frontend/apps/customer/src/features/category/hooks/useCategoryOutlets.ts:124-136`
- **Description:** `LahmErrorState` hardcodes `"We couldn't reach Lahm right now..."` instead of surfacing `error.message` (e.g., `INVALID_RESPONSE` or `TIMEOUT`). Meanwhile `serviceabilityQuery.isError` and `cartCountQuery.isError` are never exposed or rendered, silently leaving `serviceable` as `null` and `cartDistinctCount` as `0`.
- **Evidence:** Direct inspection of `CategoryResultsScreen.tsx:221` and `useCategoryOutlets.ts:129-135`.
- **Expected behavior:** Surface actionable `error instanceof Error ? error.message` fallback, and show a non-blocking warning banner when serviceability or cart count fails to refresh (consistent with fixed Home screen).
- **Actual behavior:** Specific API error messages are discarded and secondary query failures are silent.
- **Recommended correction:** Expose `serviceabilityError` and `cartCountError` from `useCategoryOutlets` and pass `error instanceof Error ? error.message : ...` to `LahmErrorState`.
- **Blocks approval:** No

#### `CAT-005` — Stale Bag Notice Persists Across Tab/Filter/Refresh Interactions & Search Persists Across Tabs
- **Severity:** Medium
- **Category:** UX / State Consistency
- **File path & lines:** `frontend/apps/customer/src/features/category/screens/CategoryResultsScreen.tsx:89-105`
- **Description:** `query` is not cleared when switching tabs (`Food` → `Meat` keeps `"mandi"` active while placeholder changes to `"Search outlets or items in Meat"`). `bagNoticeVisible` also remains open across filter changes, clearing search, refresh, and retry.
- **Evidence:** `handleSelectCategory` resets `bagNoticeVisible` only; `setQuery('')` is not called, and filter/refresh handlers don't clear `bagNoticeVisible`.
- **Expected behavior:** Switching category clears stale search queries (or indicates active query across categories clearly) so users aren't confused by empty Meat/Clothing results.
- **Actual behavior:** Prior category search text silently filters the new category.
- **Recommended correction:** Call `setQuery('')` in `handleSelectCategory` (preserving `openOnly` filter per Plan §9) and clear `bagNoticeVisible` on refresh/filter changes.
- **Blocks approval:** No

---

### Low Findings

#### `CAT-006` — `Reset filters` Button Active With No Filters Applied & Minor Header Location Label Choice
- **Severity:** Low
- **Category:** UX / Polish
- **File paths & lines:**
  - `frontend/apps/customer/src/features/category/screens/CategoryResultsScreen.tsx:281-295`
  - `frontend/apps/customer/src/features/category/components/CategoryHeader.tsx:26-29`
- **Description:** In the empty state, `"Reset filters"` is rendered and enabled even when `hasActiveFilters === false` (no-op tap). In `CategoryHeader`, preferring `selectedLocation.addressLine` shows `"Coordinates: 12.99000, 80.25000"` if GPS lacked a placemark, whereas `HomeHeader` shows `selectedLocation.label`.
- **Recommended correction:** Hide or disable `"Reset filters"` when `!hasActiveFilters`; in `CategoryHeader`, prefer `selectedLocation.label` when `addressLine` starts with `"Coordinates:"` (or match Home consistently).
- **Blocks approval:** No

#### `CAT-007` — `clearButton` Tap Target Slightly Under `44×44` & Missing `maxFontSizeMultiplier` Caps
- **Severity:** Low
- **Category:** Accessibility
- **File paths & lines:**
  - `frontend/apps/customer/src/features/category/screens/CategoryResultsScreen.tsx:188, 359-363`
  - `frontend/apps/customer/src/features/category/components/CategoryTabs.tsx:41-52`
  - `frontend/apps/customer/src/features/category/components/CategoryHeader.tsx:62-69`
- **Description:** `clearButton` renders an `18px` icon + `2px` padding (`22×22`) with `hitSlop={10}` = `42×42` effective tap area (2px short of `44×44`). `CategoryHeader` title and `CategoryTabs` labels omit `maxFontSizeMultiplier` caps, which may crowd the header/tab strip at extreme system font scaling.
- **Recommended correction:** Increase `clearButton` to `hitSlop={12}` (or `minWidth: 32, minHeight: 32, hitSlop={6}`) and cap tab/header labels at `1.2–1.3`.
- **Blocks approval:** No

#### `CAT-008` — Minor Code Notes & Pending Dependencies
- **Severity:** Low
- **Category:** Maintainability / Dependencies
- **File paths & lines:**
  - `frontend/apps/customer/src/features/category/hooks/useCategoryOutlets.ts:60-62` — Duplicates `locationKey` builder from `useHomeDiscovery.ts:30-32`.
  - `frontend/apps/customer/src/features/home/services/homeDiscovery.service.ts:107-129` — Query params (`lat`, `lng`, `postalCode`, `category`) and optional server-side `q`/`openOnly` filters await final backend contract confirmation (`API Design §5.1`).
  - `frontend/apps/customer/package.json` — No Jest/RNTL test runner installed for unit/component tests.
  - `ListEmptyComponent={renderEmptyState()}` (`CategoryResultsScreen.tsx:332`) invokes the builder every render (harmless at current scale).
- **Blocks approval:** No

---

## 5. Summary of Required Corrections Before Approval

1. **Must Fix (`CAT-001` — Critical):** Replace all 8 `Pressable style={({ pressed }) => [...]}` usages across `CategoryHeader.tsx`, `CategoryTabs.tsx`, `CategoryFilterBar.tsx`, `CategoryOutletCard.tsx`, and `CategoryResultsScreen.tsx` with static style arrays + `onPressIn`/`onPressOut` pressed state.
2. **Must Fix (`CAT-003` — High):** Account for `outlet.orderingEnabled` in `CategoryOutletCard` status/timing display and in `useCategoryOutlets` `openOnly` filter; never show `deliveryWindow` for closed/paused outlets.
3. **Must Provide (`CAT-002` — High):** Light & Dark runtime screenshots of the updated Category Results screen (`Food`/`Meat`/`Clothing`, empty, and error/unconfigured states).
4. **Recommended Alongside Fixes (Medium/Low):** `CAT-004` (surface `LahmApiError` message + secondary query error banners), `CAT-005` (clear `query` on tab switch), `CAT-006` (hide/disable no-op `Reset filters`), `CAT-007` (`clearButton` `44×44` hit target + `maxFontSizeMultiplier`).
5. **Tracked Separately:** Live backend, server-side `q`/`openOnly` API params, `setHomeAccessTokenProvider` wiring, `/cart` (`CUS-CART-001`), Jest/RNTL setup, and 3 pre-existing out-of-scope lint/TS errors.
