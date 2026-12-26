# Execution Prompt: Implement Lahm Customer Cart & Checkout (`CUS-CART-001` / `CUS-CHECK-001`)

## Role & Mission
You are the **UI Execution Agent** implementing the production-ready combined **Cart & Checkout Screen (`CUS-CART-001` / `CUS-CHECK-001`, `/cart`)** in `frontend/apps/customer` on top of `@lahm/tokens`, `@lahm/ui`, `@lahm/api`, existing `useGuestCartStore`, `useCustomerHomeStore`, and `storefront.service.ts`.

**Read first before editing any file:**
1. `docs/implementation/customer/CART_CHECKOUT_IMPLEMENTATION_PLAN.md`
2. `AGENTS.md`
3. `design_phase_outputs/lahm_cross_application_design_system (2).md`
4. `frontend/apps/customer/MOBILE-DESIGN.md`
5. `frontend/apps/customer/src/features/cart/stores/useGuestCartStore.ts`
6. `frontend/apps/customer/src/features/storefront/services/storefront.service.ts`

## Stitch Design Reference (Read-Only)
- **Project:** `Lahm` — Project ID: `6200892111371167617`
- **Screen:** `Lahm — Cart & Checkout` — Screen ID: `node_7441484615627308692` (`390×1172`, `MOBILE`, `DESIGN`)
- **Design System Asset:** `assets/canvas_node_node_262284660945929843`
- **Local HTML Ref:** `design_phase_outputs/ui_designs/customer/lahm_cart_checkout (1).html`
- *MCP note:* If `StitchMCP` is online, make at most **1** `get_screen` call; if unavailable, rely on the local HTML export and report honestly. **Do NOT modify or regenerate any Stitch screen.**

## Non-Negotiable Rules
1. **Strict TypeScript:** Zero `any`, zero `@ts-ignore`, zero unsafe casts.
2. **Zero Fake Data / Zero Client Fee Math:** Never hardcode fake products (`Cedar & Hearth`, `Za'atar`, `Kunafa`, `Kibbeh`), `lh3.googleusercontent.com` URLs, fake delivery fees, fake taxes, or fake order confirmations. Never compute authoritative delivery fees or taxes on the phone.
3. **Zero Invented Endpoints:** Only call documented endpoints (`GET /customer/cart`, `PATCH/DELETE /customer/cart/items/{itemId}`, `POST /customer/cart/validate`, `POST /customer/cart/items/{itemId}/price-acknowledgement`, `POST /customer/checkout/quote`, `POST /customer/orders`, `GET /service-areas/check`).
4. **No Hardcoded Design Values:** Use `@lahm/tokens` and `useLahmTheme()` exclusively; reuse `LahmText`, `LahmButton`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, `LahmSkeleton`, and `formatInrPrice`. Full **Light & Dark** mode (system default).
5. **Strict Lahm Cart & Checkout Rules (`CUS-F07`, `CUS-F08`, `CUS-005`/`006`):**
   - **Combined Cart & Checkout screen** (`/cart`).
   - **Header distinct badge:** Keep `useGuestCartStore` / `useCustomerHomeStore` distinct product count accurate (includes unavailable items).
   - **`+`/`-` only** (no direct numeric typing); decrement to `0` removes immediately (no confirm); **Clear Cart confirms via `Alert.alert`** and waits for pending per-item ops; per-item spinner prevents overlapping updates on the **same item** while others stay interactive.
   - **Offline (Revised SRS):** Keep controls **enabled**; tapping any mutation offline shows an error notice, applies nothing locally, and **queues nothing**.
   - **Unavailable / zero-stock items:** Keep visible (`"Currently unavailable • Excluded from total"`), excluded from quote total, allow removing or placing order with remaining available items.
   - **Stock shortage / merchant max (`> 0`):** Retain selected qty, show available limit inline, **block `Place Order`** until reduced.
   - **Price increases:** Show previous vs new price + **"Acknowledge price change"** CTA (`priceVersion` + `displayedPrice`); block `Place Order` until acknowledged. Decreases apply silently.
   - **Closed outlet & unserviceable address:** Show `LahmBanner` (`tone="warning"`, **NO internal "Change Address" button** inside top banner) and disable `Place Order`.
   - **Payment method:** COD active by default; keep payment model provider-neutral (`'COD' | 'UPI'`) with live UPI disabled/inactive until approved.
   - **Guest vs Auth:** Guest tapping `Place Order` routes to guarded auth notice (`CUS-AUTH-001` not built yet — do NOT embed OTP/login forms in Cart!). Auth `Place Order` locks button + spinner, sends **`Idempotency-Key`**, clears cart ONLY on confirmed success, preserves cart on failure/timeout, and reconciles uncertain outcomes.
   - **Zero item free-text notes, zero coupons/discounts, zero bottom tab bar.**
