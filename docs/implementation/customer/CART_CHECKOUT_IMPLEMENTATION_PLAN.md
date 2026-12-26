# Lahm Customer Cart & Checkout (`CUS-CART-001` / `CUS-CHECK-001`) — Implementation Plan

> **Planning-Only Deliverable.** No application source files have been modified and no Stitch designs have been altered or regenerated. Approval is required before running the Execution Agent.

## Plain-English Overview (For Quick Review)

**What this screen does:** Tapping the shopping bag or **View Cart** opens the combined **Cart & Checkout** screen. Customers review items from **one shop at a time**, adjust quantities (`+`/`-`) or remove items, clearly see any unavailable items excluded from the total, pick/change their delivery address, review the server-verified price breakdown, choose **Cash on Delivery** (with UPI ready when approved), and tap **Place Order** (or sign in via Phone OTP first if browsing as a guest).

**Current state in the repo:** The `/cart` route (`src/app/cart.tsx`) and Cart screen do **not exist yet**! However, the Storefront step already built the **local guest cart** (`useGuestCartStore`) and **authenticated server cart API helpers** (`storefront.service.ts`), so Cart & Checkout plugs straight onto them.

**What we are building:** A clean, light-and-dark **Cart & Checkout** screen matching Stitch (`Lahm — Cart & Checkout`), enforcing all Lahm rules: **one outlet per cart**, **unavailable items visible & excluded**, **stock/price-increase safety**, **server-authoritative quotes**, **duplicate-tap & idempotency protection**, and **zero fake quotes or hardcoded totals**.

---

## Architecture Summary (For Product Owner Review)

- **Backend is the sole financial & stock authority:** The phone **never** calculates authoritative delivery fees, taxes, discounts, or final order totals. Signed-in users fetch a short-lived server **checkout quote** (`POST /customer/checkout/quote`) and validate cart items (`POST /customer/cart/validate`). Guests see an honest item subtotal labeled as an estimate until sign-in.
- **Guest vs Signed-in Cart:**
  - **Guest cart:** Lives locally in **Zustand** (`useGuestCartStore`). Tapping **Place Order** routes to Phone OTP auth (`CUS-AUTH-001`) — **never** embeds login forms inside Cart, and **never** auto-merges guest + account carts on login (`CUS-CART-002` handles explicit choice).
  - **Signed-in cart:** Lives on **Lahm's server** via **TanStack Query**, synced across devices using `carts.version` concurrency (`409` reloads server cart).
- **Safe Order Placement:** Tapping **Place Order** disables repeat taps, sends a client `Idempotency-Key` to `POST /customer/orders`, clears the entire cart **only** on confirmed success, and preserves the cart unchanged on failure or uncertain timeout.
- **Offline Rule:** Controls stay **enabled**; tapping offline shows an error notice and **queues nothing**.

### Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    subgraph App["Customer App (Phone)"]
        CART["Cart & Checkout Screen (Light & Dark)"]
        GUEST["Local Guest Cart (Zustand)"]
        QUERY["Smart Data Cache (TanStack Query)"]
        LOC["Delivery Location (/location)"]
        OUT["Outlet Storefront (/outlet/:id)"]
        AUTH["Phone OTP Auth (Wait for CUS-AUTH-001)"]
        RES["Order Result (Wait for CUS-ORDER-001)"]
    end

    subgraph Shared["Shared Packages"]
        TOK["@lahm/tokens"]
        COMP["@lahm/ui (Text, Button, Banner, Card, States)"]
        API["@lahm/api (HTTP Client + Idempotency-Key)"]
    end

    subgraph Backend["Lahm Backend (Not Live Yet)"]
        CARTAPI["GET/PATCH/DELETE /customer/cart* + /validate + /price-acknowledgement"]
        QUOTEAPI["POST /customer/checkout/quote"]
        ORDERAPI["POST /customer/orders (Idempotent)"]
        SVCAPI["GET /service-areas/check"]
    end

    TOK --> COMP --> CART
    GUEST -->|"Guest mode"| CART
    CART --> LOC
    CART --> OUT
    CART -->|"Guest Place Order"| AUTH
    CART -->|"Auth Order Success"| RES
    CART --> QUERY --> API
    API --> CARTAPI
    API --> QUOTEAPI
    API --> ORDERAPI
    API --> SVCAPI
