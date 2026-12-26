# Lahm Customer App — Outlet Storefront (`CUS-STORE-001`) Review Report

**Re-Review Date:** 2026-12-20  
**Reviewer Role:** Independent UI Review & Quality Assurance Agent  
**Application:** Customer App (`frontend/apps/customer`)  
**Screen:** Outlet Storefront (`CUS-STORE-001`, route `/outlet/[outletId]`)  
**Final Status:** **CHANGES REQUIRED** *(zero Critical/High code defects remain; blocked strictly on `STORE-002` live Light & Dark runtime screenshots)*

---

## 1. Review Scope & Sources Inspected

| Source | Identifier / Path | Status |
| --- | --- | --- |
| **Stitch Project** | `Lahm` — Project ID: `6200892111371167617` | Verified via `StitchMCP get_screen` (read-only) |
| **Stitch Screen** | `Lahm — Outlet Storefront` — Screen ID: `node_17688231606704132524` (`390×1578`, `MOBILE`, `DESIGN`) | Metadata verified (`screenshot: {}` on MCP) |
| **Stitch Local HTML** | `design_phase_outputs/ui_designs/customer/lahm_outlet_storefront.html` | Inspected in full (lines 1–584) |
| **Stitch Visual Reference** | User-uploaded screenshot `media_1797774796872_4242d70b.jpg` | Inspected in full |
| **Implementation Plan** | `docs/implementation/customer/OUTLET_STOREFRONT_IMPLEMENTATION_PLAN.md` | Inspected in full (lines 1–268) |
| **Runtime App Screenshots** | Not provided (Light / Dark) | **Unavailable — visual runtime verification incomplete (`STORE-002`)** |

### Implementation Files Inspected
- `frontend/apps/customer/src/app/outlet/[outletId].tsx`
- `frontend/apps/customer/src/features/storefront/screens/OutletStorefrontScreen.tsx`
- `frontend/apps/customer/src/features/storefront/components/StorefrontHeader.tsx`
- `frontend/apps/customer/src/features/storefront/components/OutletHeroSection.tsx`
- `frontend/apps/customer/src/features/storefront/components/StorefrontSectionPills.tsx`
- `frontend/apps/customer/src/features/storefront/components/StorefrontProductRow.tsx`
- `frontend/apps/customer/src/features/storefront/components/StorefrontCartBar.tsx`
- `frontend/apps/customer/src/features/storefront/components/StorefrontLoadingSkeleton.tsx`
- `frontend/apps/customer/src/features/storefront/hooks/useOutletStorefront.ts`
- `frontend/apps/customer/src/features/storefront/services/storefront.service.ts`
- `frontend/apps/customer/src/features/storefront/types/storefront.types.ts`
- `frontend/apps/customer/src/features/cart/stores/useGuestCartStore.ts`

---

## 2. Automated Verification Results (Independent Run)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`) | **PASS** (`BUILD_EXIT=0`, **0 errors across the entire Customer App**) |
| ESLint | `npm --prefix frontend/apps/customer run lint` (`expo lint`) | **0 errors / 0 warnings in `storefront/`, `cart/`, & `app/outlet/`** (`LINT_EXIT=1` due to pre-existing out-of-scope `src/hooks/use-color-scheme.web.ts:11`) |
| Static Audit | `Select-String` across `src/features/storefront/`, `src/features/cart/`, `src/app/outlet/` | **PASS** — 0 hex literals, `any`, `as never`, `@ts-ignore`, `lh3.googleusercontent`, fake menu items, `Grocery`, `style={({ pressed }) =>`, shadows, `console.log`, or `TODO`/`FIXME` *(only substring match: `"published any items"` prose at `OutletStorefrontScreen.tsx:494`)* |
| Unit / Component Tests | Not available | **NOT RUN** — no Jest/RNTL test runner installed in `frontend/apps/customer/package.json` |

---

## 3. Prior Findings Independently Verified as Fixed

