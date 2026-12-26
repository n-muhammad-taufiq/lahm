# Execution Prompt: Implement Lahm Customer Outlet Storefront (`CUS-STORE-001`)

## Role & Mission
You are the **UI Execution Agent** implementing the production-ready **Outlet Storefront Screen (`CUS-STORE-001`, `/outlet/[outletId]`)** in `frontend/apps/customer` on top of `@lahm/tokens`, `@lahm/ui`, `@lahm/api`, and existing Home state/services.

**Read first before editing any file:**
1. `docs/implementation/customer/OUTLET_STOREFRONT_IMPLEMENTATION_PLAN.md`
2. `AGENTS.md`
3. `design_phase_outputs/lahm_cross_application_design_system (2).md`
4. `frontend/apps/customer/MOBILE-DESIGN.md`
5. `frontend/apps/customer/src/features/home/stores/useCustomerHomeStore.ts`
6. `frontend/apps/customer/src/features/home/types/home.types.ts`

## Mandatory Stitch MCP Verification (Read-Only)
- **Project:** `Lahm` — Project ID: `6200892111371167617`
- **Screen:** `Lahm — Outlet Storefront` — Screen ID: `node_17688231606704132524` (`390×1578`, `MOBILE`, `DESIGN`)
- **Design System Asset:** `assets/canvas_node_node_262284660945929843`
- **Local HTML Ref:** `design_phase_outputs/ui_designs/customer/lahm_outlet_storefront.html`
- Call `get_screen` (read-only) to confirm latest approved version. **Do NOT modify or regenerate any Stitch screen.**

## Non-Negotiable Rules
1. **Strict TypeScript:** Zero `any`, zero `@ts-ignore`, zero unsafe casts.
2. **Dynamic For ANY `outletId`:** Remove the prototype lock (`if (outletId !== 'cedar-hearth')`) and ALL hardcoded fake outlet/menu data & `lh3.googleusercontent.com` URLs. Never ship fake menus as fallback.
3. **Zero Invented Endpoints:** Only call documented endpoints: `GET /api/v1/outlets/{outletId}`, `GET /api/v1/outlets/{outletId}/products`, `GET /api/v1/service-areas/check`, and (auth only) `GET/POST/PATCH/DELETE /api/v1/customer/cart*`.
4. **No Hardcoded Design Values:** Use `@lahm/tokens` and `useLahmTheme()` exclusively; stop importing `customer-design-tokens.ts`. Reuse `LahmText`, `LahmButton`, `LahmBadge`, `LahmSearchBar`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, `LahmSkeleton`, and `formatInrPrice`. Full **Light & Dark** mode (system default).
5. **Strict Lahm Cart & Storefront Rules (`CUS-F07`, `CUS-001`, `CUS-005`/`006`):**
   - **Header bag badge = DISTINCT product count** (NOT total units — fixes Stitch HTML bug!), includes unavailable items, **STRICTLY hidden when `0`**.
   - **Single outlet per cart:** Adding from a different outlet MUST prompt `Alert.alert` (*Clear current cart & add* vs *Keep current cart*).
   - **Guest cart:** Local Zustand store (`src/features/cart/stores/useGuestCartStore.ts`), syncing `guestDistinctCartCount` into `useCustomerHomeStore`. **Note:** Do NOT install AsyncStorage in this task — flag persistence follow-up in your report.
   - **Auth cart:** TanStack Query + `carts.version` concurrency check; on `409`, reload latest server cart + show honest notice.
   - **Offline (Revised SRS):** Keep cart controls **enabled**; tapping offline shows error banner/toast, applies nothing locally, and **queues nothing**.
   - **Quantity controls:** `+`/`-` only (no direct numeric typing); qty `0` shows outlined `Add`, `>= 1` shows teal `- qty +` stepper; decreasing to `0` removes immediately (no confirm). Respect `minOrderQty`, `maxOrderQty`, `orderQtyStep`, and `availableStock`. Per-item spinner blocks overlapping updates on the **same item** while other items stay interactive.
   - **Closed / paused outlet:** Show `LahmBanner` (`tone="warning"`), keep browsing enabled, disable Add/stepper.
   - **Unserviceable address:** Show `LahmBanner` (`tone="warning"`) with **NO internal "Change Address" button**.
   - **Unavailable item:** Dimmed `80×80` image (`opacity: 0.6`), muted text, disabled tonal `Unavailable` button.
   - **Customizable item:** Outlined `Select` button — guarded honestly until `CUS-PRODUCT-001` exists (never bypass required choices!).
   - **Sticky bottom cart bar:** Shown ONLY when cart belongs to **this** outlet and has items; `View Cart` guarded honestly until `CUS-CART-001` exists.
   - **Zero item notes, ratings, discounts, or bottom tab bar.** Zero animal/raw-meat imagery.
