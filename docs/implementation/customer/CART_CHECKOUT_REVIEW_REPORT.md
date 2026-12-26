# Lahm Customer App — Cart & Checkout (`CUS-CART-001` / `CUS-CHECK-001`) Review Report

**Review Date:** 2026-12-23  
**Reviewer Role:** Independent UI Review & Quality Assurance Agent  
**Application:** Customer App (`frontend/apps/customer`)  
**Screen:** Combined Cart & Checkout (`CUS-CART-001` / `CUS-CHECK-001`, route `/cart`)  
**Final Verdict (Post-Fix):** **CODE FIXES COMPLETE — PENDING RUNTIME VISUAL SIGN-OFF (`CART-001`) & AUTH TOKEN WIRING (`CUS-AUTH-001`)** *(All code-level findings `CART-002` through `CART-007` and `CART-009` resolved and verified with `BUILD_EXIT=0` and `SCOPED_LINT_EXIT=0`.)*

---

## 1. Review Scope & Sources Inspected

| Source | Identifier / Path | Status |
| --- | --- | --- |
| **Stitch MCP** | Project `6200892111371167617`, Screen `node_7441484615627308692` (`Lahm — Cart & Checkout`, `390×1172`) | **Unavailable** (`server name StitchMCP not found` — reported honestly per §3) |
| **Design System Asset** | `assets/canvas_node_node_262284660945929843` / `design_phase_outputs/lahm_cross_application_design_system (2).md` | Inspected |
| **Stitch Local HTML** | `design_phase_outputs/ui_designs/customer/lahm_cart_checkout (1).html` | Inspected in full (lines 1–599) |
| **Stitch Visual Reference** | User-uploaded screenshot (`media_1797990323916_866a3ffc.png`) | Inspected |
| **Implementation Plan** | `docs/implementation/customer/CART_CHECKOUT_IMPLEMENTATION_PLAN.md` | Inspected in full (lines 1–288) |
| **Execution Prompt** | `docs/implementation/customer/CART_CHECKOUT_EXECUTION_PROMPT.md` | Inspected in full (lines 1–65) |
| **API & Integration Design** | `design_phase_outputs/Lahm – API & Integration Design 42c49482fe7481c5bb26d1e8a9e41c5a.md` | Inspected cart/checkout & payment sections |
| **Runtime App Screenshots** | Light & Dark device screenshots (incl. empty state, warning banners, price ack, shortage, footer) | **Not provided — runtime visual verification incomplete (`CART-001`)** |

### Files Audited & Modified in Fixes
- Cart & Checkout feature:
  - `frontend/apps/customer/src/app/cart.tsx`
  - `frontend/apps/customer/src/features/cart/types/cart.types.ts` *(modified: added `statusKnown` on `CartOutletInfo`)*
  - `frontend/apps/customer/src/features/cart/services/cartCheckout.service.ts` *(modified: replaced invented `DELETE /customer/cart` with sequential documented `removeServerCartItem`)*
  - `frontend/apps/customer/src/features/cart/stores/useGuestCartStore.ts` *(modified: added optional `variantLabel` & `imageUrl`)*
  - `frontend/apps/customer/src/features/cart/hooks/useCartCheckout.ts` *(modified: `missingAuthCredentials`, `imageUrl`/`variantLabel` mapping, `Idempotency-Key` signature independent of `quoteId`, `outletError` & `statusKnown`)*
  - `frontend/apps/customer/src/features/cart/screens/CartCheckoutScreen.tsx` *(modified: explicit `missingAuthCredentials` fallback, `outletError` warning banner)*
  - `frontend/apps/customer/src/features/cart/components/CartHeader.tsx` *(modified: `maxFontSizeMultiplier={1.35}`)*
  - `frontend/apps/customer/src/features/cart/components/CartOutletCard.tsx` *(modified: `'Status unavailable'` fallback + `maxFontSizeMultiplier={1.35}`)*
  - `frontend/apps/customer/src/features/cart/components/CartItemRow.tsx` *(modified: `maxFontSizeMultiplier={1.35}`)*
  - `frontend/apps/customer/src/features/cart/components/CartSummarySection.tsx`
  - `frontend/apps/customer/src/features/cart/components/CartFooterBar.tsx` *(modified: `maxFontSizeMultiplier={1.35}`)*
  - `frontend/apps/customer/src/features/cart/components/CartLoadingSkeleton.tsx`
