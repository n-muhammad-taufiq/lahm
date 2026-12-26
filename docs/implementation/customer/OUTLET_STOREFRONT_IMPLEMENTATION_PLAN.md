# Lahm Customer Outlet Storefront (`CUS-STORE-001`) — Implementation Plan

> **Planning-Only Deliverable.** No application source files have been modified and no Stitch designs have been altered or regenerated. Approval is required before running the Execution Agent.

## Plain-English Overview (For Quick Review)

**What this screen does:** Tapping any shop on Home, Category Results, or Search opens its **Outlet Storefront**. Customers see the shop's cover photo, open/closed status, delivery window, search inside that shop, jump between menu sections, and add items to their cart (or tap **Select** on customizable items like Shawarma or Mandi once the Product Details screen is built).

**What's wrong with the current version in the repo:** It only works for **one fake shop** (`Cedar & Hearth`) — every other shop shows *"This outlet design is not available yet"*. It also uses fake products with expiring web image links, tiny `9–11px` fonts, light-only colors, a hardcoded address, counts **total units** instead of **distinct items** on the bag badge (violating Lahm rules), skips the **single-outlet cart conflict dialog**, and has zero loading/error/offline/closed/unserviceable states.

**What we are building:** A dynamic, light-and-dark **Outlet Storefront** that works for **any** `outletId` from Lahm's backend (`GET /outlets/:id` & `/outlets/:id/products`), enforces Lahm's single-outlet cart and distinct-item badge rules, shows clear banners when a shop is closed or the address is unserviceable, and contains **zero fake shops or menus**.

---

## Architecture Summary (For Product Owner Review)

- **Backend is the authority:** Outlet open/closed status, `orderingEnabled`, menu sections, prices, stock, quantity limits, and whether an item is customizable all come from Lahm's server — never hardcoded.
- **Guest vs Signed-in Cart (Zero Duplication):**
  - **Guest:** Local device cart via **Zustand** (single outlet at a time; persisted; prices informational until checkout).
  - **Signed-in:** Server-owned cart via **TanStack Query** (`GET/POST/PATCH/DELETE /api/v1/customer/cart*` with `carts.version` concurrency check; `409` reloads server cart).
- **Single-Outlet Guard (`CUS-F07`):** Adding from a different outlet prompts a confirmation dialog (*"Clear current cart & add"* vs *"Keep current cart"*).
- **Offline Safety:** Per revised SRS, cart controls stay **enabled**; tapping offline shows an error toast/banner, applies nothing locally, and **queues nothing**.

### Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    subgraph App["Customer App (Phone)"]
        ST["Outlet Storefront (Light & Dark)"]
        LOC["Location Picker (/location)"]
        GUEST["Local Guest Cart (Zustand)"]
        QUERY["Smart Data Cache (TanStack Query)"]
    end

    subgraph Shared["Shared Packages"]
        TOK["@lahm/tokens"]
        COMP["@lahm/ui (Text, Badge, SearchBar, Banner, Button, States)"]
        API["@lahm/api (HTTP Client & Errors)"]
    end

    subgraph Backend["Lahm Backend (Not Live Yet)"]
        OUT["GET /api/v1/outlets/:outletId"]
        PROD["GET /api/v1/outlets/:outletId/products"]
        SVC["GET /api/v1/service-areas/check"]
        CART["GET/POST/PATCH/DELETE /api/v1/customer/cart* (Auth)"]
    end

    TOK --> COMP --> ST
    ST --> LOC
    GUEST -->|"Guest mode"| ST
    ST --> QUERY --> API
    API --> OUT
    API --> PROD
    API --> SVC
    API --> CART
```

### User-Flow Diagram

```mermaid
flowchart TD
    IN["From Home / Category / Search (/outlet/:outletId)"] --> ST["Outlet Storefront"]
    ST --> BACK["Back Button (Return to previous / Category)"]
    ST --> LOC["Header Address (Opens /location)"]
    ST --> BAG["Header Bag + Distinct Badge (Hidden when 0)"]
    ST --> HERO["Outlet Hero + Open/Closed + Banners"]
    ST --> SRCH["Search in Outlet + Clear Button"]
    ST --> SECT["Section Chips (All items + server sections)"]
    ST --> LIST["Product Rows"]
    LIST -->|"Customizable"| SEL["Select -> Wait for CUS-PRODUCT-001"]
    LIST -->|"Simple & Available"| ADD["Add / - qty + Stepper (Single-outlet guard)"]
    LIST -->|"Unavailable"| DIS["Muted Row + Disabled Unavailable Button"]
    ADD --> BAR["Sticky Bottom Cart Bar -> View Cart (Wait for CUS-CART-001)"]
