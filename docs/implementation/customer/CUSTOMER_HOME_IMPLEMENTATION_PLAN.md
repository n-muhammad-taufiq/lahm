# Lahm Customer Home Screen (`CUS-HOME-001`) — Implementation Plan

> **Planning-Only Deliverable.** No application source files have been modified and no Stitch designs have been altered or regenerated. Approval is required before running the Execution Agent.

## Plain-English Overview (For Quick Review)

**What this screen does:** Home is the main front door of the Customer App. Guests and signed-in customers land here to pick their delivery address, search Lahm, browse **Food**, **Meat**, and **Clothing** (**no Grocery**), explore popular items, swipe through featured local shops, and discover more products — even before logging in.

**What's wrong with the current prototype:** It uses hardcoded fake shops/prices (which don't match Stitch), tiny unreadable fonts, light-only colors, a cart badge showing **`0`** (against Lahm rules — it must hide at zero), a fake bottom bar baked inside the screen, non-clickable cards/links, and zero loading/empty/error/unserviceable states.

**What we are building:** A clean, production-ready Home screen powered by the new **Lahm Design System** (light + dark mode), a proper shared 3-tab bottom bar (**Home / Orders / Account**), honest empty/loading/error/unserviceable states, and a real backend-ready connection layer — **zero fake production data**.

---

## Architecture Summary (For Product Owner Review)

- **Separation of roles:** The **screen** only displays what it receives and reacts to taps. It never decides prices, open/closed status, or delivery eligibility.
- **Source of truth:**
  - **Signed-in customers:** Backend server owns cart count, serviceability, categories, and nearby outlets.
  - **Guests:** Device stores only their selected address and local guest cart count (no login needed to browse).
- **UI State vs Server Data:** Live backend data stays cached cleanly via TanStack Query (auto-refreshes on pull-to-refresh or reconnect). Simple screen choices (selected address preview, guest cart badge count) stay in a tiny local Zustand store.
- **Why there are NO fake products/shops:** The backend server currently has **zero live endpoints built**, and **no official API exists yet** for *Popular*, *Discover*, or *Featured merchants*. Until those backend APIs are approved and built, Home shows honest loading/empty/unavailable messages rather than pretending fake data is real.
- **Safe boundaries:** Home stays inside the **Customer App** only. Phone UI building blocks come from shared `@lahm/ui`; colors/fonts come from `@lahm/tokens`; API connection code lives inside `@lahm/api`.

### Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    subgraph App["Customer App (Phone)"]
        UI["Home Screen UI (Light & Dark)"]
        TAB["Shared 3-Tab Shell (Home | Orders | Account)"]
        LOCAL["Local App State (Guest Address & Cart Count)"]
        QUERY["Smart Data Cache (TanStack Query)"]
    end

    subgraph Shared["Shared Packages"]
        TOK["@lahm/tokens (Colors, Fonts, Spacing)"]
        COMP["@lahm/ui (Badges, Banners, Skeletons, Text)"]
        API["@lahm/api (HTTP Client & Error Handling)"]
    end

    subgraph Backend["Lahm Backend (NestJS — Not Live Yet)"]
        SVC["Service Area Check"]
        CAT["Categories API"]
        OUT["Nearby Outlets API"]
        CART["Customer Cart API (Auth)"]
        MISSING["Missing Contracts: Popular, Discover, Featured"]
    end

    TOK --> COMP
    COMP --> UI
    TAB --> UI
    LOCAL --> UI
    QUERY --> UI
    QUERY --> API
    API --> SVC
    API --> CAT
    API --> OUT
    API --> CART
    API -.->|"Needs API approval & build"| MISSING
```

### Screen Layout & User-Flow Diagram

```mermaid
flowchart TD
    H["Customer Home Screen"] --> LOC["Location Picker (Opens /location)"]
    H --> BAG["Shopping Bag + Badge (Hidden when 0)"]
    H --> BAN["Top Warning Banner (Only if unserviceable - no button inside)"]
    H --> SRCH["Search Bar (Opens /search)"]
    H --> CAT["Shop by Category: Food, Meat, Clothing (Opens /category/...)"]
    H --> POP["Popular across Lahm (2-col compact grid)"]
    H --> MER["Featured Merchants (Side-scroll carousel - Opens /outlet/...)"]
    H --> DIS["Discover across Lahm (2-col tall portrait grid)"]
    H --> TABS["Bottom Bar: Home | Orders | Account"]