```

### User-Flow Diagram

```mermaid
flowchart TD
    IN["Opened via Bag Icon or View Cart (/cart)"] --> SCR["Cart & Checkout Screen"]
    SCR -->|"0 items"| EMP["Empty Cart -> Continue Shopping (Home)"]
    SCR --> OUT["Outlet Card (Open/Closed) + Add items -> /outlet/:id + Clear Cart"]
    SCR --> ITEMS["Items: + / - Stepper | Trash | Remove Unavailable | Ack Price Rise"]
    SCR --> ADDR["Delivery Address + Change -> /location"]
    SCR --> SUM["Order Summary (Quote Subtotal, Delivery Fee, Taxes, Payable)"]
    SCR --> PAY["Payment Method: COD active (+ UPI gated until approved)"]
    SCR -->|"Guest"| GCTA["Place Order -> Guarded Auth Route (CUS-AUTH-001)"]
    SCR -->|"Signed-in + Valid"| ACTA["Place Order (Idempotent) -> Guarded Result (CUS-ORDER-001)"]
    SCR -->|"Unserviceable / Closed / Shortage / Unacked Price"| BLK["Place Order Disabled + Clear Inline Reason"]
```

---

## 1. Scope & Objectives
- **Application:** Customer App (`frontend/apps/customer`).
- **Screen:** Combined **Cart & Checkout** (`CUS-CART-001` + `CUS-CHECK-001`, P0).
- **Route:** `/cart` (`src/app/cart.tsx` → `src/features/cart/screens/CartCheckoutScreen.tsx`).
- **Entry Points:** Header Bag icons (`Home`, `Category Results`, `Outlet Storefront`) & `View Cart` sticky bar (`Outlet Storefront`).
- **Exit Points:** Back arrow / Android back, `Add items` → `/outlet/[outletId]`, `Change` address → `/location`, `Continue Shopping` (empty state) → `/`, Guest `Place Order` → `CUS-AUTH-001` (not built yet, guarded), Auth `Place Order` success → `CUS-ORDER-001` (not built yet, guarded).
- **No Tab Bar:** Pushed full-screen flow (covers Home tab bar).
- **Out of Scope:** `CUS-CART-002` (Guest/Account Cart Choice screen), `CUS-AUTH-001/002`, `CUS-ORDER-001`, coupons/discounts/promo codes, item free-text notes, split tender, live UPI QR generation.

---

## 2. Repository Findings (Verified Current State)

| Area | Verified Finding | Classification |
| --- | --- | --- |
| **Stack & SDK** | Expo `58.0.22`, React `19.3.0`, RN `0.88.1`, TS `~6.0.3`, NativeWind `^4.2.6`, Expo Router `~58.0.29` | Confirmed |
| **Existing `/cart` Route** | **Does not exist yet** under `frontend/apps/customer/src/app/` | Confirmed |
| **Existing Cart Store** | [useGuestCartStore.ts](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/cart/stores/useGuestCartStore.ts) exists (`items`, `outletId`, `outletName`, `updateQuantity`, `clearCart`, `getGuestDistinctCount`, `getGuestSubtotal`). Currently **in-memory only** (`AsyncStorage` not installed in `package.json`) | Confirmed (Reuse & extend carefully) |
| **Existing Cart APIs** | [storefront.service.ts](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/storefront/services/storefront.service.ts) already defines `fetchServerCart`, `updateServerCartItem`, `removeServerCartItem`, `ServerCart`, `ServerCartItem` | Confirmed (Reuse / share cleanly!) |
| **Existing Home Store & UI** | `useCustomerHomeStore`, `formatInrPrice`, `checkDeliveryServiceability`, `@lahm/api`, `@lahm/ui`, `@lahm/tokens` all exist | Confirmed (Reuse!) |
| **Unbuilt Target Routes** | `CUS-AUTH-001` (Phone Entry) and `CUS-ORDER-001` (Order Result) do **not** exist yet | Confirmed |
| **Backend Status** | `backend/src/` is still the NestJS starter skeleton (zero live endpoints) | Confirmed |
| **Testing & Git** | `tsc --noEmit` & `expo lint` available; **no Jest/RNTL runner installed**. Preserve unrelated git deletions | Confirmed |

---

## 3. Stitch Project & Screen References (Read-Only)

| Reference | Identifier / Path | Retrieval Status |
| --- | --- | --- |
| **Stitch Project** | `Lahm` — Project ID: `6200892111371167617` | Verified earlier (`list_screens`) |
| **Stitch Screen** | `Lahm — Cart & Checkout` — Screen ID: `node_7441484615627308692` (`390×1172`, `MOBILE`, `DESIGN`) | Metadata verified earlier |
| **Stitch MCP Check** | `StitchMCP` `get_screen` call attempted this turn | **Unavailable after server restart** (`server name StitchMCP not found`) — reported honestly per Stitch MCP §6 |
| **Design System** | `assets/canvas_node_node_262284660945929843` | Verified earlier |
| **Local HTML Export** | [lahm_cart_checkout (1).html](file:///c:/Users/afriq/Documents/company/project-lahm/design_phase_outputs/ui_designs/customer/lahm_cart_checkout%20(1).html) | Inspected in full (lines 1–599) |
| **Visual Screenshot** | User-uploaded screenshot (`media_1797989737980_625f8ced.png`) | Inspected in full |
| **Dark Mode Variant** | Not present in Stitch | Derive strictly from `@lahm/tokens` `darkTheme` |

---

## 4. Relevant Requirements & Conflicts

### Confirmed Rules (`SRS CUS-F07`/`CUS-F08`, `PLT-008`, `API §5.2/§6.1/§9`, `DB`)
- **Combined Cart & Checkout (`CUS-F08`):** Single screen (no separate checkout route).
- **One outlet per cart (`CUS-F07`):** Header outlet card displays outlet name, category, open/closed status, `"Single-outlet cart"`, and `Add items` link.
- **Controls & Validation (`CUS-F07`):** `+`/`-` only (no direct numeric typing); decrement to `0` removes immediately (no confirm); **Clear Cart requires confirmation** (`Alert.alert`) and waits for pending per-item updates; per-item spinner prevents overlapping updates on same item while others stay interactive; remove waits for pending update on that item.
- **Offline (Revised SRS):** Controls stay **enabled**; tapping offline shows error banner/toast, applies nothing locally, and **queues nothing**.
- **Unavailable / Zero-Stock Items (`CUS-F07`, `CUS-F08`):** Keep visible with `"Currently unavailable • Excluded from total"`, excluded from quote subtotal/taxes/delivery fee, allow checkout of remaining available items; backend clears **entire** cart (including unavailable lines) only on confirmed order success. *(Note earlier 2026-11-30 doc conflict flagged — latest `CUS-F08` rule governs.)*
- **Insufficient Stock / Exceeded Merchant Max (`> 0`):** Retain user's selected qty, display available/max limit inline, **block Place Order** until user reduces qty.
- **Price Changes (`CUS-F07`, `API §6.1`):**
  - Price **increase**: show previous price, new price, & explicit **"Acknowledge price change"** action (`POST /customer/cart/items/{itemId}/price-acknowledgement` w/ exact `priceVersion` & displayed price); block Place Order until acknowledged.
  - Price **decrease**: auto-update silently.
- **Closed / Paused Outlet & Unserviceable Address (`CUS-005`/`CUS-006`/`CUS-F08`):** Keep cart items visible, show warning banner (**no** internal "Change Address" button inside the top banner — `Change` sits in the Delivery Address section below!), disable `Place Order`.
- **Checkout Quote & Idempotency (`API §5.2`, `§9.1`):** `POST /customer/checkout/quote` returns short-lived `quoteId` + breakdown (`itemSubtotal`, `deliveryFee`, `taxTotal`, `grandTotal`) bound to `cartVersion` + `addressId` + `paymentMethod`. `POST /customer/orders` sends **`Idempotency-Key`** + `quoteId`; preserves cart on failure/timeout; reconciles uncertain timeout before retrying.

### Conflicts / Gaps Flagged
1. **COD-only in Stitch vs COD + UPI in SRS (`PLT-008` Superseded):** Stitch HTML (`<!-- F. Payment Method (COD only for launch) -->`) renders only COD, whereas `PLT-008` was superseded by **COD + UPI** (with live UPI collection **pending legal/bank approval**). **Recommendation:** Render COD active by default matching Stitch, and keep payment selector typed as `'COD' | 'UPI'` with UPI disabled/hidden behind a config flag until approved.
2. **Delivery Fee & Taxes in Order Summary:** Stitch HTML displays only `Available items subtotal`, `Unavailable items excluded`, and `Payable amount`. SRS `CUS-F08` requires displaying **delivery fee** and **taxes** from the server quote. **Recommendation:** Render `Delivery fee` & `Taxes` rows dynamically whenever returned by `POST /customer/checkout/quote` (and show `"Calculated after sign-in"` honestly for guests).
3. **Clear Cart Confirmation (`CUS-F07`):** Stitch HTML omits a `Clear cart` button; SRS requires Clear Cart with confirmation. **Recommendation:** Add a clean `"Clear"` link beside `"Add items"` (or in header) gated behind `Alert.alert`.
4. **Banner Tone (`CUS-005`/`006`):** Stitch uses `error` red (`#BA1A1A`) on `#address-attention-banner`; Design System §1.2/§3.1 uses `warning` (`#9A5B00` / `#F5B841`). Recommend `tone="warning"`.
5. **Summary Count Label:** Stitch's `"Available items subtotal (2)"` sums eligible item quantities, while app-wide header badges show **distinct product count** (`CUS-F07`). Keep header badges strictly as distinct products and clearly label summary count.
6. **Guest Cart Persistence (`AsyncStorage`):** SRS requires guest carts to survive app restarts; `useGuestCartStore` is currently in-memory because `@react-native-async-storage/async-storage` isn't installed yet.
7. **Unbuilt Linked Screens & Existing Cart Buttons:** `CUS-AUTH-001` & `CUS-ORDER-001` don't exist yet; `HomeHeader` / `CategoryHeader` / `StorefrontHeader` / `StorefrontCartBar` currently show placeholder notices instead of `router.push('/cart')`.

