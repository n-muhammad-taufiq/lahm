# Lahm Customer App — Order Placement Result Screen (`CUS-ORDER-001`) Implementation Plan

> **Planning-Only Deliverable:** No application source files or Stitch designs were modified during this analysis.
> **Scope:** Customer App (`frontend/apps/customer`) — Order Placement Result Screen (`CUS-ORDER-001`) and its authoritative handoff from Cart & Checkout (`CUS-CART-001`).

---

## Plain-English Overview (For Product Owner)

When a customer taps **Place Order** on Checkout (`CUS-CART-001`), three real-world things can happen after talking to the Lahm server:

1. **Placed (Success):** The server created the order and cleared the customer's cart. The screen displays the centered Lahm brand mark, a green-teal checkmark, the confirmed server order reference (e.g., `#LHM-4821`), outlet name, total payable amount, selected payment method, and status (`Awaiting outlet response`), with buttons to **View Order** or **Continue Shopping**.
2. **Failed:** The server rejected the order (for example, stock ran out, outlet closed, or quote expired). The customer's cart and delivery address remain saved so nothing is lost. The customer sees an error summary with **Retry Order** and **Return to Cart & Checkout**.
3. **Uncertain (Timeout / Connection Lost):** The phone lost connection or timed out while waiting for confirmation, so the app does not know yet whether the server already saved the order. Instead of blindly submitting a second order, the screen reassures the customer that Lahm's idempotent checkout protects against duplicate orders, lets them tap **Check Order Status** to ask the server what really happened, or **Return to Cart & Checkout**.

Important production safeguards built into this plan:
- The **Placed / Failed / Uncertain** preview switcher at the bottom of the Stitch prototype **will not** appear in the real app — the screen only reacts to real backend responses.
- Pressing hardware/swipe **Back** after a successful order **cannot** take the customer back to a stale filled Checkout or place a duplicate order.

---

## Product-Owner Architecture Summary

| Decision Area | Planned Design | Why It Matters |
| :--- | :--- | :--- |
| **Dedicated Route** | Add pushed Expo Router screen `/order-result` (`app/order-result.tsx`) with `gestureEnabled: false` and Android `BackHandler` lock, replacing the temporary `if (placedOrder)` placeholder inside `CartCheckoutScreen.tsx`. | Keeps post-checkout results cleanly isolated from Cart state and prevents back-navigation back into a submitted checkout. |
| **Transient Result Store** | Add `useOrderPlacementResultStore` (Zustand, memory-only) holding the active `OrderResultState` (`placed`, `failed`, `uncertain`), cart/quote context (`quoteId`, `cartVersion`, `deliveryAddressId`, `paymentMethod`, `outletName`, `savedTotal`), and active `idempotencyKey`. | Passes typed order and retry context between `CartCheckoutScreen` and `/order-result` without stuffing complex objects into URL params. |
| **Retry & Duplicate Protection** | Transient server failures (`5xx`) and Uncertain timeouts preserve the exact same `Idempotency-Key`; quote/price conflicts (`409` / expired quote) revalidate cart + fetch a fresh `checkout/quote` with a new `Idempotency-Key` before retrying. | Guarantees zero duplicate orders on network drops while recovering cleanly when prices or stock shift mid-checkout. |
| **Uncertain Reconciliation** | **Check Order Status** queries `GET /api/v1/customer/orders` + `GET /api/v1/customer/cart` via TanStack Query/service call to verify whether the order actually landed on the backend. | Turns ambiguous timeouts into an authoritative confirmation (`placed`) or safe recovery (`failed` / `Retry Order`) backed by the server. |
| **Theme & Token Parity** | Reuses `@lahm/ui` (`LahmText`, `LahmButton`, `LahmBanner`) and `@lahm/tokens` across both Light and Dark Botanical palettes, with `FiraCode_500Medium` (`monoMd` + `tabularNums`) for order references and `tabularNums` for totals. | Matches Stitch typography, spacing, and semantic colors strictly with zero hardcoded hex values in components. |

---

## Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    Cart["Cart & Checkout\n(CUS-CART-001)"] -->|"POST /api/v1/customer/orders\n(Idempotency-Key + quoteId)"| API["Lahm Backend API\n(Authoritative)"]
    API -->|"200/201 Order Created\nClear ['customer','cart'] cache"| Store["useOrderPlacementResultStore\n(Placed / Failed / Uncertain)"]
    API -->|"4xx/5xx Rejected\nKeep Cart + Address"| Store
    API -->|"Timeout / Network Error\nKeep Cart + Idempotency-Key"| Store
    Store -->|"router.replace / router.push"| Result["Order Placement Result\n(/order-result | CUS-ORDER-001)"]
    Result -->|"Check Order Status\n(Uncertain)"| Reconcile["GET /api/v1/customer/orders\n+ GET /api/v1/customer/cart"]
    Reconcile -->|"Order Found -> Placed\nNot Found -> Safe Retry"| Store
    Result -->|"Retry Order\n(Failed)"| RetryFlow["409/Expired: Re-validate + Re-quote\n5xx: Replay Same Idempotency-Key"]
    RetryFlow --> API
```

## Screen & User-Flow Diagram

```mermaid
stateDiagram-v2
    [*] --> Submitting: Tap Place Order (Checkout)
    Submitting --> Placed: 200/201 Created (Cart Cleared)
    Submitting --> Failed: 4xx/5xx Server Rejection (Cart Kept)
    Submitting --> Uncertain: Timeout / Network Error (Cart Kept)

    Placed --> OrderDetail: View Order (CUS-ORDER-002 / Orders Guard)
    Placed --> CustomerHome: Continue Shopping (/)

    Failed --> Submitting: Retry Order
    Failed --> CartCheckout: Return to Cart & Checkout

    Uncertain --> Reconciling: Check Order Status
    Reconciling --> Placed: Match Found on Server (Cart Cleared)
    Reconciling --> Failed: Confirmed Not Created (Safe Retry Ready)
    Reconciling --> Uncertain: Network Still Down (Retryable Error)
    Uncertain --> CartCheckout: Return to Cart & Checkout
```

---

## 1. Screen Identity & Stitch Reference

| Field | Value |
| :--- | :--- |
| **Application** | Lahm Customer App (`frontend/apps/customer`) |
| **Screen ID & Name** | `CUS-ORDER-001` — Order Placement Result (`Lahm — Order Placement Result`) |
| **Master Plan Phase** | Customer Master Plan — Phase 5 / Phase 6 (`CUS-ORDER-001`) |
| **SRS Requirement** | `CUS-F08` (Order Placement & Confirmation) |
| **Stitch Project Name & ID** | `Lahm` (`6200892111371167617`) |
| **Stitch Screen Name & ID** | `Lahm — Order Placement Result` (`node_9740154338579515757`) |
| **Stitch Canvas & Type** | `390 x 884`, `MOBILE`, `DESIGN` |
| **Stitch Design System Asset** | `assets/canvas_node_node_262284660945929843` |
| **Local Design Artifacts Inspected** | `design_phase_outputs/ui_designs/customer/lahm_order_placement_result.html` (lines 1–315) & uploaded screenshot `media_1797990773790_eaa75605.png` |
| **Stitch MCP Status** | **Unavailable in current session (`server name StitchMCP not found` after earlier server reload).** Per Stitch MCP §6, no fabricated MCP call results are claimed; planning relied on verified prior-session Stitch IDs (`6200892111371167617` / `node_9740154338579515757`), complete local exported Stitch HTML (`lahm_order_placement_result.html`), and the user-uploaded screenshot. Execution & UI Review Agents should refresh via Stitch MCP once available or verify against `lahm_order_placement_result.html`. |

---

## 2. Repository & Current State Assessment

### Existing Implementation Found
1. **Route Tree (`frontend/apps/customer/src/app/_layout.tsx` & `src/app/`):**
   - Existing routes: `(tabs)/_layout.tsx`, `(tabs)/index.tsx`, `(tabs)/orders.tsx` (placeholder), `(tabs)/account.tsx` (placeholder), `location.tsx`, `search.tsx`, `category/[category].tsx`, `outlet/[outletId].tsx`, `cart.tsx`, `auth/phone.tsx`, `auth/otp.tsx`, `auth/customer-details.tsx`.
   - Missing routes relevant to this flow: `app/order-result.tsx` (`CUS-ORDER-001`) and `app/orders/[orderId].tsx` (`CUS-ORDER-002`, not built yet).
2. **Inline Placeholder in `CartCheckoutScreen.tsx` (lines 155–197):**
   - Currently renders a rudimentary `if (placedOrder)` block (`"Order confirmed"`, `Order #...`, placeholder text `"Live order tracking (CUS-ORDER-001) will open here once Order Status is connected."`, and only `"Continue Shopping"`).
   - Missing **Failed** and **Uncertain** outcome screens entirely; currently errors and timeouts only display an inline `LahmBanner` (`actionNotice`) on `CartCheckoutScreen`.