```

---

## 1. Scope & Objectives
- **Application:** Customer App (`frontend/apps/customer`).
- **Screen:** **Outlet Storefront** (`CUS-STORE-001`, P0).
- **Route:** `/outlet/[outletId]` ([`[outletId].tsx`](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/app/outlet/%5BoutletId%5D.tsx) → [OutletStorefrontScreen.tsx](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/storefront/screens/OutletStorefrontScreen.tsx)).
- **Entry Points:** Home featured merchants, Category Results outlet cards, Search Results.
- **Exit Points:** Back button (fallback to `/`), header location → `/location`, `Select` (guarded until `CUS-PRODUCT-001`), header bag & `View Cart` (guarded until `CUS-CART-001`).
- **No Tab Bar:** Covers the Home tab bar (per [MOBILE-DESIGN.md](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/MOBILE-DESIGN.md) & Stitch).
- **Out of Scope:** `CUS-PRODUCT-001` (customization sheet/screen), `CUS-CART-001` (Cart & Checkout), item free-text notes (excluded in v1!), ratings/reviews, discounts/coupons.

---

## 2. Repository Findings (Verified Current State)

| Area | Verified Finding | Classification |
| --- | --- | --- |
| **Stack & SDK** | Expo `58.0.22`, React `19.3.0`, RN `0.88.1`, TS `~6.0.3`, NativeWind `^4.2.6`, Expo Router `~58.0.29` | Confirmed |
| **Shared UI, Tokens & API** | `@lahm/tokens`, `@lahm/ui`, `@lahm/api`, `useCustomerHomeStore`, `formatInrPrice` (`home.types.ts`), and `homeDiscovery.service.ts` all exist | Confirmed (Reuse!) |
| **Existing Prototype** | [OutletStorefrontScreen.tsx](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/storefront/screens/OutletStorefrontScreen.tsx): locks out every `outletId !== 'cedar-hearth'`, hardcoded fake menu & expiring `lh3` URLs, hardcoded address, light-only shim, `9–11px` fonts, sub-44px controls, badge counts **total units** (SRS bug!), no `Add` state for qty `0`, no single-outlet confirmation dialog, no offline/loading/error/closed/unserviceable states | Confirmed (Replace!) |
| **Missing Routes** | `/product/[outletProductId]` (`CUS-PRODUCT-001`) and `/cart` (`CUS-CART-001`) do **not** exist yet | Confirmed |
| **Backend Status** | `backend/src/` is still the NestJS starter skeleton (zero live endpoints) | Confirmed |
| **Testing & Git** | `tsc --noEmit` & `expo lint` available; **no Jest/RNTL runner installed**. Preserve all pre-existing uncommitted deletions in git | Confirmed |

---

## 3. Stitch Project & Screen References (Read-Only)

| Reference | Identifier / Path | Retrieval Status |
| --- | --- | --- |
| **Stitch Project** | `Lahm` — Project ID: `6200892111371167617` | Verified |
| **Screen** | `Lahm — Outlet Storefront` — Screen ID: `node_17688231606704132524` (`390×1578`, `MOBILE`, `DESIGN`) | Verified via `get_screen` |
| **Design System** | `Lahm — Design System` — `assets/canvas_node_node_262284660945929843` | Verified |
| **Local HTML Export** | [lahm_outlet_storefront.html](file:///c:/Users/afriq/Documents/company/project-lahm/design_phase_outputs/ui_designs/customer/lahm_outlet_storefront.html) | Inspected in full (lines 1–584) |
| **Visual Screenshot** | User-uploaded screenshot (`media_1797761494654_9caedccb.jpg`) | Inspected in full |
| **Dark Mode Variant** | Not present in Stitch | Derive strictly from `@lahm/tokens` `darkTheme` |

---

## 4. Relevant Requirements & Conflicts

### Confirmed Rules
- **Cart badge (`CUS-F07`):** Count of **distinct products** (NOT total units); includes unavailable items; **hidden when `0`**.
- **Single outlet per cart (`CUS-F07`):** Adding from another outlet requires explicit confirmation (**Clear current cart & add** vs **Keep current cart & cancel**).
- **Controls (`CUS-F07`):** `+`/`-` only (no direct numeric typing); decreasing to `0` removes item immediately (no confirm); no item free-text notes; per-item spinner prevents overlapping updates on the **same item** while other items stay interactive.
- **Offline (Revised SRS):** Cart controls remain **enabled**; tapping offline shows an error toast/banner, applies nothing locally, and **queues nothing**.
- **Guest vs Auth Cart (`MAD-006`, `MAD-007`):** Guest cart local in Zustand (no expiry, non-authoritative prices); auth cart server-owned via TanStack Query with `carts.version` concurrency (`409` reloads latest server cart).
- **Closed / Unavailable outlet (`CUS-001`, `PLT-013`):** Customers can browse items, but ordering/add-to-cart is paused with an honest banner.
- **Unavailable item:** Shown visibly dimmed with `"Unavailable"` disabled button; cannot be added to cart.
- **Unserviceable address (`CUS-005`, `CUS-006`):** Warning `LahmBanner` with **NO** internal "Change Address" button.
- **Honest copy & imagery (`PLT-006`, Screen Inventory §8):** Variable delivery windows; INR `₹` `tabularNums`; zero discounts/loyalty; zero animal/raw-meat imagery.

### Conflicts / Gaps Flagged
1. **Cart Badge Bug in Stitch HTML & Prototype:** Both `lahm_outlet_storefront.html` and prototype `OutletStorefrontScreen.tsx` sum **total units** (`totalItems += qty`). **Must fix:** Header badge shows **distinct product count** per confirmed SRS `CUS-F07`.
2. **Outlet Unavailable Banner Tone:** Stitch HTML uses `error` red (`#BA1A1A`) on the closed-outlet banner; Design System §1.2 designates `warning` (`#9A5B00` / `#F5B841`) for temporary/operational availability notices. Recommend `tone="warning"`.
3. **Cart Stepper `qty === 0` State:** Stitch HTML only displays `Select`, `- 1 +`, and `Unavailable`. For simple available items with `0` in cart, render an outlined **`Add`** button (`minWidth: 80`) that switches to the teal **`- qty +`** stepper once added!
4. **Menu Sections Field:** `API Design` does not guarantee every outlet returns custom section labels (`Flatbreads & Grill`, etc.). If sections are missing, hide the section pill bar and render a clean flat product list (zero fake section names!).
5. **Unbuilt Target Routes:** `CUS-PRODUCT-001` (`Select`) and `CUS-CART-001` (`View Cart` / Bag icon) do not exist yet — guard honestly without bypassing customization or crashing.