---

## 5. Screen Structure (Matching Stitch `node_7441484615627308692`)

1. **Sticky Top Header (`surface`, bottom `1px` `outlineVariant`):** `44×44` circular back button (`surfaceContainerLow`, `arrow-back`), `"Cart"` (`headlineSm`, `onSurface`), right sync status pill (`surfaceContainerLow`, `radii.full` — guest: `"Saved on device"` / auth: `"Synced"` / `"Syncing..."` / `"Offline"`).
2. **Scrollable Body (`ScrollView` with `RefreshControl`, `paddingHorizontal: 16`, `gap: 12`):**
   - **Outlet Info Card (`surfaceContainerLow`, `radii.md`):** Outlet name + status (`Open now` / `Closed`), `"{Category} • Single-outlet cart"`, right actions (`Add items` → `/outlet/[outletId]` + optional `Clear`).
   - **Conditional Banners:** Unserviceable / Closed outlet `LahmBanner` (`tone="warning"`, **no** internal button); inline feedback/error `LahmBanner` with **Retry** when needed.
   - **Cart Items List (top & bottom `1px` `outlineVariant`, divided rows):**
     - `64×64` thumbnail (`radii.default`, `expo-image`, `opacity: 0.6` when unavailable).
     - Title (`titleMd`), trash icon button (`44×44` hit target), variant/customization/unit price summary (`bodySm`, `onSurfaceVariant`).
     - **Available row:** Line total (`titleMd`, `tabularNums`, `formatInrPrice`) + `- qty +` stepper (`surfaceContainerLow`, `outlineVariant` border, per-item `ActivityIndicator` while updating). Plus inline stock/max-qty warning or **Price Increase Acknowledgement** banner (`Previous ₹X → Now ₹Y` + `Acknowledge` button) if flagged by validation!
     - **Unavailable row:** `"Currently unavailable • Excluded from total"` (`labelSm`, `error`), strikethrough original price (`tabularNums`), tonal `"Remove"` button.
   - **Delivery Address Section:** Header `"Delivery address"` (`titleMd`) + `"Change"` teal link (`minHeight: 44`, → `/location`); summary card (`surfaceContainerLow`, `radii.md`, teal pin, label + address line or `"Select a delivery address"`).
   - **Order Summary Section (`surfaceContainerLow`, `radii.md`):**
     - `Available items subtotal ({N})` (`bodyMd`, `tabularNums`)
     - `Unavailable items excluded ({M})` (`₹0`, hidden if `0`)
     - `Delivery fee` & `Taxes` (shown from server quote when authenticated; `"Calculated at checkout quote"` if pending/guest)
     - `Payable amount` (`titleMd` + `headlineSm` `tabularNums`) + `"Server-verified checkout quote for eligible items from {outletName}."`
   - **Payment Method Section:** `"Cash on Delivery (COD)"` (`payments` icon, `"Pay ₹{total} when your order is delivered"`, selected radio `colors.primary`) — plus optional disabled/info UPI option only if enabled by feature config.
   - **Guest Handoff Note (shown ONLY when `!isAuthenticated`):** `surfaceContainerLow` card with `verified_user` icon explaining tapping **Place Order** leads to phone OTP verification & customer details before confirming.
