# Execution Prompt: Implement Lahm Customer Search Results & Filters (`CUS-SEARCH-002`)

## Role & Mission
You are the **UI Execution Agent** implementing the production-ready **Search Results & Filters Screen (`CUS-SEARCH-002`, `/search`)** in `frontend/apps/customer` on top of `@lahm/tokens`, `@lahm/ui`, `@lahm/api`, existing native `@expo/ui` `BottomSheet`, and existing Home state/services.

**Read first before editing any file:**
1. `docs/implementation/customer/SEARCH_RESULTS_IMPLEMENTATION_PLAN.md`
2. `AGENTS.md`
3. `design_phase_outputs/lahm_cross_application_design_system (2).md`
4. `frontend/apps/customer/MOBILE-DESIGN.md`
5. `frontend/apps/customer/src/features/home/stores/useCustomerHomeStore.ts`
6. `frontend/apps/customer/src/features/home/services/homeDiscovery.service.ts`

## Mandatory Stitch MCP Verification (Read-Only, Minimal Call)
- **Project:** `Lahm` — Project ID: `6200892111371167617`
- **Screen:** `Lahm — Search Results & Filters` — Screen ID: `node_15339788851886135437` (`390×884`, `MOBILE`, `DESIGN`)
- **Design System Asset:** `assets/canvas_node_node_262284660945929843`
- **Local HTML Ref:** `design_phase_outputs/ui_designs/customer/lahm_search_results_filters.html`
- Make at most **1** read-only `get_screen` call only if you need to re-verify; otherwise rely on the verified IDs & local HTML. **Do NOT modify or regenerate any Stitch screen.**

## Non-Negotiable Rules
1. **Strict TypeScript:** Zero `any`, zero `@ts-ignore`, zero unsafe casts.
2. **Zero Fake / Hardcoded Data:** Remove ALL imports of `searchFixtures.ts`, all `lh3.googleusercontent.com` URLs, the default `'Adyar'` query (use `params.q ?? ''`), the hardcoded `"14 Gandhi Nagar, Adyar"` address, and the fake `setTimeout(..., 180)` tab loading delay.
3. **Zero Invented Endpoints:** Do NOT invent `/api/v1/search`. Use documented `GET /api/v1/outlets/nearby` (for `Outlets` tab baseline) and `GET /api/v1/service-areas/check` (shared Home cache). Model global `Products` search as an explicit `pending_contract` slot rendering an honest unavailable notice until the backend search contract is approved.
4. **No Hardcoded Design Values & Full Dark Mode:** Stop importing `customer-design-tokens.ts` in `src/features/search/`. Use `@lahm/tokens` and `useLahmTheme()` exclusively — **including updating `FilterSortSheet.tsx` from hardcoded `colorScheme="light"` to `colorScheme={resolvedScheme}`!** Reuse `LahmText`, `LahmButton`, `LahmBadge`, `LahmSearchBar`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, `LahmSkeleton`, and `formatInrPrice`.
5. **Keep Native Sheet:** Preserve `@expo/ui` `BottomSheet` / `Host` / `RNHostView` and `expo-haptics` in `FilterSortSheet.tsx` — do NOT replace with a custom Reanimated sheet.
6. **Domain Rules:**
   - Categories: `All`, **Food**, **Meat**, **Clothing** only (**NO Grocery**).
   - Unserviceable address (`CUS-005`/`CUS-006`): `LahmBanner` (`tone="warning"`) with **NO internal "Change Address" button**.
   - Price sorting (`price-asc` / `price-desc`) applies to **Products** only (hide/disable on `Outlets` tab and normalize sort to `relevance` when viewing `Outlets`).
   - Product and Outlet rows both navigate to `/outlet/[outletId]` until `CUS-PRODUCT-001` exists.
   - Zero animal/raw-meat imagery, zero ratings/discounts/loyalty, no bottom tab bar.
7. **Preserve Git State & Minimal Scope:** Do NOT revert unrelated pre-existing uncommitted deletions. Do NOT modify Home UI or delete `searchFixtures.ts` unless requested (leave unused and note in report).

