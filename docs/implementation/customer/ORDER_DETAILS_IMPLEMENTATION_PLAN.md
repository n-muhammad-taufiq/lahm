# Lahm Customer App — Order Details Screen (`CUS-ORDER-002`) Implementation Plan

> **Planning-Only Deliverable:** No application source files or Stitch designs were modified during this analysis.
> **Scope:** Customer App (`frontend/apps/customer`) — Order Details Screen (`CUS-ORDER-002`) at pushed route `app/orders/[orderId].tsx`, plus entry wiring from `MyOrdersScreen` (`CUS-ORDERS-001`) and `OrderPlacementResultScreen` (`CUS-ORDER-001`).

---

## Plain-English Overview (For Product Owner)

When a customer taps an order card in **My Orders** or taps **View Order** after placing an order, they open **Order Details**:

1. **Order Header:** Shows `←` Back button, monospace order number (`#LHM-4821`), date/time placed, and a color-coded status badge (`Awaiting response`, `Preparing`, `Out for delivery`, `Delivered`, `Cancelled`, or `Cancelled by Merchant`).
2. **Current Progress / Status Card** *(Flagged SRS vs Stitch Decision — see Section 4)*: Shows where the order stands right now — and when Delivered, shows the exact delivery completion date & time (`CUS-F08` Entry 045), or if Merchant-Cancelled, shows `"Cancelled by Merchant"` and reason.
3. **Delivery Information + Secure Delivery OTP:** Shows the immutable delivery address snapshot used for the order, assigned delivery partner (`"Imran K. • Verified partner"` + **Track** button when assigned/in transit) or pre-assignment message, and **strictly after pickup until delivery**, the **Delivery OTP** (`CUS-F08` Entry 042/044 — hidden before pickup and hidden again after delivery).
4. **Outlet Card:** Displays outlet name, category, locality, and **View outlet** link (`/outlet/[outletId]`).
5. **Ordered Items (Immutable Snapshot):** Shows each item's thumbnail, name, variant/customizations, quantity × price, line total, and any accepted partial-fulfilment adjustment.
6. **Payment & Financial Breakdown (`CUS-F08` Entry 027):** Shows `Items subtotal`, `Delivery fee`, `Taxes & charges`, `Payment method` (`COD` or `UPI`), and `Payable amount`.
7. **Authoritative Actions (Rule-Driven):**
   - **Fulfilment Proposal Banner (`CUS-ORDER-003` guard):** Shown if the merchant proposed a partial-fulfilment revision awaiting customer approval.
   - **Cancel Order:** Shown **ONLY before merchant acceptance** (`PENDING_MERCHANT_CONFIRMATION`), backed by confirmation dialog and idempotent `POST /api/v1/customer/orders/{orderId}/cancel`.
   - **Report Problem / Request Return:** Shown **ONLY on Delivered orders** when backend eligibility permits (`CUS-RETURN-001` / `CUS-ISSUE-001` guard) — never shown on Cancelled orders.
   - **Get help with this order:** Opens support flow (`CUS-SUPPORT-001` guard until implemented).
   - **No Prototype Switcher, No Receipt Download, No Reorder:** Stitch's bottom `"Preview lifecycle state"` bar is strictly removed, and Receipt Download & Reorder remain excluded per SRS (`CUS-F08` Entries 029 & 030).

---

## Product-Owner Architecture Summary