```

---

## Design Source of Truth & Traceability

| Source | Identifier / Path | Status |
| --- | --- | --- |
| **Stitch Project** | `Lahm` — Project ID: `6200892111371167617` (`projects/6200892111371167617`) | Verified |
| **Stitch Screen** | `Lahm — Home` — Screen ID: `node_3796253158141427107` (`1206×2244`, `deviceType: DESKTOP` metadata, mobile layout) | Metadata retrieved |
| **Stitch Design System** | `Lahm — Design System` — Asset ID: `assets/canvas_node_node_262284660945929843` | Verified |
| **Visual Reference** | User-uploaded full-height Stitch screenshot (`media_1797745559367_3569f4dd.jpg`) | Inspected in full |
| **Stitch Raw HTML** | `projects/6200892111371167617/files/node_3796253158141427107` | **Blocked via MCP** (`JSON-RPC frame exceeded max length`); no local `lahm_home.html` |
| **Dark Mode Design** | Not present in Stitch | Derive strictly from `@lahm/tokens` `darkTheme` |
| **Primary Docs** | SRS (`PLT-002/005/006/008/013`, `CUS-001/005/006`, `CUS-F07`), API Design, Customer Master Plan, `MOBILE-DESIGN.md` | Verified |

---

## 1. Repository & Existing Implementation Assessment

| Area | Current State | Action Needed |
| --- | --- | --- |
| **Mobile SDK Alignment** | All 3 apps (`customer`, `merchant`, `delivery`) aligned on **Expo `58.0.22`**, **React `19.3.0`**, **RN `0.88.1`**, TS `~6.0.3`, NativeWind `^4.2.6`, Expo Router `~58.0.29` | Reuse as-is |
| **Design System** | `@lahm/tokens` (light/dark, `Manrope`, `Satisfy`, `Fira Code`) and `@lahm/ui` core primitives implemented; Customer `_layout.tsx` loads fonts + `LahmThemeProvider` | Reuse as-is |
| **Existing Home Prototype** | `HomeScreen.tsx`: hardcoded fake data/prices, tiny `7–12px` fonts, light-only hexes, `icon as never`, cart badge stuck at `0`, fake baked-in tab bar, non-interactive cards/links, static 2-col merchant grid, zero empty/error/unserviceable states | **Replace cleanly** |
| **Existing Routes** | Only `/`, `/location`, `/search`, `/category/[category]`, `/outlet/[outletId]` exist. **No `/cart`, `/orders`, `/account`, `/outlets`, or `/product/[id]` routes yet** | Guard interim taps honestly |
| **Tab Bar Starter** | `app-tabs.tsx` is an unused Expo starter template (`Home` only) | Replace with 3-tab `(tabs)/_layout.tsx` |
| **API & State Layer** | `frontend/packages/api/package.json` declares `@tanstack/react-query`, `axios`, `zustand`, `firebase`, but `src/index.ts` exports `{}`. `backend/src/` is only the NestJS starter skeleton | Wire `QueryClientProvider` + clean typed client base |
| **Testing & Git** | `eslint.config.js` + `tsc --noEmit` exist; **no Jest/RNTL runner installed**. Pre-existing uncommitted deletions in `backend/`, `packages/api`, `packages/ui`, `apps/merchant` must be preserved | Preserve git state; flag missing test runner |

---

## 2. Design Tokens & Visual Specs (Exact Match to Stitch)

| Home Element | Approved Token / Rule |
| --- | --- |
| **Background & Dividers** | `colors.surface` (`#FFFFFF` / `#111413`); `1px` `colors.outlineVariant` header/tab hairlines; **zero card shadows** |
| **Wordmark (`Lahm`)** | `LahmText` `brandWordmark` (`Satisfy_400Regular`, `28/32`) — light `#075C4B`, dark `colors.primary` (`#2FB89D`) |
| **Location Control** | Teal pin (`16`), `"Deliver to"` (`bodySm`, `secondaryText`), address (`labelSm`, `onSurface`, `numberOfLines={1}`) + chevron |
| **Bag & Cart Badge** | `bag-outline` (`22`) + `LahmBadge` (`colors.primary` / `onPrimary`) — **hidden when `count === 0`** |
| **Search Bar Trigger** | `surfaceContainerLow`, `radii.md` (`12`), min height `48`, leading search icon, `bodyMd` `onSurfaceVariant` placeholder |
| **Section Headings & Links** | `headlineSm` (`19/26`, `600`, `onSurface`) left; optional `labelSm` (`12/16`, `600`, `primary`) right |
| **Cards & Images** | Flat borderless editorial cards, `expo-image` (`contentFit="cover"`), `radii.md` (`12`); **Popular** `4:3`, **Featured Merchants** `16:10` horizontal carousel peeking card 2, **Discover** `3:4` tall portrait |
| **Titles, Prices & Meta** | `titleMd` (`15/20`, `600`, `onSurface`) with **`tabularNums`** on `₹` INR prices; `bodySm` (`12/16`, `onSurfaceVariant`) for branch & delivery window |
| **Spacing & Touch Targets** | `pageMargin: 16`, `gutterCard: 12`, `section: 28`; every tappable control `>= 44×44` |
| **Bottom Tabs (3 only)** | **Home**, **Orders**, **Account** — active `colors.primary`, inactive `colors.secondaryText` |