3. **Empty Cart State:** Centered `64×64` icon circle + `"Your cart is empty"` + `"Explore Food, Meat, or Clothing outlets in your area to add items to your cart."` + primary **`Continue Shopping`** `LahmButton` (→ `/`), hiding footer.
4. **Sticky Bottom Footer (`surface`, top `1px` `outlineVariant`, safe-area bottom inset):** Left `Payable amount` (`headlineSm` `tabularNums`) + selected method (`"Cash on Delivery"` `bodySm`); Right primary **`Place Order`** `LahmButton` (`minHeight: 48`, `loading` spinner `"Placing order..."` + tap lock; disabled when unserviceable, closed, 0 eligible items, stock shortage, unacknowledged price rise, quote invalid/loading, or offline).

---

## 6. Component Architecture

- **Reuse from `@lahm/ui`:** `LahmText`, `LahmButton`, `LahmBanner`, `LahmEmptyState`, `LahmErrorState`, `LahmSkeleton`, `useLahmTheme()`.
- **Reuse from Customer App:** `useGuestCartStore`, `useCustomerHomeStore`, `formatInrPrice`, `checkDeliveryServiceability`, `storefront.service.ts` cart functions (or extract shared cart API client cleanly into `src/features/cart/services/cart.service.ts` reused by Storefront).
- **New Focused Files (`src/features/cart/` + `src/app/cart.tsx`):**
  1. `types/cart.types.ts` — strict types for `CartValidationResult`, `PriceChangeNotice`, `CheckoutQuote`, `OrderPlacementPayload`, `PaymentMethod` (`'COD' | 'UPI'`), zero `any`.
  2. `services/cartCheckout.service.ts` — documented endpoints (`GET /customer/cart`, `PATCH/DELETE /customer/cart/items/{itemId}`, `POST /customer/cart/validate`, `POST /customer/cart/items/{itemId}/price-acknowledgement`, `POST /customer/checkout/quote`, `POST /customer/orders` w/ `Idempotency-Key`, `DELETE /customer/cart` or clear helper).
  3. `hooks/useCartCheckout.ts` — orchestrates guest vs auth cart, validation, quote query (auto-invalidated on cart version, address, or payment change), per-item `pendingItemIds`, `Alert.alert` clear-cart confirmation, offline refusal, price acknowledgement, and idempotent order submission.
  4. `components/CartHeader.tsx` — back button, `"Cart"`, sync status pill.
  5. `components/CartOutletCard.tsx` — single-outlet info, `Add items`, `Clear`.
  6. `components/CartItemRow.tsx` — available stepper + inline stock/price-ack states vs unavailable excluded row (`64×64` image).
  7. `components/CartSummarySection.tsx` — address block, quote breakdown, COD/UPI selector, guest handoff note.
  8. `components/CartFooterBar.tsx` — sticky total + `Place Order` button (`loading`/`disabled`).
  9. `components/CartLoadingSkeleton.tsx` — tonal skeleton placeholders matching outlet card + 2 rows + summary.
  10. `screens/CartCheckoutScreen.tsx` & `src/app/cart.tsx`.