---

## 5. Screen Structure (Matching Stitch `node_17688231606704132524`)

1. **Compact Sticky Header (`surface`, bottom `1px` `outlineVariant`):** `44×44` circular back button, pressable `"Deliver to"` + selected address (or `"Select location"`) → `/location`, `44×44` circular bag button + conditional `LahmBadge` (**distinct count**, hidden at `0`).
2. **Outlet Overview (scroll header):** `16:9` hero photo (`radii.md`, `expo-image`), title (`headlineLg`, `onSurface`) + status pill (`Open now` in `primaryHover`/`primary` or `Closed` in `onSurfaceVariant`, `surfaceContainerLow` `radii.full`), category + tagline (`bodyMd`, `onSurfaceVariant`), delivery window + locality (`bodySm`, `onSurfaceVariant`). Conditional **Outlet unavailable** `LahmBanner` (`tone="warning"`) when closed/paused; conditional **Unserviceable** `LahmBanner` (`tone="warning"`, **no** internal button).
3. **Search Within Outlet:** `LahmSearchBar` (`surfaceContainerLow`, `radii.md`, height `48`, placeholder `` `Search in ${outlet.name}` ``, clear button).
4. **Section Navigation Pills (only when server provides `>= 2` sections):** Horizontal `ScrollView` (`All items` + server sections; active `colors.primary`/`onPrimary`, inactive `surfaceContainerLow`/`onSurface`, `radii.full`, visual `36px` + `hitSlop={4}`).
5. **Product Rows (`FlatList` with `section` header rows, hairline dividers `outlineVariant`):**
   - Left (`flex: 1`): product name (`titleMd`, pressable for customizable items), description (`bodySm`, `onSurfaceVariant`), price (`titleMd`, `tabularNums`, `formatInrPrice`) + inline status (`• Customizable`, `Available`, `• Unavailable`, `• Portion options`).
   - Right (`width: 84–88`, centered): `80×80` thumbnail (`radii.default`, `expo-image`, dimmed when unavailable) + control: **`Select`** (outlined, customizable), **`Add`** (outlined, simple & qty `0`), **`- qty +`** (filled teal stepper with inline spinner when updating), or **`Unavailable`** (disabled tonal `surfaceContainer` pill).