3. **Existing Submission Hook & Service (`useCartCheckout.ts` lines 783–882, `cartCheckout.service.ts` lines 202–316):**
   - `createOrderIdempotencyKey()` already exists (`lahm-order-<ts>-<rand>`).
   - `placeCustomerOrder({ quoteId, paymentMethod, idempotencyKey })` posts to `POST /api/v1/customer/orders` with `Idempotency-Key` header and parses `{ orderId, orderNumber, status }`.
   - `submitOrder()` currently catches `409`, `TIMEOUT` / `NETWORK_ERROR`, and generic `LahmApiError`, setting `actionNotice` locally rather than routing to `CUS-ORDER-001`.
4. **Shared Design System & Formatting (`@lahm/tokens`, `@lahm/ui`, `home.types.ts`):**
   - `root _layout.tsx` already loads `Manrope_400Regular`, `Manrope_500Medium`, `Manrope_600SemiBold`, `Manrope_700Bold`, `Satisfy_400Regular` (aliased as `LahmWordmark`), and `FiraCode_500Medium`.
   - `@lahm/ui` provides `LahmText` (including `brandWordmark`, `headlineLg`, `bodyMd`, `bodySm`, `labelLg`, `monoMd`, `tabularNums`), `LahmButton`, `LahmBanner`, `LahmCard`, `LahmErrorState`, and `useLahmTheme()`.
   - `formatInrPrice` exists in `features/home/types/home.types.ts`.
5. **Test Runner & Backend Status:**
   - `backend/src/` is a NestJS starter skeleton; live endpoints are not yet running locally.
   - No Jest / React Native Testing Library runner is configured yet in `frontend/apps/customer/package.json`.

---

## 3. Documentation Alignment & Discrepancies

| Item | Conflict / Gap | Resolution & Owner Decision |
| :--- | :--- | :--- |
| **1. Prototype Outcome Switcher in Stitch HTML** | `lahm_order_placement_result.html` contains a bottom footer `"Preview outcome state"` (`Placed | Failed | Uncertain`) for static Stitch review. | **Mandatory Exclusion:** Do NOT render any outcome preview switcher in production UI. Outcomes must come solely from live order submission and reconciliation state. |
| **2. Hardcoded Sample Data in Stitch HTML** | Stitch HTML displays `#LHM-4821`, `Cedar & Hearth · Adyar`, `₹380`, and `"Cash on Delivery"`. | **Mandatory Dynamic Binding:** Bind order reference (`orderNumber ?? orderId`), outlet name, total (`formatInrPrice`), dynamic payment method label (`Cash on Delivery` or `UPI` per `PLT-008`), and backend status label strictly from API/checkout state. |
| **3. SRS `CUS-F08` Extra Fields vs Stitch 5-Row Card** | SRS `CUS-F08` mentions showing delivery address and non-guaranteed estimated delivery time alongside order confirmation; Stitch shows 5 summary rows (`Order reference`, `Outlet`, `Order total`, `Payment method`, `Status`). | **Recommended Default:** Match Stitch's 5-row card verbatim for visual parity, while storing `deliveryAddressLabel` and optional `estimatedDeliveryWindow` in `OrderPlacementSnapshot` so those rows can be added cleanly if Product Owner approves expanding the card. |
| **4. Target Screens (`CUS-ORDER-002` & `CUS-ORDERS-001`) Not Built Yet** | `View Order` targets `CUS-ORDER-002` (`/orders/[orderId]`), which does not exist yet; `(tabs)/orders.tsx` (`CUS-ORDERS-001`) is a placeholder. | **Safe Guarding:** Define typed navigation helpers and cleanly handle unbuilt `CUS-ORDER-002` (either route to `/(tabs)/orders` with saved order highlight or show an honest non-crashing info notice while `CUS-ORDER-002` is pending; never leave a dead route crash). |
| **5. Reconciliation Lookup Precision on `GET /api/v1/customer/orders`** | `API Design` defines `GET /api/v1/customer/orders` for order history, but does not confirm whether `idempotencyKey` or `quoteId` is exposed or filterable on list items. | **Backend Dependency Flagged:** Client reconciliation checks recent customer orders (and cart state) after `POST /customer/orders` timeout; recommend backend either return `idempotencyKey` / `quoteId` on recent order items or support `GET /api/v1/customer/orders?idempotencyKey=...` for 100% deterministic matching. |

---

## 4. Screen Structure Specification