---

## 7. Design-System Specifications

| Element | Approved Token / Value |
| --- | --- |
| Surface / Dividers | `colors.surface` (`#FFFFFF` / `#111413`), `1px` `colors.outlineVariant` |
| Header back / trash icons | `44×44` circular (`surfaceContainerLow`) / `44×44` hit target on trash (`error` on press) |
| Sync pill | `surfaceContainerLow`, `radii.full`, `labelSm` (`cloud_done` `primaryHover`/`primary`) |
| Cards (Outlet, Address, Summary, Guest note) | `colors.surfaceContainerLow`, `radii.md` (`12`), flat (zero shadow) |
| Item thumbnails | `64×64`, `radii.default` (`8`), `opacity: 0.6` when unavailable |
| Qty stepper | `minWidth: 88`, `minHeight: 36` (`hitSlop={4}`), `surfaceContainerLow`, `1px` `outlineVariant`, `radii.default`, `tabularNums` |
| Item title / totals | `titleMd` (`15/20`, `600`, `onSurface`, `tabularNums`), `headlineSm` (`19/26`, `600`, `tabularNums`) on payable total |
| Unavailable badge text | `labelSm`, `colors.error` (or `colors.warning`); strikethrough price `onSurfaceVariant` |
| Selected Payment card | `colors.surface`, `1.5px` `colors.primary` border, `radii.md` |
| `Place Order` CTA | `LahmButton` `primary`, `minHeight: 48`, `loading` + tap lock |