6. **Sticky Bottom Single-Outlet Cart Bar (shown ONLY when cart has items from this outlet):** `surface`, top `1px` `outlineVariant`, safe-area bottom inset, summary (`"{N} {item/items} • ₹{subtotal}"` `tabularNums`, `"Cart for {outlet.name} only"` `bodySm` `onSurfaceVariant`), primary **`View Cart`** `LahmButton`. *(Note: When cart belongs to a **different** outlet, don't show that other outlet's subtotal under this outlet's bar — keep bar scoped honestly!)*

---

## 6. Component Architecture

- **Reuse from `@lahm/ui`:** `LahmText`, `LahmButton`, `LahmBadge`, `LahmSearchBar`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, `LahmSkeleton`, `useLahmTheme()`.
- **Reuse from Customer App:** `useCustomerHomeStore` (location, auth, offline, guest distinct count), `formatInrPrice`, `checkDeliveryServiceability`, `isHomeBackendConfigured`.
- **New Shared Customer Cart Foundation (minimal, needed right here!):**
  - `src/features/cart/stores/useGuestCartStore.ts` — Device-local **guest** cart (Zustand): `{ outletId, outletName, items: [{ key, productId, variantId, name, unitPrice, quantity, isAvailable }] }` + actions (`addItem`, `updateQuantity`, `clearAndAdd`, `clearCart`) + derived `distinctCount` (syncs `useCustomerHomeStore.guestDistinctCartCount`!).
- **New Storefront Components (`src/features/storefront/components/`):**
  1. `StorefrontHeader.tsx` — back, location picker, bag + distinct badge
  2. `OutletHeroSection.tsx` — `16:9` photo, title, status pill, meta, unavailable/unserviceable banners
  3. `StorefrontSectionPills.tsx` — horizontal section tab chips (auto-hidden when `< 2` sections)
  4. `StorefrontProductRow.tsx` — `80×80` thumbnail + `Select` / `Add` / `- qty +` (with per-item spinner) / `Unavailable`
  5. `StorefrontCartBar.tsx` — sticky single-outlet summary bar + `View Cart`
  6. `StorefrontLoadingSkeleton.tsx` — hero + search + 4 product-row tonal placeholders
- **New Storefront Data/Hooks (`src/features/storefront/`):**
  - `types/storefront.types.ts` (strict TS, `numeric(12,2)` prices, `numeric(12,3)` qty rules: `minOrderQty`, `maxOrderQty`, `orderQtyStep`, `availableStock`, zero `any`)
  - `services/storefront.service.ts` (`fetchOutletDetail`, `fetchOutletProducts`, auth cart mutation wrappers with `carts.version` + `409` handling)
  - `hooks/useOutletStorefront.ts` (TanStack Query for outlet + products, client search/section filtering, cart actions with single-outlet `Alert.alert` confirm, offline refusal, per-item `pendingItemIds` set)

---

## 7. Design-System Specifications

| Element | Approved Token / Value |
| --- | --- |
| Surface / Dividers | `colors.surface` (`#FFFFFF` / `#111413`), `1px` `colors.outlineVariant` |
| Hero image | `aspectRatio: 16 / 9`, `radii.md` (`12`), flat (zero shadow) |
| Outlet title | `headlineLg` (`24/30`, `700`, `colors.onSurface`) |
| Status pill | `labelSm` (`12/16`, `600`), `radii.full`, `surfaceContainerLow`, `primaryHover`/`primary` (open) or `onSurfaceVariant` (closed) |
| Search bar | `LahmSearchBar` (`surfaceContainerLow`, `radii.md`, height `48`) |
| Section chips | `radii.full`, `labelSm`, visual `minHeight: 36` + `hitSlop={4}` |
| Section headings | `headlineSm` (`19/26`, `600`, `onSurface`) |
| Product title / price | `titleMd` (`15/20`, `600`, `onSurface`, **`tabularNums`** on `₹`) |
| Product description / status | `bodySm` (`12/16`, `400`, `onSurfaceVariant`; `"Available"` in `primaryHover`/`primary`) |
| Product thumbnail | `80×80`, `radii.default` (`8`), `opacity: 0.6` when unavailable |
| Controls (`Select`/`Add`/`- qty +`/`Unavailable`) | `minWidth: 80`, visual `36px` + `hitSlop={4}`, `radii.default` (`8`), flat (no shadows) |
| Cart bar | `surface`, top `1px` `outlineVariant`, `titleMd` `tabularNums` + `bodySm` + primary `LahmButton` (`minHeight: 44`) |

---

## 8. Backend & API Dependencies

| Need | Documented Endpoint | Live? | Auth / Notes |
| --- | --- | --- | --- |
| Outlet details & status | `GET /api/v1/outlets/{outletId}` | No | Public/Guest; returns open/closed, `orderingEnabled`, delivery window, locality, hero media |
| Outlet product listings | `GET /api/v1/outlets/{outletId}/products` | No | Public/Guest; returns sellable prices, availability, stock/qty rules, customizable flag, optional section |
| Serviceability check | `GET /api/v1/service-areas/check` | No | Public/Guest; shared cache with Home |
| Auth cart read/mutate | `GET /customer/cart`, `POST /customer/cart/items`, `PATCH /customer/cart/items/{itemId}`, `DELETE /customer/cart/items/{itemId}` | No | **Auth required**; sends expected `carts.version` (`409` reloads latest server cart) |
| **Note on `itemCount` vs `distinctItemCount`** | API Design §5.2 | No | Confirm cart response returns both distinct product count (for badge) and line subtotal (server-computed!) |

---

## 9. Interaction & Navigation Matrix

| Control | Behavior | Edge Case |
| --- | --- | --- |
| Back arrow / Android back | `router.canGoBack() ? router.back() : router.replace('/')` | Safe cold-start fallback |
| Header location row | `router.push('/location')` | Shows `"Select location"` if unset |
| Bag button / `View Cart` | Guarded until `CUS-CART-001` exists | Badge strictly hidden at `0` |
| Search input & clear | Client filter over fetched outlet products; clear button resets query | Empty search state shows clear recovery |
| Section chip | Filter list to selected section (or `All items`) | Auto-hidden when `< 2` sections |
| `Add` / `+` / `-` | Offline → error notice, apply/queue nothing! Different outlet → native `Alert.alert` confirm (*Clear cart & add* vs *Cancel*). Respect `min`/`max`/`step`/stock. Decrement to `0` → remove immediately (no confirm). Disable button + show spinner for that item while updating! | Closed/paused outlet blocks Add with disabled state |
| `Select` (customizable) | Guarded until `CUS-PRODUCT-001` exists | Never silently add item missing required choices |
| Pull to refresh | `RefreshControl` refetches outlet + products (+ auth cart) | Keeps visible content while refreshing |

---

## 10. Application States Covered
- Initial loading (`StorefrontLoadingSkeleton`)
- Pull-to-refresh
- Empty menu (outlet exists with 0 listed products → `LahmEmptyState`)
- Empty search (`"No matching items"` + clear search button)
- Outlet not found (`404` → `LahmEmptyState` + Back to Home)
- Outlet closed / ordering paused (`LahmBanner` `tone="warning"`, browsing on, Add disabled)
- Unserviceable address (`LahmBanner` `tone="warning"`, **no** internal button)
- Product unavailable (dimmed thumbnail, muted text, disabled `Unavailable` button)
- Per-item cart mutation loading (spinner inside that stepper only)
- Cart `409` conflict (reload server cart + show brief notice)
- Offline (banner + cart controls remain enabled; tap shows error & queues nothing)
- Backend unconfigured / API error (`LahmErrorState` + Retry — **zero fake menu!**)
- Light & Dark themes (system default + manual override)

---

## 11. Accessibility & Performance
- Every interactive control hits `>= 44×44` (`hitSlop={4}` on `36px` visual pills/buttons/steppers).
- Distinct `accessibilityLabel`s on `-`/`+` (e.g., `"Decrease quantity of Pistachio Kunafa"`).
- Per-item busy state uses `accessibilityState={{ busy: true, disabled: true }}`.
- `FlatList` with `recyclingKey={item.id}`, memoized `StorefrontProductRow`, `expo-image` (`contentFit="cover"`, `transition={150}`, `cachePolicy="memory-disk"`).
- `ListHeaderComponent` contains hero + search + section chips (never nest vertical `FlatList` inside `ScrollView`!).
- Note: Use `Alert.alert` for the single-outlet cart replacement dialog (zero extra dependencies!).

---

## 12. Implementation Sequence (5 Small Batches)

| Batch | Focus | Expected Files | Gate |
| --- | --- | --- | --- |
| **1** | Types, Storefront Service & Guest Cart Store | `src/features/storefront/types/storefront.types.ts`, `services/storefront.service.ts`, `src/features/cart/stores/useGuestCartStore.ts` | Zero `any`, single-outlet logic, distinct count synced to `useCustomerHomeStore` |
| **2** | Storefront Hook | `src/features/storefront/hooks/useOutletStorefront.ts` | Works for **any** `outletId`; handles offline/409/per-item loading/section filtering |
| **3** | 6 Focused Components | `src/features/storefront/components/*` | `@lahm/tokens`/`@lahm/ui` only; `44×44` targets; `expo-image`; Light & Dark |
| **4** | Rebuild `OutletStorefrontScreen.tsx` | `src/features/storefront/screens/OutletStorefrontScreen.tsx` | Removes `cedar-hearth` lock, fake data, `lh3` URLs; all §10 states |
| **5** | Verify & Compare vs Stitch | `tsc --noEmit`, `expo lint`, static checks, Light/Dark vs Stitch | 0 errors; honest gap report |

---

## 13. Testing Strategy & Acceptance Criteria
- **Static checks:** `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`), `npm --prefix frontend/apps/customer run lint`, zero hardcoded hexes / `any` / `lh3.googleusercontent.com` / `cedar-hearth` lock / fake product arrays. *(No Jest/RNTL runner installed yet.)*
- **Functional:** Works for any `outletId`; header badge shows **distinct** product count (hidden at `0`); single-outlet conflict triggers confirm dialog; offline tap shows error & queues nothing; qty `0` shows `Add`, `>= 1` shows `- qty +`, decrement to `0` removes item; closed outlet disables Add while keeping browsing open; unserviceable banner has no internal button; `Select` / `View Cart` guarded honestly.
- **Visual vs Stitch:** Matches header, `16:9` hero, title + status pill, search bar, section pills, `80×80` product rows (`Select`/`Add`/stepper/`Unavailable`), and sticky bottom single-outlet cart bar in Light & Dark mode.