All prior code defects from the earlier review pass were re-checked directly in source and confirmed resolved:
- `STORE-001` (Critical — `Pressable` callback styles): **Verified fixed** (0 remaining `style={({ pressed }) =>` occurrences).
- `STORE-003` (High — products API failure masked as empty menu): **Verified fixed** (`OutletStorefrontScreen.tsx:469-486`).
- `STORE-004` (High — contradictory `Open now` pill & `deliveryWindow`): **Verified fixed** (`OutletHeroSection.tsx:26-37`, `80-95`).
- `STORE-005` (High — silent auth cart failure & blind `expectedVersion: 0`): **Verified fixed** (`useOutletStorefront.ts:414-431`; `OutletStorefrontScreen.tsx:261-278`).
- `STORE-006` (Medium — stepper horizontal tap width): **Verified fixed** (`stepper` widened to `96`, `stepperButton` `36×36` + `hitSlop` = `44×44` effective tap area).
- `STORE-007` (Medium — silent `serviceabilityQuery.error`): **Verified fixed** (`useOutletStorefront.ts:641-643`; `OutletStorefrontScreen.tsx:243-259`).
- `STORE-009` (Medium — generic error copy): **Verified fixed** (`resolveErrorMessage` at `OutletStorefrontScreen.tsx:43-45`).
- `STORE-010` (Low — hairline borders, paused `Select` copy, guest `Est.` subtotal, non-contiguous section grouping): **Verified fixed**.

---

## 4. Dimension Summaries

- **Visual Review:** **CHANGES REQUIRED (verification artifact only).** Header, `16:9` hero, title + status pill, `LahmSearchBar`, horizontal section pills, `80×80` product rows with `border-t`/`border-b` hairlines, `Select`/`Add`/`- qty +`/`Unavailable` controls, and sticky bottom single-outlet cart bar match Stitch (`node_17688231606704132524` / `lahm_outlet_storefront.html` / `media_1797774796872_4242d70b.jpg`) with approved SRS/DS differences (distinct-count badge, `warning` banner tone, `Add` state for `qty === 0`, `Est.` guest subtotal). No live Light/Dark app screenshots exist yet (`STORE-002`).
- **Functional Review:** **PASS (code-level).** Dynamic `outletId`, single-outlet `Alert.alert` conflict prompt, offline tap refusal without queueing, per-item `pendingItemIds` concurrency lock, immediate removal on decrement to `0`, section auto-hide (`< 2` sections), guarded `Select`/`View Cart`/Bag notices, and distinct-count badge (`CUS-F07`) are all properly implemented.
- **Backend & Data Integrity:** **PASS (with pending contract note `STORE-008`).** Zero fake outlets, zero fake menus, zero `lh3` URLs, zero invented endpoints; uses documented `GET /api/v1/outlets/{outletId}`, `/products`, `/service-areas/check`, and auth-gated `/customer/cart*` with runtime parsers and `409` refetch.
- **Engineering Quality:** **PASS.** Clean architecture, strict TS (`BUILD_EXIT=0`), `0` ESLint issues in scope, `memo` on `StorefrontProductRow`, `FlatList` (no nested scroll views), `expo-image` with `recyclingKey` + `memory-disk` cache, proper query cache reuse.
- **Security & Authorization:** **PASS.** Auth cart calls gated on `hasStorefrontAccessToken()`; `encodeURIComponent` on path params; backend-authoritative `subtotal` and `version`; guest cart totals clearly labeled `Est.` as informational only.

---

## 5. Open Findings

### High Findings

#### `STORE-002` — Missing Live Runtime Screenshots (Light & Dark)
- **Severity:** High (Verification Gate)
- **Category:** Visual Review
- **File path:** N/A (runtime verification artifact)
- **Description:** No Light or Dark running-app screenshots of the implemented Outlet Storefront were supplied or captured.
- **Evidence:** `StitchMCP get_screen` returned `screenshot: {}`; Stitch HTML and uploaded Stitch screenshot (`media_1797774796872_4242d70b.jpg`) were verified, but no device/emulator capture of the React Native build is available.
- **Expected behavior:** Visual accuracy confirmed on actual Light and Dark runtime screenshots.
- **Actual behavior:** Runtime visual verification could not be completed.
- **Recommended correction:** Capture and share Light and Dark Android/iOS screenshots (populated menu, closed/paused banner, unserviceable banner, empty/error states, and bottom cart bar) to close visual sign-off.
- **Blocks approval:** **Yes**

---

### Medium Findings