| Decision Area | Planned Design | Why It Matters |
| :--- | :--- | :--- |
| **Shared Orders Feature Integration** | Extend existing `src/features/orders/services/orders.service.ts` (already Bearer-token wired in `tokenStorage.service.ts`) and `ordersQueryKeys` in `useMyOrders.ts`. | Avoids duplicate Axios clients and ensures `GET /api/v1/customer/orders/{orderId}` & `POST .../cancel` use the exact same JWT token provider. |
| **Pushed Route `/orders/[orderId]`** | Add `src/app/orders/[orderId].tsx`, register in `src/app/_layout.tsx`, and connect `MyOrdersScreen` (`router.push`) and `useOrderPlacementResult.viewOrder` (`router.replace`). | Replaces both interim placeholder banners added during `CUS-ORDER-001` and `CUS-ORDERS-001`. |
| **SRS Priority Resolution Gate** | Isolate **Order Progress** inside `OrderStatusSection.tsx` and **explicitly request Owner decision** between SRS Entry 028 (Current Status only — no historical timeline) vs Stitch's 6-step milestone checklist. | Prevents silent contradiction with SRS `CUS-F08` Entry 028 and Backlog `CUS-IMP-025`/`026` while keeping Stitch parity clean if Owner approves revision. |
| **Backend-Authoritative OTP & Actions** | Visibility of `Cancel Order`, `Delivery OTP`, `Track`, `Review Fulfilment Proposal`, and `Report Issue / Return` is gated by canonical server order state & permitted action flags — never hardcoded or mocked on device. | Prevents exposing OTP before pickup or after delivery, and guarantees cancellation is only offered pre-acceptance. |
| **Live Refresh on Active Orders** | Configure TanStack Query `refetchInterval` (~15s when `status` is active/ongoing & app is foregrounded/online) + pull-to-refresh (`RefreshControl`) + mutation invalidation of list & detail keys. | Keeps order status, partner assignment, delay alerts, and OTP emergence up to date automatically. |

---

## Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    MyOrders["My Orders\n(CUS-ORDERS-001)"] -->|"router.push /orders/[orderId]"| Detail["Order Details Screen\n(/orders/[orderId] | CUS-ORDER-002)"]
    Result["Order Result\n(CUS-ORDER-001)"] -->|"router.replace /orders/[orderId]"| Detail
    Detail --> Hook["useOrderDetail(orderId)\n(useQuery + active polling + cancelMutation)"]
    Hook --> Service["orders.service.ts\n(Token-Wired @lahm/api)"]
    Service -->|"GET /customer/orders/{orderId}"| API["Lahm Backend\n(Snapshot + Status + OTP + Breakdown)"]
    Service -->|"POST /customer/orders/{orderId}/cancel\n(Idempotency-Key)"| API
    Detail -->|"View outlet"| Outlet["Outlet Storefront\n(/outlet/[outletId])"]
    Detail -->|"Track / Proposal / Help / Return"| Guards["Child Route Guards\n(CUS-TRACK-001, CUS-ORDER-003, Support, Return)"]
```

## Screen & User-Flow Diagram

```mermaid
stateDiagram-v2
    [*] --> Loading: Open /orders/[orderId]
    Loading --> ErrorState: 4xx/5xx/Network & No Cache (Retry)
    Loading --> DetailView: Authoritative Order Snapshot Loaded

    DetailView --> CancelConfirm: Tap Cancel Order (Pre-Acceptance Only)
    CancelConfirm --> Cancelling: Confirm Cancel (Idempotency-Key)
    Cancelling --> DetailView: Cancelled -> Invalidate List & Detail
    DetailView --> OutletStore: Tap View outlet (/outlet/[outletId])
    DetailView --> LiveTrackGuard: Tap Track (Assigned / Out for Delivery)
    DetailView --> ProposalGuard: Tap Review Proposal (Pending Proposal)
    DetailView --> ReturnIssueGuard: Tap Report Issue / Return (Delivered Only)
    DetailView --> HelpGuard: Tap Get help with this order
