# Execution Prompt: Implement Lahm Customer Category Results Screen (`CUS-CAT-001`)

## Role & Mission
You are the **UI Execution Agent** implementing the production-ready **Category Results Screen (`CUS-CAT-001`, `/category/[category]`)** in `frontend/apps/customer` on top of `@lahm/tokens`, `@lahm/ui`, `@lahm/api`, and existing Home state/services.

**Read first before editing any file:**
1. `docs/implementation/customer/CATEGORY_RESULTS_IMPLEMENTATION_PLAN.md`
2. `AGENTS.md`
3. `design_phase_outputs/lahm_cross_application_design_system (2).md`
4. `frontend/apps/customer/MOBILE-DESIGN.md`
5. `frontend/apps/customer/src/features/home/stores/useCustomerHomeStore.ts`
6. `frontend/apps/customer/src/features/home/services/homeDiscovery.service.ts`

## Mandatory Stitch MCP Verification (Read-Only)
- **Project:** `Lahm` — Project ID: `6200892111371167617`
- **Screen:** `Lahm — Category Results` — Screen ID: `node_11677181511860198475` (`390×1398`, `MOBILE`, `DESIGN`)
- **Design System Asset:** `assets/canvas_node_node_262284660945929843`
- **Local HTML Ref:** `design_phase_outputs/ui_designs/customer/lahm_category_results.html`
- Call `get_screen` (read-only) to confirm you are referencing the latest approved version. **Do NOT modify or regenerate any Stitch screen.**

## Non-Negotiable Rules
1. **Strict TypeScript:** Zero `any`, zero `@ts-ignore`, zero unsafe casts.
2. **Zero Fake / Hardcoded Data:** Completely remove the prototype's hardcoded `outlets` record, all `lh3.googleusercontent.com` URLs, the hardcoded `"14 Gandhi Nagar, Adyar"` address, and the hardcoded cart badge `"2"`.
3. **Zero Invented Endpoints:** Reuse `fetchNearbyOutlets(location, category)` calling `GET /api/v1/outlets/nearby`, `checkDeliveryServiceability` (`GET /api/v1/service-areas/check`), and `fetchAuthenticatedCartCount` (`GET /api/v1/customer/cart` when authenticated). Do NOT invent a server search URL — filter fetched outlets client-side by name/detail/category honestly until backend adds `q`.
4. **No Hardcoded Design Values:** Use `@lahm/tokens` and `useLahmTheme()` exclusively; stop importing `customer-design-tokens.ts` in Category Results. Reuse `LahmText`, `LahmButton`, `LahmBadge`, `LahmSearchBar`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, and `LahmSkeleton`. Support **Light & Dark** themes (system default).
5. **Lahm Domain Rules:**
   - Launch categories: **Food**, **Meat**, **Clothing** only (**NO Grocery**; normalize route param case-insensitively and fall back unknown slugs to `'Food'`).
   - **Cart badge (`CUS-F07`):** Distinct product count (guest = Zustand `guestDistinctCartCount`, auth = TanStack Query cart count); **STRICTLY hidden when `0`**.
   - **Unserviceable address (`CUS-005`/`CUS-006`):** Warning `LahmBanner` (`tone="warning"`) when `serviceable === false` — **NO separate "Change Address" button inside the banner**.
   - **Every outlet card is pressable** (open AND closed!) and navigates to `/outlet/[outletId]`.
   - **Honest copy:** Realistic delivery windows; zero ratings, discounts, or 10-min guarantees. Zero animal/raw-meat imagery.
   - **No bottom tab bar** on Category Results (pushed over tabs).
6. **Preserve Git State & Minimal Diff:** Do NOT revert unrelated pre-existing uncommitted deletions. Only add the backward-compatible optional `category?: LaunchCategoryName` parameter to `fetchNearbyOutlets` in `homeDiscovery.service.ts` — do NOT alter Home UI.

## Approved Visual Structure (Match Stitch `node_11677181511860198475`)
1. **Sticky Header (`surface`, bottom `1px` `outlineVariant`):**
   - Left: `44×44` circular back button (`surfaceContainerLow`, `arrow-back`), `router.canGoBack() ? router.back() : router.replace('/')`.
   - Center: Active category title (`headlineSm`) + pressable location row (`location` pin in `colors.primary`, selected address or `"Select location"` in `bodySm` `onSurfaceVariant`, `chevron-down`) → `/location`.
   - Right: `44×44` circular bag button (`surfaceContainerLow`, `bag-outline`) + `LahmBadge` overlay (**hidden at `0`**; guarded tap until `CUS-CART-001`).