---

## 3. Shared & Home Component Inventory

- **Reuse from `@lahm/ui`:** `LahmText`, `LahmBadge`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, `LahmSkeleton`, `useLahmTheme()`.
- **New Home-specific components (`src/features/home/components/`):**
  1. `HomeHeader.tsx` — wordmark, location selector, bag button + conditional badge
  2. `HomeSectionHeader.tsx` — section title + optional teal link (`44px` tap target)
  3. `CategoryTileRow.tsx` — 3-column strip (`Food`, `Meat`, `Clothing` — **no Grocery**)
  4. `HomeProductCard.tsx` — single flat card supporting `aspectVariant: 'compact' | 'portrait'`
  5. `FeaturedMerchantCard.tsx` — wide `16:10` horizontal carousel card
  6. `HomeLoadingSkeleton.tsx` — geometry-matched tonal loading placeholders
- **New Home data/state files (`src/features/home/`):**
  - `types/home.types.ts` (strict TS, zero `any`)
  - `services/homeDiscovery.service.ts` (documented endpoints only; zero fake fallbacks)
  - `hooks/useHomeDiscovery.ts` (TanStack Query + `RefreshControl` + location-scoped keys)
  - Lightweight Zustand store for selected location summary + guest distinct cart count

---

## 4. Backend / API Dependencies

| Data Need | Documented Endpoint | Live Today? | Status |
| --- | --- | --- | --- |
| Serviceability check | `GET /api/v1/service-areas/check` | No | Ready in API doc |
| Launch categories | `GET /api/v1/catalog/categories` | No | Ready in API doc |
| Nearby outlets | `GET /api/v1/outlets/nearby` | No | Ready in API doc *(no `featured` flag yet)* |
| Auth cart badge count | `GET /api/v1/customer/cart` | No | Ready in API doc *(guest = local store)* |
| **Popular across Lahm** | **None documented** | No | **Missing API contract** |
| **Discover across Lahm** | **None documented** | No | **Missing API contract** |
| **Featured merchants** | **None documented** | No | **Missing API contract** |

---

## 5. Required Screen States & Interactions