```

---

## 1. Scope & Objectives

Implement **Order Details (`CUS-ORDER-002`)** in `frontend/apps/customer`:
- Create pushed screen `src/app/orders/[orderId].tsx` registered in `src/app/_layout.tsx`.
- Implement `fetchCustomerOrderDetail(orderId)` and `cancelCustomerOrder({ orderId, idempotencyKey })` on top of existing `orders.service.ts`.
- Wire `MyOrdersScreen.tsx` and `useOrderPlacementResult.ts` so `CUS-ORDERS-001` and `CUS-ORDER-001` both navigate cleanly into `/orders/[orderId]`.
- Faithfully satisfy Stitch visual design, Light & Dark Botanical tokens, and **strict SRS `CUS-F08` business rules** (delivery OTP lifecycle, pre-acceptance cancellation, itemised breakdown, delivered timestamp, report problem on delivered orders only, and deferred receipt/reorder exclusion).

---

## 2. Repository Findings

1. **Existing `orders` Module Ready to Extend (`frontend/apps/customer/src/features/orders/`):**
   - `orders.service.ts` already initializes `customerOrdersApiClient`, `hasOrdersAccessToken()`, `isOrdersBackendConfigured()`, and is already connected to `wireCustomerTokenProviders()` in `tokenStorage.service.ts` (`setOrdersAccessTokenProvider`).
   - `useMyOrders.ts` already exports `ordersQueryKeys = { all: ['customer', 'orders'] as const, list: () => [...ordersQueryKeys.all, 'list'] as const }`.
   - `MyOrdersScreen.tsx` lines 140–148 (`handleOpenOrder`) and `useOrderPlacementResult.ts` lines 336–344 (`viewOrder`) currently show interim guard notices pointing explicitly to `CUS-ORDER-002`.
2. **Existing Shared UI Components (`@lahm/ui` & `@lahm/tokens`):**
   - `LahmStatusPill`, `LahmButton`, `LahmBanner`, `LahmErrorState`, `LahmEmptyState`, `LahmText` (`headlineSm`, `titleMd`, `bodyMd`, `bodySm`, `labelSm`, `monoMd`, `tabularNums`), `useLahmTheme()`.
   - `expo-image` (`Image`) is already used for item thumbnails (`CartItemRow.tsx`).
   - `formatInrPrice` exists in `src/features/home/types/home.types.ts`; `formatOrderReference`, `mapOrderStatusDisplay`, `formatOrderCategory` exist in `src/features/orders/types/myOrders.types.ts`.
3. **Downstream Routes Not Yet Built (Must Guard Safely):**
   - `CUS-TRACK-001` (Live Delivery Tracking), `CUS-ORDER-003` (Fulfilment Proposal Review), `CUS-SUPPORT-001` (Help / Support), `CUS-RETURN-001` (Clothing Return), `CUS-ISSUE-001` (Food/Meat Issue) do **not** exist in `src/app/` yet.

---

## 3. Stitch Project & Screen References

| Field | Value |
| :--- | :--- |
| **Stitch Project Name & ID** | `Lahm` (`6200892111371167617`) |
| **Stitch Screen Name** | `Lahm — Order Details & Timeline` (`CUS-ORDER-002`) |
| **Canvas Size** | `390 × 884` (`MOBILE`, `DESIGN`) |
| **Local Design HTML Inspected** | `design_phase_outputs/ui_designs/customer/lahm_order_details_timeline.html` (lines 1–538, full) |
| **Uploaded Screenshot Inspected** | `media_1798262736717_0ce27a46.png` |
| **Stitch MCP Status** | **Unavailable in current session (`server name StitchMCP not found`).** Per Stitch MCP §6, planning relied on the full exported Stitch HTML and uploaded screenshot; Execution and Review Agents should check Stitch MCP when mounted or verify against `lahm_order_details_timeline.html`. |

---

## 4. Relevant Requirements & Critical Conflicts

### SRS vs Stitch Conflicts Requiring Resolution

| # | Conflict / Gap | Authoritative Sources | Plan Resolution |
| :---: | :--- | :--- | :--- |
| **C1** | **Historical Timeline Presence:** Stitch renders a 6-step **"Order progress"** milestone checklist with timestamps (`Order placed`, `Preparing`, `Ready`, `Assigned`, `Out for delivery`, `Delivered`), whereas **SRS `CUS-F08` Entry 028 & Backlog `CUS-IMP-025`/`026`** explicitly state: *"The Order Details screen will not display a historical timeline of order status changes."* | `AGENTS.md §2` places confirmed SRS requirements (#1) above approved UI designs (#3). | **Flagged for Product Owner Approval:** Isolate `OrderStatusSection.tsx` cleanly. Offer **Option A (SRS-Strict — Recommended):** Render a clean Current Status Summary Card (current status badge, stage note, delay notice if delayed, exact `deliveredAt` date/time when delivered, and cancellation reason when cancelled — zero historical timestamp list). Offer **Option B (Stitch Revision):** Render Stitch's 6-step **Order progress** card only if Owner approves superseding SRS Entry 028. |
| **C2** | **Delivery OTP Card Missing in Stitch:** Stitch HTML omits delivery OTP completely. **SRS `CUS-F08` Entries 042 & 044 (`CUS-IMP-027`)** require hiding OTP until partner pickup (`PICKED_UP`/`OUT_FOR_DELIVERY`), displaying OTP in Order Details during delivery, and auto-hiding it once `DELIVERED` or `CANCELLED`. | SRS `CUS-F08` & `CUS-IMP-027`. | Add `DeliveryOtpCard` inside `DeliveryInfoSection` shown **only** when `order.deliveryOtp` is provided by backend while `status` is post-pickup & pre-delivery (`PICKED_UP` / `OUT_FOR_DELIVERY`). Never assume OTP length or fabricate OTP values. |
| **C3** | **Incomplete Breakdown in Stitch Financial Card:** Stitch shows only `Items subtotal`, `Payment method`, `Payable amount`. **SRS `CUS-F08` Entry 027** requires each item's price/qty, taxes, delivery charge, and total amount. | SRS `CUS-F08` Entry 027. | Render `Items subtotal`, `Delivery fee` (when returned), `Taxes & charges` (when returned), `Discount` (only if > 0), `Payment method`, and `Payable amount` in `OrderPaymentSummaryCard`. |
| **C4** | **Delivered Report-Problem / Return Missing in Stitch:** Stitch shows only `"Get help with this order"` across all stages. **SRS `CUS-F08` Entry 046 & `CUS-RETURN-001` / `CUS-ISSUE-001`** require Report Problem / Request Return from Order Details on **Delivered** orders only (prohibited on Cancelled orders). | SRS Entry 046 & line 1504. | Show conditional **Report an issue / Request return** button **only** when `status === DELIVERED` and server eligibility flags permit (guarded cleanly until return/issue screens are built). |
| **C5** | **Prototype Lifecycle Switcher & Hardcoded Sample Data:** Stitch HTML has `"Preview lifecycle state"` tabs and hardcoded `#LHM-4821` / `Cedar & Hearth` / `₹380`. | `AGENTS.md §16` Prohibited Shortcuts. | **Mandatory Exclusion:** Never render the lifecycle preview tab bar or hardcoded order data in production. |