6. **Preserve Git State & Approval Gate:** Do NOT revert unrelated pre-existing uncommitted deletions. Do NOT install `@react-native-async-storage/async-storage` unless explicitly approved in the prompt context — if unapproved, keep `useGuestCartStore` compatibility intact and flag persistence clearly in your report.

## Approved Visual Structure (Match Stitch `node_7441484615627308692`)
1. **Sticky Header (`surface`, bottom `1px` `outlineVariant`):** `44×44` circular back button, `"Cart"` (`headlineSm`), right sync status pill (`surfaceContainerLow`, `radii.full`, `"Saved on device"` / `"Synced"` / `"Syncing..."` / `"Offline"`).
2. **Outlet Info Card (`surfaceContainerLow`, `radii.md`):** Outlet name + status (`Open now`/`Closed`), `"{Category} • Single-outlet cart"`, `Add items` (`→ /outlet/[outletId]`) + `Clear` (with confirm).
3. **Banners:** Unserviceable / closed-outlet `LahmBanner` (`tone="warning"`, **no** internal button) + inline error/toast `LahmBanner` with Retry.
4. **Cart Items (hairline borders & dividers):** `64×64` thumbnail (`radii.default`, `opacity: 0.6` when unavailable), title (`titleMd`), `44×44` trash button, variant/price summary (`bodySm`), line total (`titleMd`, `tabularNums`) + `- qty +` stepper (with per-item spinner) OR unavailable excluded row (`Remove` button + strikethrough price).
5. **Delivery Address:** Header + `Change` link (`→ /location`) + `surfaceContainerLow` card with teal pin & selected address.
6. **Order Summary (`surfaceContainerLow`, `radii.md`):** `Available items subtotal ({N})`, `Unavailable items excluded ({M})` (`₹0` when `> 0`), dynamic `Delivery fee` & `Taxes` (from quote when auth, honest estimate note for guests), `Payable amount` (`headlineSm` `tabularNums`), server-quote caption.
7. **Payment Method:** Outlined `colors.primary` card with `Cash on Delivery (COD)`, `"Pay ₹{total} when your order is delivered"`, selected radio.
8. **Guest Handoff Note (when `!isAuthenticated`):** `surfaceContainerLow` card explaining `Place Order` leads to phone OTP & customer details.
9. **Empty State:** Centered bag icon, `"Your cart is empty"`, category copy, primary `Continue Shopping` `LahmButton` (`→ /`), footer hidden.
10. **Sticky Footer (`surface`, top `1px` `outlineVariant`, safe-area bottom):** Left total (`headlineSm` `tabularNums`) + `"Cash on Delivery"`; Right primary `Place Order` `LahmButton` (`minHeight: 48`, `loading` + `disabled` states).

## Implementation Batches (Execute Sequentially)
1. **Batch 1 — Types & Service (`src/features/cart/`):** Create `types/cart.types.ts` and `services/cartCheckout.service.ts` (reusing `storefront.service.ts` patterns/types cleanly, adding `validateCart`, `acknowledgePriceChange`, `createCheckoutQuote`, `placeOrder` w/ `Idempotency-Key`, `clearServerCart`).
2. **Batch 2 — Hook:** Create `hooks/useCartCheckout.ts` (guest + auth orchestration, per-item locking, offline refusal, `409` reload, `Alert.alert` clear confirm, quote query & invalidation, idempotent submit).
3. **Batch 3 — Components (`src/features/cart/components/`):** `CartHeader.tsx`, `CartOutletCard.tsx`, `CartItemRow.tsx`, `CartSummarySection.tsx`, `CartFooterBar.tsx`, `CartLoadingSkeleton.tsx`.
4. **Batch 4 — Screen & Route:** Create `src/features/cart/screens/CartCheckoutScreen.tsx` and `src/app/cart.tsx`.
5. **Batch 5 — Wire Entry Points *(only if approved)*:** Update Bag / `View Cart` handlers in `HomeScreen.tsx`, `CategoryResultsScreen.tsx`, and `OutletStorefrontScreen.tsx` to `router.push('/cart')`.
6. **Batch 6 — Verify & Compare vs Stitch:** Run `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`) and `npm --prefix frontend/apps/customer run lint`; verify zero hardcoded hexes, zero `any`, zero fake items/fee math; compare Light & Dark vs Stitch `node_7441484615627308692`.

## Required Final Report
1. Summary of implemented behavior (guest vs auth, unavailable/shortage/price-rise handling, idempotency, guarded `CUS-AUTH-001` / `CUS-ORDER-001`).
2. Exact list of files created/modified.
3. Exact commands executed & pass/fail results (`build`, `lint`, static checks).
4. Visual comparison vs Stitch (Light & Dark) and any deviations.
5. Unresolved dependencies (`CUS-AUTH-001`, `CUS-ORDER-001`, `CUS-CART-002`, `AsyncStorage`, live backend, clear-cart endpoint) and confirmation unrelated git deletions were untouched.
