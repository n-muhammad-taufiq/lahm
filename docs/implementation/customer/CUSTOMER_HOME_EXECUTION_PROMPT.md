# Execution Prompt: Implement Lahm Customer Home Screen (`CUS-HOME-001`)

## Role & Mission
You are the **UI Execution Agent** implementing the production-ready **Customer Home Screen (`CUS-HOME-001`)** in `frontend/apps/customer` on top of the approved Lahm Design System (`@lahm/tokens`, `@lahm/ui`).

**Read first before editing any file:**
1. `docs/implementation/customer/CUSTOMER_HOME_IMPLEMENTATION_PLAN.md`
2. `AGENTS.md`
3. `design_phase_outputs/lahm_cross_application_design_system (2).md`
4. `frontend/apps/customer/MOBILE-DESIGN.md`

## Mandatory Stitch MCP Verification (Read-Only)
- **Project:** `Lahm` — Project ID: `6200892111371167617` (`projects/6200892111371167617`)
- **Screen:** `Lahm — Home` — Screen ID: `node_3796253158141427107` (`projects/6200892111371167617/screens/node_3796253158141427107`)
- **Design System Asset:** `assets/canvas_node_node_262284660945929843`
- Call `get_screen` (read-only) to confirm you are referencing the latest approved version. **Do NOT modify or regenerate any Stitch screen.**
- *Known MCP note:* `download_file` previously returned `inbound JSON-RPC frame exceeded the configured maximum line length`. Retry once if needed; if it fails again, rely on the visual screenshot reference and report the limitation honestly — do NOT pretend HTML was downloaded.

## Non-Negotiable Rules
1. **Strict TypeScript:** Zero `any`, zero `as never`, zero `@ts-ignore`, zero unsafe casts.
2. **Zero Fake / Hardcoded Production Data:** Remove the prototype hardcoded `categories`, `products`, `merchants`, and `"Adyar, Chennai"` fixtures from `HomeScreen.tsx`. **Do NOT** invent fake API responses, mock merchant lists, or placeholder INR prices as production behavior.
3. **Zero Invented Endpoints:** Only wire the documented backend endpoints (`GET /api/v1/service-areas/check`, `GET /api/v1/catalog/categories`, `GET /api/v1/outlets/nearby`, `GET /api/v1/customer/cart`). Do NOT invent URLs for `Popular`, `Discover`, or `Featured merchants` — model them cleanly as typed optional/pending-contract slots that render honest empty/unavailable states when no live contract/backend is configured.
4. **No Hardcoded Design Values:** Use `@lahm/tokens` (`spacing`, `radii`, `layout`, `typography`, `coreColors`) and `useLahmTheme()` from `@lahm/ui` exclusively. Reuse `LahmText`, `LahmBadge`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, and `LahmSkeleton`.
5. **Respectful & Compliant Domain Rules:**
   - Categories: **Food, Meat, Clothing** only — **NO Grocery**.
   - **Cart badge (`CUS-F07`):** Count of distinct products (incl. unavailable); **STRICTLY hidden when count is `0`**.
   - **Unserviceable address (`CUS-005`/`CUS-006`):** Warning `LahmBanner` at top when `serviceable === false` — **NO separate "Change Address" button inside the banner** (users tap the header location control).
   - **Honest copy:** Realistic variable delivery windows (never a 10-minute guarantee), INR `₹` with `tabularNums`, zero discounts/loyalty/coupons/wallets.
   - **Zero living-creature / animal / raw-meat imagery.**
   - **Flat editorial cards:** Zero drop shadows or outer card borders on product/merchant cards.
6. **Preserve Git Working Tree:** Do NOT revert, reset, or touch unrelated pre-existing uncommitted deletions in `backend/src/`, `frontend/packages/api/`, `frontend/packages/ui/`, or `frontend/apps/merchant/`.
7. **Scope Lock:** Implement **Customer Home** and its minimal shared foundations only. Do NOT build out full `Cart`, `Orders`, `Account`, `Auth`, `Product Details`, or `Outlet Listing` screens.
8. **Check Before Expanding Dependencies:** `@tanstack/react-query`, `axios`, and `zustand` are already in `frontend/packages/api/package.json`. Do NOT add heavy new packages (or Jest) without checking whether they are already installed / asking if blocked.

## Approved Visual Layout (Match Stitch `node_3796253158141427107`)
1. **Safe Area & Status Bar:** `SafeAreaView` respecting `isDark` theme; light & dark mode both supported (system default).
2. **Fixed Header (`surface`, bottom `1px` `outlineVariant` hairline):**
   - Left: `Lahm` wordmark (`LahmText` `brandWordmark`, `Satisfy_400Regular`, light `coreColors.deepTeal` `#075C4B` / dark `colors.primary` `#2FB89D`).
   - Center (`flex: 1`, `minHeight: 44`): teal `location` icon + `"Deliver to"` (`bodySm`, `secondaryText`) + selected address or `"Select location"` (`labelSm`, `onSurface`, `numberOfLines={1}`) + chevron. Tapping pushes `/location`.
   - Right (`44×44` min): `bag-outline` icon + `LahmBadge` (**only rendered when `cartDistinctCount > 0`**).