### Confirmed Non-Negotiable Exclusions
- **No Download/Share Receipt or Invoice** (`CUS-F08` Entry 029).
- **No Reorder Button** (`CUS-F08` Entry 030).
- **No Customer Free-Text Note / Order Editing** (`Database Design` line 489).
- **No Self-Cancellation After Merchant Acceptance** (`API Design` line 284).

---

## 5. Screen Structure

1. **Sticky Header (`OrderDetailHeader`):**
   - Sticky top bar on `colors.surface`, bottom hairline `colors.outlineVariant`, horizontal padding `16px`, vertical padding `10px`.
   - Left: `44×44` circular back button (`colors.surfaceContainerLow`, `arrow-back` `22px`) + Title column: `Order ` (`headlineSm`) + `{orderReference}` (`monoMd` `tabularNums`) and subtitle `{placedAtFormatted}` (`bodySm`, `onSurfaceVariant`).
   - Right: `<LahmStatusPill tone={statusDisplay.tone} label={statusDisplay.label} />`.
2. **Scrollable Content (`ScrollView` with `RefreshControl`, gap `20px`, `padding: 16px`, bottom padding `32px` + safe inset):**
   - **Banner Stack (Conditional):** Offline banner (when `isOffline`), Delay banner (when `order.isDelayed && order.delayMessage`), Merchant Rejection/Cancellation reason banner (when cancelled with sanitized reason), Pending Partial-Fulfilment Proposal `LahmBanner` (when `order.pendingProposal` exists -> guarded `"Review proposal"` action), and inline action notices (cancellation confirmation/error or downstream screen guard notices).
   - **Section B — Order Status / Progress (`OrderStatusSection`):**
     - Supports **Option A (SRS Current Status Card)** cleanly (or **Option B (Stitch 6-step milestone card)** if Owner chooses Stitch override); includes exact `Delivered on {date, time}` stamp when Delivered (`CUS-F08` Entry 045) and explicit `"Cancelled by Merchant"` summary when merchant-cancelled.
   - **Section F — Delivery Information & Conditional Tracking + OTP (`DeliveryInfoSection`):**
     - Card (`surfaceContainerLow`, `radii.md`, `padding: 14`, `gap: 12`):
       - Delivery address snapshot (`location-sharp`, address label + full formatted snapshot lines).
       - Optional **Delivery OTP block** (visible **ONLY** when `order.deliveryOtp` is non-null AND post-pickup pre-delivery status): clear `"Delivery verification OTP"` label + `monoMd` monospace OTP code + `"Share with your delivery partner upon arrival"`.
       - Divider + **Partner block**:
         - If partner assigned (`assignedPartner`): circular `36×36` icon badge (`bicycle`/`car`), `"Assigned delivery partner"`, `"{name} • Verified partner"`, and primary `"Track"` button (`minHeight: 36` / accessible hitSlop >= 44dp) ONLY while `canTrackLive` (`ASSIGNED` / `PICKED_UP` / `OUT_FOR_DELIVERY`).
         - Else if active pre-assignment (`PLACED` / `PREPARING` / `READY`): `"A delivery partner will be assigned once the outlet prepares your order."` (`bodySm`, `onSurfaceVariant`).
   - **Section C — Outlet Card (`OrderOutletCard`):**
     - `surfaceContainerLow`, `radii.md`, `padding: 14`: Outlet name (`titleMd`), `"${category} • ${locality}"` (`bodySm`), and right `"View outlet"` button (`router.push({ pathname: '/outlet/[outletId]', params: { outletId } })` when `outletId` is present).
   - **Section D — Ordered Items (`OrderItemsSection`):**
     - Section title `"Ordered items"` (`titleMd`).
     - Hairline-bordered vertical list (`borderTopWidth`, `borderBottomWidth`, inner item dividers `colors.outlineVariant`):
       - `64×64` `expo-image` thumbnail (`radii.default`, `surfaceContainerLow` fallback icon when `imageUrl` is null).
       - Product snapshot name (`titleMd`), line total (`titleMd`, `tabularNums`, right), variant & customization summary (`bodySm`, `onSurfaceVariant`), unit breakdown `"{quantity} × {unitPrice}"` (`bodySm`, `tabularNums`), and optional partial-fulfilment badge if `fulfillableQuantity < orderedQuantity`.
   - **Section E — Payment & Financial Breakdown (`OrderPaymentSummaryCard`):**
     - `surfaceContainerLow`, `radii.md`, `padding: 14`:
       - `Items subtotal` -> `formatInrPrice(itemSubtotal)` (`tabularNums`)
       - `Delivery fee` -> `formatInrPrice(deliveryFee)` (`tabularNums`, shown when provided)
       - `Taxes & charges` -> `formatInrPrice(taxTotal)` (`tabularNums`, shown when provided)
       - `Discount` (only if > 0)
       - `Payment method` -> `"Cash on Delivery (COD)"` or `"UPI"` (+ payment status note if relevant)
       - Hairline divider + **`Payable amount`** -> `formatInrPrice(grandTotal)` (`headlineSm`, `tabularNums`).
   - **Section G — Authoritative Actions (`OrderActionsSection`):**
     - **Cancel Order** (`colors.surface`, `outlineVariant` 1px border, `colors.error` label, `loading={isCancelling}`): rendered **ONLY when backend `canCancel === true`** (pre-merchant-acceptance only). Triggers native confirmation `Alert.alert` before calling `POST /api/v1/customer/orders/{orderId}/cancel`.
     - **Report Problem / Request Return**: rendered **ONLY when `status === DELIVERED`** and category/window allows (guarded cleanly toward `CUS-RETURN-001` / `CUS-ISSUE-001`).
     - **Get help with this order**: outlined card button (`chatbubble-ellipses-outline` / `headset-outline` + `"Get help with this order"`, guarded cleanly toward `CUS-SUPPORT-001`).