6. **Preserve Git State & Minimal Scope:** Do NOT revert unrelated pre-existing uncommitted deletions. Do NOT modify Home UI or build `CUS-PRODUCT-001` / `CUS-CART-001`.

## Approved Visual Structure (Match Stitch `node_17688231606704132524`)
1. **Sticky Header (`surface`, bottom `1px` `outlineVariant`):** `44×44` circular back button, `"Deliver to"` + selected address (or `"Select location"`) → `/location`, `44×44` circular bag button + conditional `LahmBadge` (distinct count).
2. **Outlet Overview (`ListHeaderComponent`):** `16:9` hero photo (`radii.md`, `expo-image`), title (`headlineLg`) + status pill (`Open now` / `Closed`), category + tagline (`bodyMd`), delivery window + locality (`bodySm`), optional unavailable/unserviceable `LahmBanner`s.
3. **Search Input:** `LahmSearchBar` (`surfaceContainerLow`, `radii.md`, height `48`, placeholder `` `Search in ${outlet.name}` ``, clear button).
4. **Section Chips (only when server returns `>= 2` sections):** Horizontal `ScrollView` (`All items` + server sections; visual `36px` + `hitSlop={4}`).
5. **Product Rows (`FlatList`, hairline dividers):** Left name (`titleMd`), description (`bodySm`), `formatInrPrice` (`titleMd`, `tabularNums`) + inline availability text; Right `80×80` thumbnail (`radii.default`) + `Select` / `Add` / `- qty +` (with spinner) / `Unavailable` (`minWidth: 80`, visual `36px` + `hitSlop={4}`).
6. **Sticky Single-Outlet Cart Bar:** `surface`, top `1px` `outlineVariant`, safe-area bottom inset, count + `₹` subtotal (`tabularNums`), `"Cart for {outlet.name} only"`, primary `View Cart` `LahmButton`.

## Implementation Batches (Execute Sequentially)
1. **Batch 1 — Types, Service & Guest Cart Store:**
   - `src/features/storefront/types/storefront.types.ts`
   - `src/features/storefront/services/storefront.service.ts`
   - `src/features/cart/stores/useGuestCartStore.ts`
2. **Batch 2 — Storefront Hook:**
   - `src/features/storefront/hooks/useOutletStorefront.ts` (TanStack Query, dynamic `outletId`, offline refusal, `409` handling, single-outlet `Alert.alert`, per-item `pendingItemIds`, local section/search filter).
3. **Batch 3 — Components (`src/features/storefront/components/`):**
   - `StorefrontHeader.tsx`, `OutletHeroSection.tsx`, `StorefrontSectionPills.tsx`, `StorefrontProductRow.tsx`, `StorefrontCartBar.tsx`, `StorefrontLoadingSkeleton.tsx`.
4. **Batch 4 — Screen:**
   - Replace prototype `src/features/storefront/screens/OutletStorefrontScreen.tsx`. Handle ALL states: loading skeleton, pull-to-refresh, empty menu, empty search, `404` outlet not found, closed/paused banner, unserviceable banner (no internal button), unavailable items, per-item spinner, `409` conflict, offline refusal, backend unconfigured/error+Retry, Light & Dark modes.
5. **Batch 5 — Verification & Stitch Comparison:**
   - Run `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`).
   - Run `npm --prefix frontend/apps/customer run lint`.
   - Search `src/features/storefront/` and `src/features/cart/` confirming zero hardcoded hexes, zero `any`, zero `lh3.googleusercontent.com`, zero fake `cedar-hearth` menu arrays.
   - Visually compare Light & Dark modes vs Stitch `node_17688231606704132524` where preview/simulator is available; report honestly if unavailable.

## Required Final Report
1. Summary of implemented behavior (including distinct-count badge fix, single-outlet conflict dialog, offline refusal, honest unconfigured/missing-route states).
2. Exact list of files created/modified.
3. Exact commands executed & pass/fail results (`build`, `lint`, static checks).
4. Visual comparison vs Stitch (Light & Dark) and any deviations.
5. Unresolved dependencies (live backend, `CUS-PRODUCT-001`, `CUS-CART-001`, AsyncStorage guest-cart persistence) and confirmation unrelated git deletions & Home UI were untouched.