### Shared Chrome (All 3 Outcome States)
- **`SafeAreaView` (`edges={['top']}`)** with `colors.surface` background (`#FFFFFF` light / `#111413` dark).
- **Centered Wordmark Header (`OrderResultHeader`):**
  - Full-width centered `"Lahm"` using `<LahmText variant="brandWordmark" color={isDark ? 'primary' : 'primaryHover'}>Lahm</LahmText>` (`Satisfy_400Regular`, `28px`, `lineHeight: 32`).
  - **No back button** on left or right (prevents accidental return into an already-submitted checkout).
- **Scrollable Body (`ScrollView`):**
  - Horizontally centered column (`paddingHorizontal: spacing.pageMargin` (`16px`), max readable card width `360–400px` centered vertically within viewport when content fits, scrollable on small screens).

### Variant A — `placed` (Order Placed Successfully)
1. **Outcome Hero:**
   - `56×56` (`radii.full`) circular badge with `colors.surfaceContainerLow` background and centered `checkmark-circle` icon (`Ionicons`, `32px`, `colors.primary`).
   - Headline (`LahmText variant="headlineLg"`): `"Order placed successfully"` (`onSurface`, centered).
   - Subtitle (`LahmText variant="bodyMd"`): `"Your order has been submitted to {outletName} and is awaiting merchant confirmation."` (`onSurfaceVariant`, centered, `maxWidth: 320`).
2. **Authoritative Order Summary Card (`OrderSummaryCard`):**
   - Container: `colors.surfaceContainerLow`, `borderColor: colors.outlineVariant`, `borderWidth: 1`, `borderRadius: radii.card` (`16px`), `padding: spacing.gutterCard` (`16px`).
   - 5 key-value rows (`flexDirection: 'row'`, `justifyContent: 'space-between'`, `alignItems: 'center'`, `gap: 12`, top border `1px` `colors.outlineVariant` on rows 2–5 with vertical padding `10px`):
     1. `Order reference` | `{formattedReference}` (`variant="monoMd"`, `FiraCode_500Medium`, `tabularNums`, `onSurface`, `selectable`)
     2. `Outlet` | `{outletName}` (`variant="bodySm"`, `Manrope_500Medium`, `onSurface`, right-aligned `numberOfLines={2}`)
     3. `Order total` | `{formatInrPrice(payableTotal)}` (`variant="titleSm"`, `tabularNums`, `onSurface`)
     4. `Payment method` | `{paymentMethod === 'UPI' ? 'UPI' : 'Cash on Delivery'}` (`variant="bodySm"`, `Manrope_500Medium`, `onSurface`)
     5. `Status` | `{statusLabel}` (defaults to `"Awaiting outlet response"` when `PENDING_MERCHANT_CONFIRMATION`, `colors.primary`, semibold)
3. **Action Stack:**
   - Optional non-blocking notice banner if `CUS-ORDER-002` route notice is triggered.
   - Primary CTA (`LahmButton variant="primary"` full width): `"View Order"`
   - Secondary CTA (`LahmButton variant="secondary"` full width): `"Continue Shopping"`

### Variant B — `failed` (Order Could Not Be Placed)
1. **Outcome Hero:**
   - `56×56` circular badge with tinted error surface (semantic error tint over `colors.surfaceContainerLow`) and `alert-circle-outline` / `alert-circle` icon (`32px`, `colors.error`).
   - Headline (`headlineLg`): `"Order could not be placed"`.
   - Subtitle (`bodyMd`, `onSurfaceVariant`): `"Your cart items and delivery address remain saved so you can try again without re-adding your order."`
   - Inline actionable error notice (`LahmBanner tone="error"`) when server returned a specific sanitized message (e.g., `"Cart or prices updated before confirmation"` on `409`, or outlet closure message).
2. **Saved Cart Summary Card (`OrderSummaryCard` compact mode):**
   - Container matches `surfaceContainerLow` + `outlineVariant` 1px + `radii.card`:
     1. `Outlet` | `{outletName}`
     2. `Saved cart total` | `{formatInrPrice(savedCartTotal)}` (`tabularNums`)
3. **Action Stack:**
   - Primary CTA (`LahmButton variant="primary"` full width, `loading={isRetrying}`): `"Retry Order"`
   - Secondary CTA (`LahmButton variant="secondary"` full width, disabled while retrying): `"Return to Cart & Checkout"`