---

## 6. Component Architecture & File Plan

| File Path | Action | Responsibility |
| :--- | :--- | :--- |
| `frontend/apps/customer/src/features/orders/types/orderDetail.types.ts` | Create | Strict TypeScript models: `CustomerOrderDetail`, `OrderDetailItemSnapshot`, `OrderDetailCustomizationSnapshot`, `OrderTimelineEvent`, `OrderEligibleActions`, `OrderPartnerSummary`, `OrderPendingProposalSummary`, plus breakdown/date formatters. |
| `frontend/apps/customer/src/features/orders/services/orders.service.ts` | Modify | Add `fetchCustomerOrderDetail(orderId)` (`GET /api/v1/customer/orders/{orderId}`) and `cancelCustomerOrder({ orderId, idempotencyKey, reasonCode? })` (`POST /api/v1/customer/orders/{orderId}/cancel` with `Idempotency-Key`), using existing `customerOrdersApiClient` and token provider. |
| `frontend/apps/customer/src/features/orders/hooks/useMyOrders.ts` | Modify | Export `detail: (orderId: string) => [...ordersQueryKeys.all, 'detail', orderId] as const` inside `ordersQueryKeys`. |
| `frontend/apps/customer/src/features/orders/hooks/useOrderDetail.ts` | Create | Coordinates `useQuery` (`ordersQueryKeys.detail(orderId)`), foreground active-order polling (~15s while ongoing), pull-to-refresh, idempotent `cancelOrder()` mutation (`useMutation` invalidating detail + list keys and preserving key on timeout/error), `401` session cleanup, and safe navigation helpers. |
| `frontend/apps/customer/src/features/orders/components/OrderDetailHeader.tsx` | Create | Sticky header with back icon button, `Order #ref` (`monoMd`), placed timestamp, and `LahmStatusPill`. |
| `frontend/apps/customer/src/features/orders/components/OrderStatusSection.tsx` | Create | Isolated progress/status card (SRS-strict Current Status Card by default OR optional milestone timeline behind explicit config flag if Owner approves Stitch Option B). |
| `frontend/apps/customer/src/features/orders/components/DeliveryInfoSection.tsx` | Create | Delivery address snapshot, strict post-pickup/pre-delivery `DeliveryOtpCard`, assigned partner + conditional `Track` CTA, and pre-assignment note. |
| `frontend/apps/customer/src/features/orders/components/OrderOutletCard.tsx` | Create | Outlet summary snapshot + `View outlet` navigation button. |
| `frontend/apps/customer/src/features/orders/components/OrderItemsSection.tsx` | Create | Immutable ordered items & customization snapshots using `expo-image`, `tabularNums` line breakdown, and partial-fulfilment delta badge when revised. |
| `frontend/apps/customer/src/features/orders/components/OrderPaymentSummaryCard.tsx` | Create | Itemised financial breakdown card (`Items subtotal`, `Delivery fee`, `Taxes & charges`, `Payment method`, `Payable amount`). |
| `frontend/apps/customer/src/features/orders/components/OrderActionsSection.tsx` | Create | Pre-acceptance `Cancel order` CTA, post-delivery `Report problem / Request return` CTA, and `Get help with this order` CTA. |
| `frontend/apps/customer/src/features/orders/screens/OrderDetailScreen.tsx` | Create | Assembles loading skeleton/view, `403`/`404` / error recovery (`LahmErrorState`), offline banner, scroll sections, `RefreshControl`, and downstream guard banners. |
| `frontend/apps/customer/src/app/orders/[orderId].tsx` | Create | Expo Router dynamic route screen reading `orderId` param safely and rendering `<OrderDetailScreen orderId={orderId} />`. |
| `frontend/apps/customer/src/app/_layout.tsx` | Modify | Register `<Stack.Screen name="orders/[orderId]" />`. |
| `frontend/apps/customer/src/features/orders/screens/MyOrdersScreen.tsx` | Modify | Update `handleOpenOrder` to push `{ pathname: '/orders/[orderId]', params: { orderId: order.id } }` and remove temporary `SelectedOrderGuardNotice` banner. |
| `frontend/apps/customer/src/features/orders/hooks/useOrderPlacementResult.ts` | Modify | Update `viewOrder()` to clear result state and `router.replace({ pathname: '/orders/[orderId]', params: { orderId: placedOrder.orderId } })`. |