- Connected Entry Points & Storefront Cart Sync:
  - `frontend/apps/customer/src/features/storefront/types/storefront.types.ts` *(modified: optional `variantLabel` & `imageUrl` on `ServerCartItem`)*
  - `frontend/apps/customer/src/features/storefront/services/storefront.service.ts` *(modified: parse `variantLabel` & `imageUrl`)*
  - `frontend/apps/customer/src/features/storefront/hooks/useOutletStorefront.ts` *(modified: pass `product.imageUrl ?? null` into `guestAddItem` / `guestClearAndAdd`)*
  - `frontend/apps/customer/src/features/home/screens/HomeScreen.tsx` *(modified: `router.push('/cart')`)*
  - `frontend/apps/customer/src/features/category/screens/CategoryResultsScreen.tsx` *(modified: `router.push('/cart')`, removed placeholder banner)*
  - `frontend/apps/customer/src/features/storefront/screens/OutletStorefrontScreen.tsx` *(modified: `router.push('/cart')`)*

---

## 2. Post-Fix Automated Verification Results

| Check | Command | Actual Result |
| --- | --- | --- |
| TypeScript (`tsc`) | `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`) | **PASS (`BUILD_EXIT=0`, 0 errors across the entire Customer App)** |
| ESLint (Modified & Cart Scope) | `Push-Location frontend/apps/customer; npx eslint src/app/cart.tsx src/features/cart src/features/storefront src/features/home/screens/HomeScreen.tsx src/features/category/screens/CategoryResultsScreen.tsx` | **PASS (`SCOPED_LINT_EXIT=0`, 0 errors, 0 warnings)** |
| Static Audit | `Select-String` across `src/app/cart.tsx` & `src/features/cart/**/*` | **PASS (exit 0, 0 matches)** — 0 hex literals, 0 `any`, 0 `@ts-ignore`/`@ts-expect-error`, 0 `as never`/`as unknown as`, 0 `style={({ pressed }) =>`, 0 `shadowColor`/`shadowOpacity`/`elevation`, 0 `lh3.googleusercontent`, 0 hardcoded Stitch fixtures, 0 `customer-design-tokens`, 0 `console.log`, 0 `TODO`/`FIXME`. |
| Unit / Runtime Tests | Not available | **NOT RUN** — no Jest/RNTL runner in `frontend/apps/customer/package.json`; live backend (`http://192.168.1.6:3000`) unavailable (`backend/src/` skeleton only). |

---

## 3. Findings Resolution Status

| Finding | Severity | Status After Fix | Summary of Change |
| --- | --- | --- | --- |
| `CART-001` | High *(Major)* | **Open (Runtime Artifact Needed)** | Missing Light/Dark runtime device screenshots & `StitchMCP` unavailable in session |
| `CART-002` | High *(Major)* | **FIXED** | `clearServerCart` now calls documented `DELETE /api/v1/customer/cart/items/{itemId}` sequentially threading `expectedVersion` |
| `CART-003` | High *(Major)* | **FIXED** | Bag / `View Cart` in `HomeScreen`, `CategoryResultsScreen`, and `OutletStorefrontScreen` now navigate via `router.push('/cart')` |
| `CART-004` | High *(Major)* | **PARTIAL / GUARD FIXED** | Added explicit `"Sign in required"` fallback (`missingAuthCredentials`) in `CartCheckoutScreen`; live auth session token bootstrap (`setCartAccessTokenProvider`) awaits `CUS-AUTH-001` review/wiring |
| `CART-005` | Medium *(Minor)* | **FIXED** | Added `imageUrl` & `variantLabel` propagation across `GuestCartItem`, `ServerCartItem`, `useOutletStorefront`, and `useCartCheckout` (`variantLabel` populated from server once backend returns it) |
| `CART-006` | Medium *(Minor)* | **FIXED** | Bound `idempotencyRef` key to `cartId:cartVersion:deliveryAddressId:paymentMethod` instead of transient `quote.quoteId` |
| `CART-007` | Medium *(Minor)* | **FIXED** | Added `statusKnown` on `CartOutletInfo`, `'Status unavailable'` label in `CartOutletCard`, and `outletError` warning `LahmBanner` with Retry |
| `CART-008` | Medium *(Minor)* | **Open (Cross-Screen Pending Review)** | Guest `Place Order` intentionally keeps guarded notice until `CUS-AUTH-001` (`src/app/auth/phone.tsx`) is reviewed and wired |
| `CART-009` | Low *(Minor)* | **FIXED** | Added `maxFontSizeMultiplier={1.35}` on compact labels in `CartHeader`, `CartOutletCard`, `CartItemRow`, and `CartFooterBar` |
| `CART-010` | Low *(Minor)* | **Deferred (Optional)** | `ScrollView` + `.map(...)` retained as planned for single-outlet carts |

---

## 4. Remaining Dependencies Before Live End-to-End Checkout
1. Capture Light & Dark runtime screenshots of `/cart` (`CART-001`).
2. Complete & review `CUS-AUTH-001` (`src/app/auth/`) and wire `setCartAccessTokenProvider` + `CUS-CART-002` reconciliation + guest `Place Order` route transition.
3. Build `CUS-ORDER-001` (Order Status / Tracking) and live NestJS backend endpoints (`/customer/cart*`, `/customer/checkout/quote`, `/customer/orders`, `/service-areas/check`).