---

## 8. Backend & API Dependencies

| Need | Documented Endpoint | Live? | Auth / Headers |
| --- | --- | --- | --- |
| Load / mutate auth cart | `GET /customer/cart`, `PATCH/DELETE /customer/cart/items/{itemId}` | No | Auth required; `expectedVersion` (`409` reloads server cart) |
| Validate stock, limits & prices | `POST /api/v1/customer/cart/validate` | No | Auth required |
| Acknowledge price increase | `POST /api/v1/customer/cart/items/{itemId}/price-acknowledgement` | No | Auth required (`priceVersion`, `displayedPrice`) |
| Calculate backend quote | `POST /api/v1/customer/checkout/quote` | No | Auth required (`cartId`, `cartVersion`, `deliveryAddressId`, `paymentMethod`) |
| Place order (atomic, idempotent) | `POST /api/v1/customer/orders` | No | Auth required + **`Idempotency-Key`** header + `quoteId` |
| Serviceability check | `GET /api/v1/service-areas/check` | No | Public/Guest (shared cache) |
| **Clear Cart endpoint note** | `API Design` lists `DELETE /customer/cart/items/{itemId}` | No | Confirm whether `DELETE /customer/cart` exists or clear loops item deletes |

---

## 9. Interaction & Navigation Matrix

| Control | Behavior | Edge Case |
| --- | --- | --- |
| Back / Android back | `router.canGoBack() ? router.back() : router.replace('/')` | Preserves cart unchanged |
| `Add items` | `router.push({ pathname: '/outlet/[outletId]', params: { outletId } })` | Works for both guest & auth |
| `Clear` cart | `Alert.alert` confirm → waits for pending item ops → clears cart | Cancelled dialog keeps cart |
| `+` / `-` / Trash / `Remove` | Offline → error banner, queues nothing! Per-item spinner locks only that item. Decrement to `0` removes immediately (no confirm). Stock cap blocks increment with concise notice | `409` reloads server cart |
| `Acknowledge` (price increase) | Calls `price-acknowledgement` with `priceVersion` → refetches validate + quote | Required before Place Order |
| `Change` address | `router.push('/location')` | Invalidates & refreshes quote on return |
| `Place Order` (Guest) | Routes to `CUS-AUTH-001` (guarded cleanly until built) | Never places unauthenticated order |
| `Place Order` (Auth) | Locks button + spinner, sends `Idempotency-Key`, clears cart ONLY on confirmed 201, navigates to `CUS-ORDER-001` (guarded until built). Failure/timeout keeps cart & offers Retry/reconcile | Disabled if unserviceable, closed, shortage, unacked price, 0 eligible items, or offline |

---

## 10. Application States Covered
- Initial loading (`CartLoadingSkeleton`)
- Pull-to-refresh (`RefreshControl`)
- Empty cart (`"Your cart is empty"` + `Continue Shopping` → `/`)
- All items unavailable (items shown, `Place Order` disabled, footer total `₹0`)
- Unserviceable address (`LahmBanner` `tone="warning"`, **no** button inside banner, `Place Order` disabled)
- Closed / paused outlet (`LahmBanner` `tone="warning"`, `Place Order` disabled)
- Stock shortage / merchant max exceeded (item shows limit, `Place Order` disabled)
- Price increase (inline previous vs new price + `Acknowledge` CTA)
- Per-item qty loading spinner & quote recalculating spinner
- Cart `409` stale version conflict (reloads latest cart + concise notice)
- Order placement in flight, placement failure (cart preserved + Retry), uncertain timeout (reconcile state via `Idempotency-Key`)
- Offline (sync pill `"Offline"`, warning banner, controls enabled, taps show error & queue nothing)
- Backend unconfigured (`EXPO_PUBLIC_API_URL` unset for auth mode — honest notice)
- Light & Dark themes (system default + manual override)