---

## 7. Design-System Specifications

- Semantic colors exclusively from `useLahmTheme()`: `surface`, `surfaceContainerLow`, `surfaceContainer`, `outlineVariant`, `onSurface`, `onSurfaceVariant`, `primary`, `primaryHover`, `error`, `warning`, `info`, `success`.
- Fonts: `headlineSm` (`Order` header + `Payable amount`), `titleMd` (section titles, item names, totals), `bodyMd`/`bodySm` (addresses, metadata, customization text), `labelSm` (pills, field titles, button labels), `monoMd` (`FiraCode_500Medium` + `tabularNums` for `#LHM-*` and `deliveryOtp`).
- Full Light & Dark Botanical compliance.

---

## 8. Backend & API Dependencies

| Endpoint | Purpose | Contract Details & Dependencies |
| :--- | :--- | :--- |
| `GET /api/v1/customer/orders/{orderId}` | Fetch authoritative order details | Returns immutable snapshots (`orderNumber`, `orderStatus`, `placedAt`, `deliveredAt`, `cancelledAt`, `cancelledBy`, `cancellationReason`, `outlet`, `deliveryAddress`, `items` + `customizations` + `fulfilmentState`, `itemSubtotal`, `deliveryFee`, `taxTotal`, `discountTotal`, `grandTotal`, `paymentMethod`, `paymentStatus`, `assignedPartner`, `deliveryOtp` **only if picked up & not delivered**, `pendingProposal`, `eligibleActions: { canCancel, canTrack, canRespondToProposal, canReportIssue, canRequestReturn }`, `isDelayed`, `delayMessage`, optional `timeline`). Backend enforces `customer_id` ownership (`403`/`404` otherwise). |
| `POST /api/v1/customer/orders/{orderId}/cancel` | Customer pre-acceptance cancel | Requires Bearer JWT + `Idempotency-Key` header. Rejects cleanly with `409 Conflict` if merchant already accepted (`canCancel` race). Returns canonical updated order state; triggers invalidation of `ordersQueryKeys.detail(orderId)` and `ordersQueryKeys.list()`. |