2. **Underline Category Tabs (`surface`, bottom `1px` `outlineVariant`):** `Food`, `Meat`, `Clothing` (`minHeight: 44`, `gap: 24`, `2px` bottom border `colors.primary`, active `labelLg` `primaryHover`/`primary`, inactive `onSurfaceVariant`).
3. **Optional Unserviceable / Offline Banner:** `LahmBanner` (`tone="warning"`), **zero** internal button when unserviceable.
4. **`FlatList` Header:**
   - `LahmSearchBar` (`surfaceContainerLow`, `radii.md`, height `48`, placeholder `` `Search outlets or items in ${activeCategory}` ``, trailing clear button when `query` non-empty).
   - Filter pill row: `All outlets` / `Open now` (`radii.full`, visual `minHeight: 36` + `hitSlop={4}` for `44px` hit target, active `colors.primary`/`onPrimary`, inactive `surfaceContainerLow`/`onSurface`) + right count (`bodySm`, `onSurfaceVariant`, `tabularNums`).
5. **Flat `16:9` Outlet Cards (`FlatList`, `gap: 20`):**
   - `expo-image` (`contentFit="cover"`, `aspectRatio: 16/9`, `radii.md`, `surfaceContainerLow` placeholder, zero shadow).
   - Row: Outlet name · locality (`titleMd`, `onSurface`, `flex: 1`) + `Open now` (`primaryHover`/`primary`) or `Closed` (`onSurfaceVariant`) in `labelSm`.
   - Detail line (`bodySm`, `onSurfaceVariant`) + delivery window/hours line (`bodySm`, `onSurfaceVariant`) — omit gracefully if omitted by API (never invent copy).
6. **Empty State (Stitch dual buttons):** `"No outlets available here right now"` + `Change delivery location` (`primary` → `/location`) + `Reset filters` (`secondary` → clear `query` & `openOnly`).

## Implementation Batches (Execute Sequentially)
1. **Batch 1 — Service & Types:** Add optional `category?: LaunchCategoryName` to `fetchNearbyOutlets` in `homeDiscovery.service.ts` (keep Home compatible). Create `src/features/category/types/category.types.ts` (strict types, case-insensitive category normalizer).
2. **Batch 2 — Hook:** Create `src/features/category/hooks/useCategoryOutlets.ts` (TanStack Query keyed by category + location; reuses Home store, serviceability & cart count logic; local search + `openOnly` filtering).
3. **Batch 3 — Components (`src/features/category/components/`):**
   - `CategoryHeader.tsx`
   - `CategoryTabs.tsx`
   - `CategoryFilterBar.tsx`
   - `CategoryOutletCard.tsx`
   - `CategoryLoadingSkeleton.tsx`
4. **Batch 4 — Screen:** Replace prototype `src/features/category/screens/CategoryResultsScreen.tsx`. Handle ALL states: loading skeleton, pull-to-refresh (`RefreshControl`), category switch, empty (dual buttons), unconfigured backend notice (zero fake data!), API error (`LahmErrorState` + Retry), offline banner, unserviceable banner (no internal button), Light & Dark themes.
5. **Batch 5 — Verification & Stitch Comparison:**
   - Run `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`).
   - Run `npm --prefix frontend/apps/customer run lint`.
   - Search `src/features/category/` confirming zero hardcoded hexes, zero `any`, zero `lh3.googleusercontent.com`, zero fake outlet arrays, zero hardcoded badge `2`, zero `Grocery`.
   - Visually compare Light & Dark modes against Stitch `node_11677181511860198475` where preview/simulator is available; report honestly if unavailable.

## Required Final Report
1. Summary of implemented behavior (including how missing live backend / item search `q` / `/cart` were handled honestly).
2. Exact list of files created/modified.
3. Exact commands executed & pass/fail results (`build`, `lint`, static checks).
4. Visual comparison vs Stitch (Light & Dark) and any deviations.
5. Unresolved backend/contract dependencies and confirmation unrelated git deletions & Home UI were untouched.