#### `STORE-008` — `DELETE /api/v1/customer/cart/items/{itemId}` Sends `expectedVersion` in Request Body
- **Severity:** Medium
- **Category:** API Contract / Compatibility
- **File path & lines:** `frontend/apps/customer/src/features/storefront/services/storefront.service.ts:311-326`
- **Description:** `removeServerCartItem` passes `expectedVersion` in the HTTP `DELETE` body (`data: { expectedVersion }`). Some reverse proxies/CDNs strip or reject `DELETE` request bodies.
- **Evidence:** Inspected `storefront.service.ts:319-325`.
- **Expected behavior:** Align with finalized backend contract (`?expectedVersion=...` query param or `If-Match` header if backend does not parse `DELETE` bodies).
- **Actual behavior:** Assumes backend accepts JSON body on `DELETE`.
- **Recommended correction:** Confirm contract when implementing backend cart endpoints (also verify `clearExisting?: boolean` on `POST /api/v1/customer/cart/items`).
- **Blocks approval:** No (pending backend contract implementation)

---

### Low Findings (Newly Spotted)

#### `STORE-011` — `SearchClearButton` Effective Tap Target Is `42×42`
- **Severity:** Low
- **Category:** Accessibility
- **File path & lines:** `frontend/apps/customer/src/features/storefront/screens/OutletStorefrontScreen.tsx:60-66, 577-582`
- **Description:** `SearchClearButton` renders an `18px` icon + `padding: 2` (`22×22`) with `hitSlop={10}` = `42×42` effective tap target (2px shy of `44×44`).
- **Evidence:** Direct inspection of `OutletStorefrontScreen.tsx:60-66` and `577-582`.
- **Expected behavior:** `>= 44×44` effective touch target.
- **Actual behavior:** `42×42` effective touch target.
- **Recommended correction:** Change `hitSlop={10}` to `hitSlop={12}` (or `minWidth: 32, minHeight: 32, hitSlop={6}`).
- **Blocks approval:** No

#### `STORE-012` — `StorefrontHeader` Displays Raw `"Coordinates: ..."` String When No Street Line Exists
- **Severity:** Low
- **Category:** UI/UX Consistency
- **File path & lines:** `frontend/apps/customer/src/features/storefront/components/StorefrontHeader.tsx:28-30`
- **Description:** `locationLabel` prefers `selectedLocation.addressLine` unconditionally; if a guest detected GPS without reverse-geocoding placemark, the header displays `"Coordinates: 12.99000, 80.25000"` instead of `selectedLocation.label` (`"Current GPS location"`).
- **Evidence:** Direct inspection of `StorefrontHeader.tsx:28-30` (compared with fixed `CategoryHeader.tsx`).
- **Expected behavior:** Match `CategoryHeader` by falling back to `selectedLocation.label` when `addressLine` starts with `"Coordinates:"`.
- **Actual behavior:** Displays raw formatted coordinates in the header.
- **Recommended correction:** Check `!trimmedAddress.startsWith('Coordinates:')` before choosing `trimmedAddress` over `selectedLocation.label`.
- **Blocks approval:** No

#### `STORE-013` — Guest Cart Quantity Addition Does Not Round Floating-Point Fractional Steps
- **Severity:** Low
- **Category:** Data Integrity (Edge Case)
- **File path & line:** `frontend/apps/customer/src/features/cart/stores/useGuestCartStore.ts:80-84`
- **Description:** `existing.quantity + input.quantity` does not round to thousandths (`roundToThousandths`), so fractional steps (e.g., `0.1` / `0.2` kg) can accumulate IEEE-754 drift (display is safely rounded by `formatOrderQuantity`).
- **Evidence:** Direct inspection of `useGuestCartStore.ts:80-84`.
- **Expected behavior:** Consistent thousandths rounding matching `computeNextStepQuantity`.
- **Actual behavior:** Raw floating-point addition stored in guest cart state.
- **Recommended correction:** Round `quantity` updates via `Math.round(value * 1000) / 1000` in `useGuestCartStore.ts`.
- **Blocks approval:** No

---

## 6. Pending External Dependencies (Non-Defect)

1. Live backend endpoints (`backend/src/` is still the NestJS starter skeleton).
2. Centralized auth token provider wiring (`setStorefrontAccessTokenProvider` — note Home, Location, and Storefront currently hold separate callbacks).
3. `CUS-PRODUCT-001` (`/product/[outletProductId]`) and `CUS-CART-001` (`/cart`).
4. Guest cart persistence (`@react-native-async-storage/async-storage` not installed yet).
5. Jest/RNTL automated test runner.
6. Pre-existing out-of-scope ESLint error: `frontend/apps/customer/src/hooks/use-color-scheme.web.ts:11:5`.