---

## 9. Interaction & Navigation Specifications

- **Back (`←`):** `router.canGoBack() ? router.back() : router.replace('/(tabs)/orders')`.
- **View outlet:** `router.push({ pathname: '/outlet/[outletId]', params: { outletId: order.outlet.id } })`.
- **Cancel order:** Opens native `Alert.alert('Cancel this order?', 'You can only cancel before the merchant accepts your order.', ...)` -> dispatches idempotent `POST /cancel` -> on `409` race (merchant accepted right before tap), displays honest error `LahmBanner` and immediately refetches latest order details so button hides automatically.
- **Downstream unbuilt screens (`Track`, `Review proposal`, `Report issue / return`, `Get help`):** Guarded via non-crashing `LahmBanner` notices naming the next feature screen (`CUS-TRACK-001`, `CUS-ORDER-003`, `CUS-RETURN-001`/`CUS-ISSUE-001`, `CUS-SUPPORT-001`) until those routes exist.

---

## 10. Application States

- **Unauthenticated / `401`:** Clears invalid session via `clearAuthTokens()`, stops polling, and offers Sign In (`/auth/phone?context=account`).
- **Initial Loading:** Calm centered spinner / skeleton cards while `isLoading`.
- **Not Found / Unauthorized (`404` / `403`):** `LahmErrorState` with Back to My Orders / Retry without exposing another user's data.
- **Network / Server Error:** `LahmErrorState` (when uncached) or non-destructive error `LahmBanner` + Retry (when cached order is already on screen).
- **Offline:** Warning `LahmBanner` keeping cached snapshot readable; disables live polling and blocks `Cancel order` cleanly without queuing.
- **All Lifecycle Stages Handled:** Placed (`canCancel`), Accepted/Preparing, Ready for Pickup, Partner Assigned (`Track`), Out for Delivery (`Track` + OTP when provided), Partial Fulfilment Proposal (`CUS-ORDER-003` banner), Delivered (exact `deliveredAt`, OTP hidden, Report Problem / Return if eligible), Cancelled / Cancelled by Merchant (`Cancelled by Merchant` pill + reason).

---

## 11. Accessibility & Performance Requirements

- `accessibilityRole="header"` on screen title and each section heading.
- `accessibilityLiveRegion="polite"` on cancellation notices, status updates, and delivery OTP visibility changes.
- All interactive rows/buttons (`back`, `Track`, `View outlet`, `Cancel order`, `Report issue/return`, `Get help`) maintain `>= 44–48dp` touch targets.
- `expo-image` with `contentFit="cover"` and graceful placeholder icons when thumbnail URL is absent; `tabularNums` on all quantities, prices, OTP, and `#LHM-*` codes.
- Active polling runs **only** while order status is non-terminal, `!isOffline`, and `AppState === 'active'`.

---

## 12. Implementation Sequence