---

## 11. Accessibility & Performance
- Every control `>= 44×44` (including trash icon, stepper buttons via `hitSlop`, `Add items`, `Change`, `Remove`).
- Live announcements (`accessibilityLiveRegion="polite"`) on stock limit warnings, price alerts, and order errors.
- `tabularNums` on all `₹` prices, quantities, and totals; `expo-image` `64×64` thumbnails (`recyclingKey`, `contentFit="cover"`).
- `Idempotency-Key` generated once per logical checkout attempt and reused on retry of the same payload; cleared only when cart/quote changes or order succeeds.

---

## 12. Implementation Sequence (6 Small Batches)

| Batch | Focus | Expected Files | Gate |
| --- | --- | --- | --- |
| **1** | Cart Types & Checkout Service | `src/features/cart/types/cart.types.ts`, `services/cartCheckout.service.ts` | Zero `any`, documented endpoints only, `Idempotency-Key` support |
| **2** | Cart & Checkout Hook | `src/features/cart/hooks/useCartCheckout.ts` | Guest + auth flows, per-item locking, offline refusal, quote invalidation |
| **3** | 6 Focused Components | `CartHeader`, `CartOutletCard`, `CartItemRow`, `CartSummarySection`, `CartFooterBar`, `CartLoadingSkeleton` | `@lahm/tokens`/`@lahm/ui` only; `44×44`; Light & Dark |
| **4** | `CartCheckoutScreen.tsx` & `/cart` Route | `src/features/cart/screens/CartCheckoutScreen.tsx`, `src/app/cart.tsx` | All §10 states wired cleanly |
| **5** | Wire Entry Points *(optional / approval-gated)* | `HomeScreen.tsx`, `CategoryResultsScreen.tsx`, `OutletStorefrontScreen.tsx` | Bag icons & `View Cart` push `/cart` cleanly |
| **6** | Verify & Compare vs Stitch | `tsc --noEmit`, `expo lint`, Light/Dark check | 0 errors; honest gap report |

---

## 13. Testing Strategy & Acceptance Criteria
- **Static checks:** `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`), `npm --prefix frontend/apps/customer run lint`, zero hardcoded hexes / `any` / `lh3.googleusercontent.com` / fake quotes / client delivery-fee math. *(No Jest/RNTL runner installed yet.)*
- **Functional:** Empty cart renders CTA to `/`; unavailable items stay visible & excluded from total; decrement to `0` removes; `Clear` confirms via `Alert.alert`; offline mutation queues nothing; stock shortage / price increase / closed outlet / unserviceable address each block `Place Order` with clear reason; guest `Place Order` routes to guarded auth flow; auth `Place Order` uses `Idempotency-Key` & preserves cart on error.
- **Visual vs Stitch:** Header + sync pill, outlet card, `64×64` item rows + steppers + unavailable styling, delivery address card, order summary, COD card, guest note, and sticky bottom footer match Stitch `node_7441484615627308692` in Light & Dark mode.

---

## 14. Risks, Unresolved Questions & Decisions Requiring Approval
1. **Stitch MCP Unavailable (`server name StitchMCP not found`):** Relied on previously verified IDs (`6200892111371167617` / `node_7441484615627308692`) + full local HTML + uploaded screenshot.
2. **COD vs COD + UPI Display (`PLT-008`):** Confirm showing **COD** active now and keeping **UPI** hidden/disabled until compliance/bank approval is granted *(recommended)*.
3. **Guest Cart Persistence (`AsyncStorage`):** Approve installing `@react-native-async-storage/async-storage` (either now or before Auth/Launch) so guest carts persist across app restarts per `CUS-F07`?
4. **Wiring Existing Entry Points (Batch 5):** Confirm updating Bag / `View Cart` handlers in `HomeScreen.tsx`, `CategoryResultsScreen.tsx`, and `OutletStorefrontScreen.tsx` to `router.push('/cart')` right after creating `/cart`? *(Recommended.)*
5. **Clear Cart Backend Endpoint:** Confirm whether `DELETE /api/v1/customer/cart` will exist alongside `DELETE /customer/cart/items/{itemId}`.
6. **Quote Taxes & Delivery Fee:** Confirm showing `Delivery fee` & `Taxes` rows dynamically when returned by `POST /customer/checkout/quote` (honest estimate note for guests).