| State / Trigger | Behavior |
| --- | --- |
| **Initial loading** | `HomeLoadingSkeleton` (tonal placeholders matching real card shapes) |
| **Pull to refresh** | Native `RefreshControl` (`colors.primary`) keeping content visible while refetching |
| **No location selected** | Header shows `"Select location"`; non-blocking prompt; categories stay browsable |
| **Unserviceable address (`CUS-005`/`CUS-006`)** | Top `LahmBanner` (`tone="warning"`); browsing stays on; **NO "Change Address" button inside the banner** |
| **Empty results** | `LahmEmptyState` with honest message + single next action |
| **API error / backend not configured** | `LahmErrorState` with explicit **Retry** (or honest notice) — **zero fake items** |
| **Offline** | Non-blocking warning `LahmBanner`; no silent mutation queuing |
| **Light / Dark theme** | System default + manual override via `useLahmTheme()` |
| **Interactions** | Location → `/location`; Search → `/search`; Category → `/category/[category]`; Merchant → `/outlet/[outletId]`; Product/Links/Bag → safe interim behavior until target routes are built |

---

## 6. Implementation Sequence (5 Small Batches)

| Batch | Focus | Key Files | Acceptance Gate |
| --- | --- | --- | --- |
| **1** | **API & Query Provider Setup** | `apps/customer/src/app/_layout.tsx`, minimal `packages/api` base client | `tsc --noEmit` passes; boots cleanly when `EXPO_PUBLIC_API_URL` is unset |
| **2** | **Home Types, Service & Hooks** | `src/features/home/types/`, `services/`, `hooks/`, guest store | Zero `any`, zero fake catalogues, explicit pending-contract slots |
| **3** | **Modular Home Components** | `src/features/home/components/*` (6 focused files) | Zero hardcoded colors/fonts/shadows; `44×44` targets; `expo-image`; no nested vertical `FlatList` |
| **4** | **Rebuild `HomeScreen.tsx` & 3-Tab Shell** | `src/features/home/screens/HomeScreen.tsx`, `src/app/(tabs)/_layout.tsx` | All §5 states work; badge hidden at `0`; unserviceable banner has no internal button |
| **5** | **Verify & Compare vs Stitch** | Static checks + Light/Dark comparison vs Stitch screenshot | `tsc --noEmit` & `expo lint` pass; deviations & gaps reported honestly |

---

## 7. Testing & Acceptance Criteria

- **Automated checks:** `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`), `npm --prefix frontend/apps/customer run lint`, zero forbidden values / `any` / `as never` / `Grocery` / hardcoded arrays. *(Note: No Jest/RNTL runner is installed yet.)*
- **Functional:** Cart badge hidden at `0` / shown with `tabularNums` at `> 0`; unserviceable banner has zero internal button; Food/Meat/Clothing only; all empty/error/offline/loading states work without fake data; working routes navigate properly.
- **Visual vs Stitch:** Matches header layout, `Satisfy` wordmark, search bar, 3-col category strip, 2-col `4:3` popular grid, horizontal `16:10` featured merchants carousel peeking card 2, 2-col `3:4` discover grid, flat borderless cards, and 3-tab bottom bar in both Light & Dark mode.

---

## 8. Decisions & Risks (Confirm Before Execution)

1. **Missing Backend APIs (Critical):** Confirm building real typed hooks with **honest empty/unconfigured states** (zero fake data) until `Popular`, `Discover`, and `Featured` backend contracts are approved and live *(recommended)*.
2. **3-Tab Shell Structure:** Confirm moving Home into `src/app/(tabs)/_layout.tsx` with minimal `orders.tsx` & `account.tsx` stubs so pushed routes (`/location`, `/search`, `/category/*`, `/outlet/*`) automatically cover the tab bar *(recommended)*.
3. **Unbuilt Linked Routes:** Confirm `See all` / `Browse all` / `View merchants` → `/search`, product card → `/outlet/[outletId]` when `outletId` exists, and Bag icon → disabled/informational notice until Cart is built.
4. **Stitch HTML MCP Limit:** `download_file` failed (`JSON-RPC frame exceeded max length`); minor spacing derives from the uploaded screenshot + `@lahm/tokens`.
5. **No Automated Test Runner Yet:** Confirm whether to add Jest/RNTL in a separate task after Home.
6. **Legacy Cropped PNGs (`assets/images/home/*.png`):** Must **not** be rendered as fake production catalogue items.