### Variant C — `uncertain` (Timeout / Connection Lost)
1. **Outcome Hero:**
   - `56×56` circular badge with semantic warning tint (`colors.warning` soft tint) and `sync-circle-outline` / `warning-outline` icon (`32px`, `colors.warning`).
   - Headline (`headlineLg`): `"Checking order status"`.
   - Subtitle (`bodyMd`, `onSurfaceVariant`): `"We could not confirm whether your order was received due to a connection timeout. Check your recent orders before retrying to avoid duplicate orders."`
2. **Server Authority Assurance Card:**
   - `colors.surfaceContainerLow`, `borderColor: colors.outlineVariant`, `borderWidth: 1`, `borderRadius: radii.card`, `padding: spacing.gutterCard`, horizontal icon + text (`flexDirection: 'row'`, `alignItems: 'flex-start'`, `gap: 12`):
   - `shield-checkmark-outline` (`18px`, `colors.primary`)
   - Copy (`bodySm`, `onSurfaceVariant`): `"Your idempotent checkout request prevents duplicate charges or duplicate orders while we verify the result."`
3. **Inline Reconciliation Feedback (Dynamic):**
   - Shown only after user triggers `"Check Order Status"` if reconciliation reports offline/network error or confirms no order was created (offering safe `"Retry Order"` transition when confirmed absent).
4. **Action Stack:**
   - Primary CTA (`LahmButton variant="primary"` full width, `loading={isCheckingStatus}`): `"Check Order Status"`
   - Secondary CTA (`LahmButton variant="secondary"` full width, disabled while checking): `"Return to Cart & Checkout"`

---

## 5. Component Architecture & File Plan

| File Path | Action | Responsibility & Boundaries |
| :--- | :--- | :--- |
| `frontend/apps/customer/src/features/orders/types/orderResult.types.ts` | Create | Strict TypeScript domain models: `OrderPlacementOutcome` (`'placed' \| 'failed' \| 'uncertain'`), `OrderPlacementContextSnapshot`, `OrderPlacementResultViewState`, `CustomerOrderSummary`, and formatting helpers (`formatOrderReference`, `formatOrderStatusLabel`, `formatPaymentMethodDisplay`). |
| `frontend/apps/customer/src/features/orders/stores/useOrderPlacementResultStore.ts` | Create | Ephemeral Zustand store holding the current `CUS-ORDER-001` session (`snapshot`, `outcome`, `placedOrder`, `errorInfo`, `idempotencyKey`, `quoteId`, `cartVersion`, `requiresRequote`) + setters/clear action. |
| `frontend/apps/customer/src/features/orders/services/orderReconciliation.service.ts` | Create | Authoritative backend lookup `fetchRecentCustomerOrders()` (`GET /api/v1/customer/orders`) and pure deterministic matcher `findMatchingRecentOrder(orders, snapshot)` without fabricated data. |
| `frontend/apps/customer/src/features/orders/hooks/useOrderPlacementResult.ts` | Create | Coordinates `retryOrder()` (preserving `idempotencyKey` on `5xx`, re-validating + re-quoting with new `Idempotency-Key` on `409`/expired quote), `checkOrderStatus()` (server reconciliation + cart check), `viewOrder()`, `continueShopping()`, and `returnToCart()`. |
| `frontend/apps/customer/src/features/orders/components/OrderResultHeader.tsx` | Create | Minimal centered `Lahm` wordmark header (`Satisfy_400Regular`, no back icon). |
| `frontend/apps/customer/src/features/orders/components/OrderOutcomeHero.tsx` | Create | Reusable 56×56 status icon circle + `headlineLg` title + `bodyMd` subtitle parameterized by `'placed' \| 'failed' \| 'uncertain'`. |
| `frontend/apps/customer/src/features/orders/components/OrderSummaryCard.tsx` | Create | Semantic `surfaceContainerLow` card rendering either the 5-row Placed summary (with `monoMd` reference) or 2-row Failed summary, plus Uncertain assurance card. |
| `frontend/apps/customer/src/features/orders/screens/OrderPlacementResultScreen.tsx` | Create | Top-level screen assembling Header, Hero, Summary/Assurance Card, dynamic `LahmBanner` notices, CTA stack, and hardware back lock on `placed`. |
| `frontend/apps/customer/src/app/order-result.tsx` | Create | Expo Router screen entry mounting `<OrderPlacementResultScreen />`. |
| `frontend/apps/customer/src/app/_layout.tsx` | Modify | Register `<Stack.Screen name="order-result" options={{ gestureEnabled: false }} />`. |
| `frontend/apps/customer/src/features/cart/hooks/useCartCheckout.ts` | Modify | Populate `useOrderPlacementResultStore` on `placed` (200/201), `failed` (server `4xx`/`5xx`), and `uncertain` (`TIMEOUT`/`NETWORK_ERROR`), returning typed outcome state to `CartCheckoutScreen.tsx` while invalidating `['customer', 'cart']` only on `placed`. |
| `frontend/apps/customer/src/features/cart/screens/CartCheckoutScreen.tsx` | Modify | Remove inline `if (placedOrder)` placeholder (lines 155–197); route to `/order-result` via `router.replace('/order-result')` on `placed` and `router.push('/order-result')` on `failed`/`uncertain` after submission. |