## Approved Visual Structure (Match Stitch `node_15339788851886135437`)
1. **Sticky Header (`surface`, bottom `1px` `outlineVariant`):**
   - Row 1: `44×44` circular back button (`surfaceContainerLow`, `arrow-back`) + `LahmSearchBar` (`flex: 1`, `minHeight: 44`, placeholder `"Search food, meat, clothing, or outlets"`, clear button when `query` non-empty).
   - Row 2: Pressable location pin + selected address / `"Select location"` (`bodySm`, → `/location`) | Right count (`bodySm`, `onSurfaceVariant`, `tabularNums`).
2. **Underline Tabs (`surface`, bottom `1px` `outlineVariant`):** `Products` | `Outlets` (`minHeight: 44`, `gap: 24`, `2px` border `colors.primary`).
3. **Optional Unserviceable / Offline Banner:** `LahmBanner` (`tone="warning"`), **no** internal button when unserviceable.
4. **Horizontal Filter/Sort Bar:** `Filters` outlined pill (`options-outline` in `primary` + numeric `LahmBadge` count when `> 0`), `Sort: ...` tonal pill (`surfaceContainerLow`), removable filled `primary` active chips with trailing `close`. All chips use `hitSlop={4}` for `44×44` targets.
5. **Results `FlatList` (hairline dividers):** `80×80` thumbnail (`radii.default`, `expo-image`, `opacity: 0.6` when unavailable), title (`titleMd`), metadata (`bodySm`, `onSurfaceVariant`), price (`titleMd`, `tabularNums`, `formatInrPrice`) + status (`labelSm`).
6. **Native `FilterSortSheet`:** `@expo/ui` `BottomSheet`, `colorScheme={resolvedScheme}`, `Category` (`All/Food/Meat/Clothing`), `Availability` (`Show all` / `Available / Open now`), `Sort by` (`Relevance`, plus price sorts on `Products`), `Reset` & `Apply` `LahmButton` footer.

## Implementation Batches (Execute Sequentially)
1. **Batch 1 — Types & Service:** Update `src/features/search/types.ts` (strict types, `string | number` INR price, `SearchContractStatus`) and create `src/features/search/services/search.service.ts` (`fetchNearbyOutlets` bridge + `pending_contract` slot for global product search).
2. **Batch 2 — Hook:** Create `src/features/search/hooks/useSearchResults.ts` (300ms debounce, TanStack Query, `useCustomerHomeStore`, serviceability, filter/sort logic, `RefreshControl`).
3. **Batch 3 — Components (`src/features/search/components/`):**
   - Upgrade `FilterSortSheet.tsx` (theme-aware `colorScheme`, `@lahm/tokens`/`@lahm/ui`, `44×44` hit targets, Products-only price sort).
   - Create `SearchHeader.tsx`, `SearchTabs.tsx`, `SearchFilterBar.tsx`, `SearchResultRow.tsx`, `SearchLoadingSkeleton.tsx`.
4. **Batch 4 — Rebuild Screen:** Replace `src/features/search/screens/SearchResultsScreen.tsx` cleanly (no fake fixtures, no `'Adyar'` default, no `setTimeout` fake delay). Handle ALL states: loading skeleton, pull-to-refresh, empty (`Reset filters`), `pending_contract` notice on Products, unconfigured backend, API error (`LahmErrorState` + Retry), offline banner, unserviceable banner (no internal button), Light & Dark themes.
5. **Batch 5 — Verification & Stitch Comparison:**
   - Run `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`).
   - Run `npm --prefix frontend/apps/customer run lint`.
   - Confirm zero `searchFixtures` imports, zero `lh3.googleusercontent.com`, zero hardcoded hexes, zero `any`, zero `Grocery`, zero `colorScheme="light"`, zero `setTimeout` in `src/features/search/`.
   - Visually compare Light & Dark modes vs Stitch `node_15339788851886135437` where preview/simulator is available; report honestly if unavailable.

## Required Final Report
1. Summary of implemented behavior (incl. `pending_contract` Products search handling, native sheet dark-mode fix, Products-only price sort).
2. Exact list of files created/modified (note unused `searchFixtures.ts`).
3. Exact commands executed & pass/fail results (`build`, `lint`, static checks).
4. Visual comparison vs Stitch (Light & Dark) and any deviations.
5. Unresolved backend/contract dependencies and confirmation unrelated git deletions & Home UI were untouched.