1. **Batch 1 — Detail Types & Service Extensions:** Create `orderDetail.types.ts`, extend `orders.service.ts` (`fetchCustomerOrderDetail`, `cancelCustomerOrder`), and add `ordersQueryKeys.detail` in `useMyOrders.ts`.
2. **Batch 2 — `useOrderDetail` Hook:** Implement `useQuery`, AppState-aware active polling, idempotent `cancelOrder` mutation + cache invalidation, offline/`401` handling.
3. **Batch 3 — Section UI Components:** Create `OrderDetailHeader`, `OrderStatusSection`, `DeliveryInfoSection` (incl. gated `DeliveryOtpCard`), `OrderOutletCard`, `OrderItemsSection`, `OrderPaymentSummaryCard`, and `OrderActionsSection`.
4. **Batch 4 — Screen, Dynamic Route & Cross-Screen Wiring:** Create `OrderDetailScreen.tsx`, `app/orders/[orderId].tsx`, register in `app/_layout.tsx`, wire `MyOrdersScreen.tsx` + `useOrderPlacementResult.ts`, and run `tsc --noEmit` + ESLint + Light/Dark Stitch comparison.

---

## 13. Testing Strategy

1. **Unit / Hook Tests:**
   - Defensive parser tests for `GET /customer/orders/{orderId}` including item customizations, partial-fulfilment deltas, and nullable fee/tax lines.
   - Delivery OTP gating tests: hidden when `PLACED` / `PREPARING` / `DELIVERED` / `CANCELLED`, visible ONLY when `PICKED_UP` / `OUT_FOR_DELIVERY` and `deliveryOtp` present.
   - Pre-acceptance `Cancel order` button hidden when status >= `ACCEPTED` or `canCancel === false`; `409` race refetches and hides button cleanly.
   - Report Problem / Return strictly hidden on `CANCELLED` / `CANCELLED_BY_MERCHANT`, visible only on `DELIVERED` when eligible.
2. **Validation Commands:** `npx tsc --noEmit` and ESLint inside `frontend/apps/customer`.

---

## 14. Acceptance Criteria

1. Tapping an order from `MyOrdersScreen` or `View Order` from `OrderPlacementResultScreen` opens `/orders/[orderId]` cleanly.
2. Ordered items, customizations, outlet snapshot, delivery address snapshot, and itemised financial breakdown (`subtotal`, `deliveryFee`, `taxTotal`, `paymentMethod`, `grandTotal`) render dynamically with zero hardcoded `#LHM-4821` or sample items.
3. Stitch's prototype `"Preview lifecycle state"` bar, Receipt Download/Share, and Reorder are absent.
4. `Cancel order` works idempotently pre-acceptance only; `Delivery OTP` is gated strictly to post-pickup pre-delivery; `Report problem / Return` appears on `DELIVERED` only.
5. Chosen SRS vs Stitch timeline decision (Option A or Option B) is faithfully honored.
6. Light & Dark Botanical themes, `tsc --noEmit`, and ESLint pass with zero errors and zero `any`.

---

## 15. Risks & Unresolved Questions

1. **`backend/src/` Starter Skeleton:** `GET /api/v1/customer/orders/{orderId}` and `POST /api/v1/customer/orders/{orderId}/cancel` must return canonical fields described in Section 8.
2. **Delivery OTP Format (`CUS-IMP-027`):** Exact character count/format remains backend-owned; UI must render backend string verbatim using `monoMd` without assuming fixed digit length.

---

## 16. Dependencies Requiring Product Owner Approval

1. **BLOCKING DECISION — Historical Timeline Section (SRS Entry 028 vs Stitch):** Choose **Option A (SRS Strict — Recommended per `AGENTS.md §2`)**: replace the 6-step milestone list with a compact Current Status Card (leaving timeline to `CUS-TRACK-001`), **OR** **Option B (Stitch Visual Override)**: render Stitch's 6-step **Order progress** card and update SRS Entry 028 accordingly.
2. **Delivery OTP & Report-Problem Visibility Additions Over Stitch:** Confirm adding the gated `Delivery OTP` block (post-pickup to pre-delivery) and conditional `Report problem / Request return` action (Delivered only) alongside Stitch's layout to satisfy mandatory SRS `CUS-F08` rules.
3. **Itemised Fee & Tax Lines (`CUS-F08` Entry 027):** Confirm displaying `Delivery fee` and `Taxes & charges` rows in `Payment & summary` whenever provided by the backend snapshot.