---

## 6. Design-System & Theme Compliance

- **Tokens Only:** Import `spacing`, `radii`, `typography` (via `LahmText`), and semantic colors via `useLahmTheme()` from `@lahm/ui` & `@lahm/tokens`. Never hardcode hex values inside components.
- **Typography Map:**
  - Header wordmark: `LahmText variant="brandWordmark"` (`Satisfy_400Regular`, `28/32`, `primaryHover` in light / `primary` in dark).
  - Outcome title: `LahmText variant="headlineLg"` (`Manrope_700Bold`, `24/30`, `-0.01em`).
  - Outcome subtitle & banner body: `LahmText variant="bodyMd"` (`15/22`, `onSurfaceVariant`).
  - Card labels & values: `LahmText variant="bodySm"` (`14/20`), `Order total` value (`titleSm` + `tabularNums`), `Order reference` value (`monoMd`, `FiraCode_500Medium`, `13/18`, `tabularNums`, `selectable`).
  - CTAs: `LahmButton` `primary` and `secondary` (`height: 48`, `radii.md`).
- **Light & Dark Botanical Support:**
  - `colors.surface` (`#FFFFFF` / `#111413`), `colors.surfaceContainerLow` (`#F7F7F5` / dark elevated low surface), `colors.outlineVariant`, `colors.primary` (`#07866F` / `#2FB89D`), `colors.error` (`#BA1A1A` / `#FF897D`), `colors.warning` (`#9A5B00` / `#F5B841`).
  - For subtle 56×56 error/warning badge fills, derive translucent container backgrounds cleanly from theme-aware helpers or semantic container tokens without introducing raw un-themed hex colors directly in JSX.

---

## 7. Backend & Data Integration Contracts

| Operation | Endpoint & Method | Auth & Headers | Authoritative Contract & Rules |
| :--- | :--- | :--- | :--- |
| **Order Placement / Retry** | `POST /api/v1/customer/orders` | Bearer JWT + `Idempotency-Key` | Body: `{ quoteId, paymentMethod }`. Returns `201/200` `{ orderId, orderNumber, status, grandTotal?, paymentMethod?, outletName? }`. `5xx`/timeout retry reuses exact `Idempotency-Key`; `409`/expired quote refreshes cart & `POST /api/v1/customer/checkout/quote` first with a new `Idempotency-Key`. |
| **Re-quote on Conflict Retry** | `POST /api/v1/customer/cart/validate` + `POST /api/v1/customer/checkout/quote` | Bearer JWT | Executed before retrying if prior failure was `409` or expired `quoteId`, ensuring server-authoritative totals and stock checks. |
| **Uncertain Reconciliation** | `GET /api/v1/customer/orders` | Bearer JWT | Query recent customer orders (`?limit=10` or `?idempotencyKey=...` if supported). Re-fetches `GET /api/v1/customer/cart` in parallel. If matching order is found -> promote to `placed` and clear cart cache (`['customer', 'cart']`). If confirmed absent -> allow safe `Retry Order`. |
| **Cache Invalidation** | TanStack Query `queryClient` | Authenticated | On `placed`: immediately set/clear `storefrontQueryKeys.cartDetail` to `null` (cart badge -> `0`) and invalidate `['customer', 'orders']`. Never invalidate cart on `failed` or `uncertain`. |

---

## 8. Interaction & Navigation Behavior

1. **Navigation Entry:**
   - Only entered immediately after an active `submitOrder()` call from `CartCheckoutScreen` (including post-OTP/Customer-Details auto-checkout return).
   - If `/order-result` is opened without store data (e.g., deep link without active submission), render a clean empty/recovery fallback directing the user to Orders or Home — never fake an order.