---

## 14. Risks, Unresolved Questions & Decisions Requiring Approval
1. **Badge Count Fix (`CUS-F07`):** Confirm fixing Stitch's unit-sum bug so the header bag badge shows **distinct product count** (hidden at `0`) *(confirmed by SRS!)*.
2. **Closed Outlet Banner Tone:** Use `tone="warning"` (per Design System) instead of Stitch HTML's `error` red? *(Recommended.)*
3. **Bottom Cart Bar Display:** Show **distinct item count + subtotal** (or total units + subtotal) clearly labeled for this outlet only — note guest subtotal is informational only until backend checkout quote!
4. **Guest Cart Persistence:** In-memory Zustand vs persisting to storage (e.g., `AsyncStorage` isn't installed yet in `customer/package.json` — keep in-memory now and flag installing `@react-native-async-storage/async-storage` before `CUS-CART-001` so guest carts survive app restarts per `CUS-F07`!).
5. **Unbuilt Target Routes:** Keep `Select` (`CUS-PRODUCT-001`) and `View Cart` / Bag (`CUS-CART-001`) cleanly guarded until those screens are built.
6. **Zero Fake Fallback:** Confirm empty/error/unconfigured states render honestly with zero fake menu until backend APIs are live *(recommended per `AGENTS.md`)*.