3. **Optional Unserviceable / Offline Banner:** `LahmBanner` (`tone="warning"`) — **no** "Change Address" button inside!
4. **Search Bar Trigger:** Pressable styled with `surfaceContainerLow`, `radii.md` (`12`), min height `48`, leading search icon, placeholder `"Search food, meat, clothing, or merchants"`. Tapping pushes `/search`.
5. **Section 1 — `Shop by category`** (no right link): 3-column horizontal equal row (`Food`, `Meat`, `Clothing`), rounded image tile + centered label below. Tapping pushes `/category/[category]`.
6. **Section 2 — `Popular across Lahm`** + right teal link `See all`: 2-column grid of flat product cards (`aspectRatio: 4/3` image, title + `₹` price `tabularNums` row, merchant · locality, delivery window).
7. **Section 3 — `Featured merchants`** + right teal link `View merchants`: **Horizontal `FlatList` carousel** (NOT a 2-col grid!) with `aspectRatio: 16/10` wide cards peeking the 2nd card at right edge. Tapping pushes `/outlet/[outletId]`.
8. **Section 4 — `Discover across Lahm`** + right teal link `Browse all`: 2-column multi-row grid of flat product cards with **portrait `aspectRatio: 3/4` images**, title + `₹` price `tabularNums`, merchant · locality, delivery window.
9. **3-Tab Bottom Navigation Bar** (`surface`, top `1px` `outlineVariant` hairline, safe-area inset): **Home**, **Orders**, **Account** (NOT baked as a fake static bar inside `HomeScreen.tsx`!). Use Expo Router tab group `src/app/(tabs)/_layout.tsx` (with minimal stub `orders.tsx` & `account.tsx` showing clean "Not yet implemented" views so pushed routes `/location`, `/search`, `/category/[category]`, `/outlet/[outletId]` naturally cover the tab bar — stop and ask first if changing route structure conflicts with existing deep links).

## Tasks (Execute Sequentially)
1. **Task 1 — API & Query Provider Setup:**
   - Wire `QueryClientProvider` cleanly in `frontend/apps/customer/src/app/_layout.tsx` (preserving `LahmThemeProvider` & font loading).
   - Add minimal typed API client config in `frontend/packages/api` (or Customer service layer if `packages/api` should stay minimal — keep clean, strict TS, no fake responses, handles missing `EXPO_PUBLIC_API_URL` gracefully).
2. **Task 2 — Home Types, Service & Hooks (`frontend/apps/customer/src/features/home/`):**
   - `types/home.types.ts` (strict types, `numeric(12,2)` INR string/number formatted safely with `₹` + `tabularNums`).
   - `services/homeDiscovery.service.ts` (calls documented endpoints only; cleanly separates pending-contract slots for `popular`, `discover`, `featured`).
   - `hooks/useHomeDiscovery.ts` (TanStack Query, location-scoped keys, `RefreshControl` refetch, error/empty/unserviceable states).
   - Lightweight Zustand store for selected location summary + local guest distinct cart count (never authoritative backend data).
3. **Task 3 — Modular Home Components (`src/features/home/components/`):**
   - `HomeHeader.tsx`
   - `HomeSectionHeader.tsx`
   - `CategoryTileRow.tsx`
   - `HomeProductCard.tsx` (`aspectVariant: 'compact' | 'portrait'`)
   - `FeaturedMerchantCard.tsx`
   - `HomeLoadingSkeleton.tsx` (tonal `LahmSkeleton` placeholders matching real geometry)
   - Use `expo-image` (`contentFit="cover"`), `44×44` min touch targets, full `accessibilityRole`/`Label`/`header`, fluid widths (no fixed px card widths). Do NOT nest vertical `FlatList` inside `ScrollView`.
4. **Task 4 — Rebuild `HomeScreen.tsx` & Tab Shell:**
   - Replace prototype `src/features/home/screens/HomeScreen.tsx`.
   - Handle ALL required states honestly: initial loading skeleton, pull-to-refresh, no location selected, location unavailable, unserviceable address (`CUS-005`/`CUS-006`), empty results (with next action), API error (`LahmErrorState` + Retry), unconfigured backend notice (no fake data!), offline warning banner, light & dark modes.
   - Safe interim link handling: `See all` / `Browse all` / `View merchants` → `/search`; Merchant card → `/outlet/[outletId]`; Category tile → `/category/[category]`; Product card → `/outlet/[outletId]` when `outletId` is present (otherwise safe feedback until `CUS-PRODUCT-001` exists); Bag button → safe disabled/informational state until `CUS-CART-001` exists.
5. **Task 5 — Verify & Compare Against Stitch:**
   - Run `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`).
   - Run `npm --prefix frontend/apps/customer run lint`.
   - Run a quick search confirming zero hardcoded hexes, zero `any`, zero `as never`, zero `Grocery`, zero fake catalogue arrays in `src/features/home/` and `src/app/(tabs)/`.
   - Render & compare both **Light** and **Dark** modes against Stitch `node_3796253158141427107` where simulator/preview is available; report honestly if visual runtime capture was unavailable.

## Required Final Report
Provide:
1. Summary of what was implemented (including how missing APIs/routes were handled honestly).
2. Exact list of files created/modified.
3. Exact commands run and pass/fail outputs (`build`, `lint`, static checks).
4. Visual comparison results vs Stitch (Light & Dark) and any deviations.
5. Unresolved backend/contract/route dependencies and confirmation that unrelated git deletions were untouched.