2. **Back Gesture & Android Hardware Back:**
   - On `placed`: disable iOS swipe-back (`gestureEnabled: false`) and intercept Android `BackHandler` to navigate cleanly to `/` (`router.replace('/')`) rather than popping back into Checkout.
   - On `failed` / `uncertain`: hardware back acts identically to **"Return to Cart & Checkout"** (`router.back()` if mounted over `/cart`, else `router.replace('/cart')`), keeping cart & address intact.
3. **Interactive Controls:**
   - **View Order (`placed`):** When `CUS-ORDER-002` (`/orders/[orderId]`) exists, `router.push({ pathname: '/orders/[orderId]', params: { orderId } })`. Until `CUS-ORDER-002` is created, show a non-blocking `LahmBanner` notice with an action to open `/(tabs)/orders` (or navigate safely to `/(tabs)/orders`) so the app never hits an unmatched route error.
   - **Continue Shopping (`placed`):** Clears transient result store and calls `router.replace('/')`.
   - **Retry Order (`failed`, or promoted from `uncertain` after confirmed non-creation):** Debounced/disabled while `isRetrying` is true to prevent double-taps; checks `isOffline` first without dispatching failed network writes.
   - **Check Order Status (`uncertain`):** Disabled while `isCheckingStatus` is true; checks `isOffline` first; reconciles via `GET /api/v1/customer/orders` + `GET /api/v1/customer/cart` and updates state strictly from server results.
   - **Return to Cart & Checkout (`failed` / `uncertain`):** Returns to `/cart` keeping items, address, and payment method preserved; also keeps active `idempotencyKey` if signature unchanged.

---

## 9. Application States Matrix

| State | Visual & Behavioral Handling |
| :--- | :--- |
| **`placed`** | Green-teal `check_circle`, `"Order placed successfully"`, 5-row server summary card (`monoMd` ref), `View Order` + `Continue Shopping`. |
| **`failed`** | Error badge, `"Order could not be placed"`, optional server failure `LahmBanner` (`409` / stock / outlet closed), 2-row saved cart card, `Retry Order` + `Return to Cart & Checkout`. |
| **`uncertain`** | Warning badge, `"Checking order status"`, idempotency assurance card, `Check Order Status` + `Return to Cart & Checkout`. |
| **In-flight (`isRetrying` / `isCheckingStatus`)** | Primary CTA renders native spinner + disabled secondary CTA; duplicate taps blocked. |
| **Offline (`isOffline === true`)** | Offline `LahmBanner` warning shown; `Retry Order` / `Check Order Status` blocked cleanly with offline error message without wiping cart or outcome. |
| **401 Expired Session** | On `401` during `Retry Order` or `Check Order Status`, clear invalid session cleanly via existing auth guard and prompt re-verification without losing local retry context. |
| **Missing Store Context** | Clean recovery state (`LahmEmptyState`) with button to navigate to `/` (`Home`) or `/(tabs)/orders`. |
| **Light & Dark Themes** | All surfaces, borders, text, icons, and warning/error containers adapt automatically via `useLahmTheme()`. |

---

## 10. Accessibility & Performance

- `accessibilityRole="header"` on the outcome title (`"Order placed successfully"`, `"Order could not be placed"`, `"Checking order status"`).
- `accessibilityLiveRegion="polite"` on the hero/notice region so dynamic transitions (`uncertain` -> `placed`, retry errors, reconciliation updates) are announced automatically by TalkBack / VoiceOver.
- `monoMd` order reference is `selectable` and reads cleanly via explicit `accessibilityLabel` (e.g., `"Order reference LHM 4821"`).
- Minimum touch target `>= 48dp` on all action buttons (`LahmButton` standard height `48px`).
- All dynamic numeric/price/reference strings apply `tabularNums` (`fontVariant: ['tabular-nums']`) so layout never jitters during state updates.

---

## 11. Testing Requirements

1. **Automated Unit / Component / Hook Checks (to add once Jest/RNTL test runner is enabled or verified in app test suite):**
   - `useOrderPlacementResultStore` sets/clears `placed`, `failed`, `uncertain` and preserves `idempotencyKey`.
   - `findMatchingRecentOrder` matches confirmed order on `orderId`, `idempotencyKey`, or deterministic fallback without false positives.
   - `useCartCheckout.submitOrder` transitions to `'placed'` (clears cart cache), `'failed'` (preserves cart on `4xx`/`5xx`), and `'uncertain'` (preserves cart + key on `TIMEOUT`/`NETWORK_ERROR`).
   - `useOrderPlacementResult.retryOrder`: reuses `Idempotency-Key` on `5xx`, re-quotes with a new `Idempotency-Key` on `409`, blocks when offline.
   - `useOrderPlacementResult.checkOrderStatus`: promotes `uncertain` -> `placed` and clears cart cache when order exists on backend; surfaces clean retry path when absent.
   - `OrderPlacementResultScreen`: renders all 3 states cleanly with dynamic outlet name, INR total, payment method (`COD` and `UPI`), zero prototype switcher, and Light/Dark theme compatibility.
2. **Static Verification Commands (Mandatory in repo):**
   - `pnpm --filter @lahm/customer typecheck` (or `npx tsc --noEmit` in `frontend/apps/customer`)
   - `pnpm --filter @lahm/customer lint` (ESLint)

---

## 12. Implementation Sequence (Reviewable Batches)

| Batch | Objective | Files Involved |
| :--- | :--- | :--- |
| **Batch 1: Types, Store & Reconciliation Service** | Define strict TS types (`OrderResultState`, `CustomerOrderSummary`), `useOrderPlacementResultStore`, and `orderReconciliation.service.ts`. | `orderResult.types.ts`, `useOrderPlacementResultStore.ts`, `orderReconciliation.service.ts` |
| **Batch 2: Order Result UI Components** | Build `OrderResultHeader`, `OrderOutcomeHero`, `OrderSummaryCard`, and `OrderResultAssuranceCard` using `@lahm/ui` + `@lahm/tokens`. | `OrderResultHeader.tsx`, `OrderOutcomeHero.tsx`, `OrderSummaryCard.tsx` |
| **Batch 3: Screen, Hook & Router Wiring** | Build `useOrderPlacementResult.ts`, `OrderPlacementResultScreen.tsx`, `app/order-result.tsx`, and register in `app/_layout.tsx` (`gestureEnabled: false`). | `useOrderPlacementResult.ts`, `OrderPlacementResultScreen.tsx`, `app/order-result.tsx`, `app/_layout.tsx` |
| **Batch 4: Checkout Handoff & Verification** | Update `useCartCheckout.ts` and `CartCheckoutScreen.tsx` (remove inline placeholder, route all 3 outcomes to `/order-result`, verify Light/Dark & run `typecheck` + `lint`). | `useCartCheckout.ts`, `CartCheckoutScreen.tsx` |

---

## 13. Acceptance Criteria

1. `CUS-ORDER-001` accurately reproduces Stitch screen `node_9740154338579515757` across **Placed**, **Failed**, and **Uncertain** states in both Light and Dark themes using `@lahm/tokens` and `@lahm/ui`.
2. **Zero** prototype outcome switcher (`Placed | Failed | Uncertain` toggle) is rendered in production code.
3. Order reference uses `FiraCode_500Medium` (`monoMd` + `tabularNums`), price totals use `tabularNums`, and outlet name / payment method (`COD` or `UPI`) / total / status reflect real submission data.
4. Cart cache (`['customer', 'cart']`) is cleared **only** when the order is confirmed (`placed`); cart and delivery address remain intact on `failed` and `uncertain`.
5. Back navigation from `placed` routes cleanly away from Checkout (`/`), never returning to a stale filled Checkout or triggering a duplicate order.
6. `Retry Order` preserves `Idempotency-Key` on transient server errors and cleanly re-validates + re-quotes on `409` conflicts.
7. `Check Order Status` executes live server reconciliation (`GET /api/v1/customer/orders` + cart refresh) rather than fake status transitions.
8. Strict TypeScript (`tsc --noEmit`) and ESLint pass with zero errors and zero `any`.

---

## 14. Unresolved Questions & Risks (For Product Owner Sign-Off)

1. **SRS `CUS-F08` Fields vs Stitch 5-Row Card:** Approve keeping Stitch's exact 5-row summary card (`Order reference`, `Outlet`, `Order total`, `Payment method`, `Status`) as planned, or confirm adding `Delivery address` and `Estimated delivery (non-guaranteed)` rows below them?
2. **`View Order` Interim Target Before `CUS-ORDER-002` Is Built:** Because `/orders/[orderId]` (`CUS-ORDER-002`) is not implemented yet, confirm whether tapping `View Order` should navigate to `/(tabs)/orders` (currently a clean placeholder) or show an inline `"Order Tracking coming next"` banner so there is no dead route.
3. **Backend `Idempotency-Key` Reconciliation Field:** Recommend confirming that `GET /api/v1/customer/orders` returns `idempotencyKey` (or `quoteId`) on order summaries so `Check Order Status` can match the exact timed-out checkout request deterministically.
