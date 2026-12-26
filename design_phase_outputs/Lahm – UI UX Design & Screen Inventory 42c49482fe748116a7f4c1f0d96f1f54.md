# Lahm – UI/UX Design & Screen Inventory

This is the master screen inventory for Lahm's four applications. It identifies the screens needed to deliver the workflows represented by the reviewed Mobile Application Architecture Design, Database Design and API & Integration Design.

**Inventory status:** Screen coverage pass completed against the three design documents. Screen existence and workflow coverage are recorded here; visual design, interaction specifications and implementation status are tracked separately. A screen marked Confirmed is required by an existing workflow/API capability, not a claim that its visual design is approved.

## Source documents and scope

This inventory is derived from:

- [Lahm – Mobile Application Architecture Design](https://app.notion.com/p/Lahm-Mobile-Application-Architecture-Design-42c49482fe7481549d85f2da6a509038?pvs=21)
- [Lahm – Database Design](https://app.notion.com/p/Lahm-Database-Design-42c49482fe74811c9ddaed535f07eaa8?pvs=21)
- [Lahm – API & Integration Design](https://app.notion.com/p/Lahm-API-Integration-Design-42c49482fe7481c5bb26d1e8a9e41c5a?pvs=21)

Applications covered:

1. Customer App — mobile.
2. Merchant App — mobile.
3. Delivery Partner App — mobile.
4. Admin Web — web application, not a mobile app.

The already agreed requirements remain the business source of truth. This task does not reopen requirements gathering. If a design document marks a provider, formula or workflow detail unresolved, the screen inventory represents only the confirmed user-facing capability and records the unresolved detail as a design dependency.

## How to use this document

1. **Screen Inventory (this document):** stable screen IDs, purpose, app, priority, main content/actions and key API/data dependencies.
2. **UI/UX Design Specification:** detailed layout, field-level validation, interaction behaviour, responsive behaviour, accessibility and screen-specific states.
3. **Visual Designs and Prototypes:** wireframes, high-fidelity designs and clickable prototypes in the selected design tool.

Do not create a separate screen for every button, confirmation dialog, bottom sheet, loading state or status. Add a separate inventory item only when the flow has meaningful independent navigation or design complexity.

## Status and priority definitions

### Screen status

| Status | Meaning |
| --- | --- |
| Confirmed | The screen is required to support a workflow/API capability already represented in the design baseline. Its visual design is not thereby approved. |
| Proposed | A presentation-level screen recommended to make a confirmed workflow usable; validate its placement during UX design. |
| To Validate | The screen depends on a business/provider/operational decision that is still unresolved. |
| Design In Progress | Wireframe or visual design is being prepared. |
| Design Review | Ready for design review. |
| Design Approved | Visual and interaction design approved. |
| Implementation In Progress | Development has started. |
| Implemented | Implementation is complete, pending verification if applicable. |
| Verified | Tested against the approved design and expected behaviour. |
| Deferred | Intentionally postponed. |
| Removed | No longer in scope; retain the record and reason. |

### Priority

- **P0 — Launch-critical:** required for the initial customer ordering, merchant fulfilment, delivery, payment/collection, support and Admin operational journeys.
- **P1 — Operationally required:** required to operate, administer, reconcile or support a launch capability safely; it may not be part of the first customer happy path.
- **P2 — Deferred:** not part of the current launch design unless the approved scope changes.

Priorities are workflow priorities, not a development sequence. A P1 Admin screen may be a launch blocker if the associated operational control is required to run the service safely.

## Screen inventory fields

Each screen record captures:

- Stable Screen ID (never reuse an ID for another screen).
- Screen name and application.
- Purpose and primary user goal.
- Main information and actions.
- Key data/API dependencies (logical endpoint families; final endpoint contract remains in API & Integration Design).
- Priority and screen-need status.
- Related screens and important state/permission notes.

Design references, implementation owner, implementation status and verification evidence should be added when those activities begin.

---

# 1. Customer App

**Navigation model:** customer bottom tabs or equivalent top-level navigation for Home, Orders and Account; nested stacks for discovery, cart/checkout, order details and support. Guest browsing remains available. Authentication is required at checkout, not at app launch.

| Screen ID | Screen | Purpose / main content and actions | Key data/API dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| CUS-ENTRY-001 | App Launch / Session Bootstrap | Initialize app, restore safe local preferences/session and route to the appropriate destination. | Session refresh, /auth/me, local guest cart, app configuration. | P0 | Confirmed |
| CUS-LOC-001 | Delivery Location Selector | Search/select an address or map location; show current selected delivery destination. | Customer addresses, geocoding/maps provider, /service-areas/check. | P0 | Confirmed |
| CUS-LOC-002 | Add / Edit Delivery Address | Enter recipient, phone, address, locality, postal code, landmark and map pin; save address. | GET/POST/PATCH/DELETE /customer/addresses; address validation and serviceability. | P0 | Confirmed |
| CUS-HOME-001 | Home / Discovery | Show category entry points, discovery sections and eligible outlets; browsing remains possible when ordering is unavailable. | /catalog/categories, /outlets/nearby, outlet ordering/serviceability data. | P0 | Confirmed |
| CUS-CAT-001 | Category Results | Browse outlets or products for Food, Meat or Clothing category. | Categories, nearby outlets, outlet catalogue. | P0 | Confirmed |
| CUS-SEARCH-001 | Search | Search outlets/products and show recent/current query results. | Search/discovery APIs, category and serviceability context. | P0 | Proposed |
| CUS-SEARCH-002 | Search Results & Filters | Refine results by supported category/listing attributes; filter UI may be a sheet within this screen. | Search results, supported filter/sort metadata. | P1 | Proposed |
| CUS-OUTLET-001 | Outlet Listing | Browse eligible outlets, ordering status, category and relevant outlet information. | /outlets/nearby, /outlets/{outletId}, service-area/outlet eligibility. | P0 | Confirmed |
| CUS-STORE-001 | Outlet Storefront | View one outlet's catalogue, product availability, outlet information and ordering status. | /outlets/{outletId}, /outlets/{outletId}/products. | P0 | Confirmed |
| CUS-PRODUCT-001 | Product Details & Choices | View product description/media, outlet-specific price/availability and supported selections/customizations; add permitted quantity to cart. | /products/{productId}, outlet listing, product media and customization contract. | P0 | Confirmed |
| CUS-CART-001 | Cart | Review one-outlet cart, quantities, unavailable items, current price/availability and cart totals; remove or update items. | Guest local cart or GET/POST/PATCH/DELETE /customer/cart; POST /customer/cart/validate. | P0 | Confirmed |
| CUS-CART-002 | Guest / Account Cart Choice | When guest and authenticated carts both exist, explicitly choose which cart to keep; explain that the unselected cart is cleared only after confirmation. Never auto-merge. | POST /customer/cart/reconcile; cart versions and reconciliation result. | P0 | Confirmed |
| CUS-CHECK-001 | Checkout | Select/confirm delivery address, review backend quote, charges and COD/UPI method, then place order. Show price/availability changes for customer review. | POST /customer/checkout/quote, POST /customer/orders, addresses, outlet status, stock and payment method. | P0 | Confirmed |
| CUS-AUTH-001 | Phone Number Entry | Collect phone number for checkout OTP authentication; show resend cooldown/rate-limit feedback. | POST /auth/otp/request. | P0 | Confirmed |
| CUS-AUTH-002 | OTP Verification | Enter and verify OTP; handle expiry, incorrect attempts, resend and invalidated previous OTP. | POST /auth/otp/verify; OTP challenge policy and session response. | P0 | Confirmed |
| CUS-PROFILE-001 | Required Customer Details | Collect required full name after successful phone verification; show existing profile when already present. | GET/PATCH /customer/profile; customer_profiles. Verified phone is not editable in initial release. | P0 | Confirmed |
| CUS-ORDER-001 | Order Placement Result | Show confirmed order placement or recoverable/failed result; prevent duplicate order submission on retry. | POST /customer/orders result, idempotency outcome, order ID. | P0 | Confirmed |
| CUS-ORDERS-001 | Order History | List active and previous orders with status and date; open order details. | GET /customer/orders; order status history. | P0 | Confirmed |
| CUS-ORDER-002 | Order Details & Timeline | Show order items/snapshots, outlet, address, totals, current status and permitted actions. Customer cancellation is available only before merchant acceptance. | GET /customer/orders/{orderId}; status history; cancellation endpoint where permitted. | P0 | Confirmed |
| CUS-ORDER-003 | Fulfilment Proposal Review | Review merchant-proposed unavailable item/quantity changes and accept or reject the proposal. | GET order details; POST /customer/orders/{orderId}/fulfilment-response. | P0 | Confirmed |
| CUS-TRACK-001 | Live Delivery Tracking | Show assigned partner/delivery progress and map/location updates while delivery is active. | Delivery assignment/status/location events; authorized live location; REST resynchronization. | P0 | Confirmed |
| CUS-PAY-001 | Order Payment Details | Show selected COD/UPI method, payment/collection state and permitted payment instructions/reference. Do not treat a screenshot as proof of UPI payment. | GET /customer/orders/{orderId}/payment; payment_transactions and payment_collections. | P0 | Confirmed |
| CUS-RETURN-001 | Clothing Return Request | Select eligible order item/quantity, reason and evidence; submit within the one-day window. No more than two attempts. | POST /customer/orders/{orderId}/returns; upload authorization/completion; return eligibility. | P1 | Confirmed |
| CUS-RETURN-002 | Return Details & Status | Track merchant decision, collection attempts, evidence and return outcome; cancel request only while permitted. | Return detail/list data; POST /customer/returns/{returnId}/cancel; return status history. | P1 | Confirmed |
| CUS-ISSUE-001 | Food / Meat Issue & Refund Evidence | Report an eligible order issue and submit photos/evidence; no physical return flow for food/meat. | POST /customer/orders/{orderId}/refund-evidence; upload authorization/completion; refund case. | P1 | Confirmed |
| CUS-REFUND-001 | Refund Destination Management | Add/list masked bank or UPI refund destinations when required; adding a new version must not overwrite a destination already used by a refund. | GET/POST /customer/refund-destinations; refund_destinations. | P1 | Confirmed |
| CUS-SUPPORT-001 | Support Ticket List | View tickets and their statuses; create a ticket under supported categories. | GET/POST /customer/support/tickets. | P1 | Confirmed |
| CUS-SUPPORT-002 | Support Ticket Details | Read/send messages and attachments; confirm a Resolved ticket to close it or reopen a Resolved ticket with a reason. | GET/POST /customer/support/tickets/{ticketId}/messages; confirm-resolution; reopen; uploads. | P1 | Confirmed |
| CUS-NOTIFY-001 | Notifications | View order/account notifications and mark items read. | GET /customer/notifications; POST /customer/notifications/{notificationId}/read; push token registration. | P1 | Confirmed |
| CUS-ACCOUNT-001 | Account & Profile | View/update permitted profile details and access saved addresses, support and settings. | /customer/profile; customer_profiles. | P1 | Confirmed |
| CUS-ADDRESS-001 | Saved Addresses | List, select, set default and remove saved addresses. | GET/PATCH/DELETE /customer/addresses. | P1 | Confirmed |
| CUS-SETTINGS-001 | App Settings | Theme/preferences, notification permission status, privacy/legal links, logout and app information. Do not offer phone-number editing in initial release. | Local preferences, session logout, device push token state. | P1 | Proposed |

**Customer screens deliberately not split into separate pages:** unavailable outlet/product, no service area, no partner assigned, order cancellation unavailable, quote price changed, stock conflict, empty cart, network interruption, session expiry and API errors are states/feedback within the relevant screen unless UX testing proves a distinct navigable flow is needed.

# 2. Merchant App

**Navigation model:** role-aware sign-in/onboarding, then an owner-level merchant context and an explicitly selected outlet context. Outlet Managers must not see or access another outlet's data. Parent catalogue management is owner-scoped; outlet listings, inventory and orders are outlet-scoped.

| Screen ID | Screen | Purpose / main content and actions | Key data/API dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| MER-AUTH-001 | Merchant Sign-in | Authenticate merchant owner or Outlet Manager and restore authorized merchant/outlet context. | Merchant authentication/session APIs; exact login identifier/provider remains an implementation decision. | P0 | Confirmed |
| MER-ONB-001 | Merchant Registration | Start merchant application and collect owner/business contact information. | POST/GET/PATCH /merchant/onboarding. | P0 | Confirmed |
| MER-ONB-002 | Business & Compliance Details | Collect legal/display name, category and applicable registration/compliance information. | Onboarding data; merchant_accounts and merchant_documents. | P0 | Confirmed |
| MER-ONB-003 | Outlet Registration Details | Enter initial outlet address, contact and operating information. | Onboarding/outlet data; merchant_outlets and serviceability. | P0 | Confirmed |
| MER-ONB-004 | Document Submission | Upload and review required merchant/outlet documents (e.g. category-dependent GST, FSSAI and halal evidence). | POST /merchant/onboarding/documents; upload authorization/completion; merchant_documents. | P0 | Confirmed |
| MER-ONB-005 | Application Status & Resubmission | View Pending/Approved/Rejected status, rejection reason and permitted resubmission actions. | GET /merchant/onboarding/status; onboarding update/document endpoints. | P0 | Confirmed |
| MER-DASH-001 | Merchant Owner Dashboard | Show parent merchant overview, outlet summaries and pending operational items. | Authorized outlets, outlet dashboards, orders and settlements summary. | P0 | Proposed |
| MER-OUTLET-001 | Outlet Selector | Select an authorized outlet and make active outlet context explicit; Outlet Manager sees only assigned outlet. | GET /merchant/outlets; merchant_memberships. | P0 | Confirmed |
| MER-OUTLET-002 | Outlet Dashboard | Show selected outlet's orders, availability, catalogue/stock alerts and operating summary. | GET /merchant/outlets/{outletId}/dashboard. | P0 | Confirmed |
| MER-OUTLET-003 | Outlet Profile & Ordering Status | View/edit permitted outlet details and separately enable/disable ordering. Ordering toggle is not account suspension. | GET/PATCH /merchant/outlets/{outletId}; PATCH /merchant/outlets/{outletId}/ordering. | P0 | Confirmed |
| MER-MEMBER-001 | Outlet Manager List | Owner reviews outlet memberships and assigned outlet access. | GET /merchant/memberships; merchant_memberships. | P1 | Confirmed |
| MER-MEMBER-002 | Add / Edit Outlet Manager | Owner invites/creates, changes outlet assignment or deactivates a manager membership. | POST/PATCH/DELETE /merchant/memberships/{membershipId}. | P1 | Confirmed |
| MER-CAT-001 | Parent Product Catalogue | Owner manages canonical products belonging to the parent merchant, independent of outlet-specific listing/price/availability. | GET/POST /merchant/products; products and product_media. | P0 | Confirmed |
| MER-CAT-002 | Create / Edit Canonical Product | Owner enters canonical product name, description, category and media. Do not put outlet price/stock here. | POST/PATCH /merchant/products; product_categories, products, product_media, uploads. | P0 | Confirmed |
| MER-OUTPROD-001 | Outlet Product Listings | View products listed by the selected outlet and their outlet-specific price/availability. | GET /merchant/outlets/{outletId}/products; outlet_products. | P0 | Confirmed |
| MER-OUTPROD-002 | Add / Edit Outlet Listing | Link an owned canonical product to this outlet; set outlet price and permitted outlet-specific details/availability. | POST/PATCH/DELETE /merchant/outlets/{outletId}/products; composite merchant/outlet ownership. | P0 | Confirmed |
| MER-STOCK-001 | Outlet Inventory Management | View/update stock for outlet listings and review stock movement/availability. | PATCH /merchant/outlets/{outletId}/inventory/{outletProductId}; inventory_balances/movements/reservations. | P0 | Confirmed |
| MER-ORDER-001 | Incoming Orders Queue | Show new, awaiting response, preparing and ready-for-pickup orders for the selected outlet. Highlight the five-minute response deadline. | GET /merchant/outlets/{outletId}/orders; order events. | P0 | Confirmed |
| MER-ORDER-002 | Order Details & Actions | Review items, quantities, snapshots and fulfilment details; accept, reject with reason, mark Preparing/Ready or cancel only where permitted. | GET order; accept/reject/cancel/preparing/ready endpoints; order history. | P0 | Confirmed |
| MER-ORDER-003 | Fulfilment Proposal Composer | Select unavailable item/quantity changes and submit a proposal for customer approval. | POST /merchant/outlets/{outletId}/orders/{orderId}/fulfilment-proposals; proposal items. | P0 | Confirmed |
| MER-ORDER-004 | Order History | Search/view completed, rejected and cancelled outlet orders and their history. | GET outlet orders with filters; order_status_history. | P1 | Confirmed |
| MER-RETURN-001 | Return Requests Queue | View clothing return requests requiring merchant decision/receipt. | GET /merchant/outlets/{outletId}/returns; return_requests. | P1 | Confirmed |
| MER-RETURN-002 | Return Request Details & Decision | Review reason/evidence and approve or reject with reason; confirm receipt of an order returned by delivery partner where applicable. | Approve/reject return; POST /merchant/outlets/{outletId}/orders/{orderId}/return-received; return_evidence/history. | P1 | Confirmed |
| MER-SETTLE-001 | Settlement History | View outlet/merchant settlement periods, status and totals. | GET /merchant/outlets/{outletId}/settlements; merchant_settlements/lines. | P1 | Confirmed |
| MER-SETTLE-002 | Settlement Details | Review settlement line items, deductions, adjustments and payout reference. | Settlement detail and line data; financial ledger/adjustments. | P1 | Confirmed |
| MER-PAYOUT-001 | Merchant Payout Instruments | View masked verified payout destinations and add a new destination version for re-verification. | GET/POST /merchant/payout-instruments; merchant_payout_instruments. | P1 | Confirmed |
| MER-NOTIFY-001 | Merchant Notifications | View outlet-relevant order, return and operational notifications. | GET /merchant/outlets/{outletId}/notifications; notifications. | P1 | Confirmed |
| MER-SUPPORT-001 | Merchant Support Tickets | List/create merchant support tickets. | GET/POST /merchant/support/tickets. | P1 | Confirmed |
| MER-SUPPORT-002 | Merchant Support Ticket Details | Read/send messages and attachments; confirm resolution to close. | GET/POST messages; confirm-resolution; support_messages/attachments. | P1 | Confirmed |
| MER-ACCOUNT-001 | Merchant Account & Settings | View permitted owner/profile information, session and app settings. Outlet Managers see only permitted account information. | Merchant profile/onboarding data; auth/logout; membership scope. | P1 | Proposed |

**Merchant permission note:** owner-level canonical catalogue, merchant membership, payout and parent-account actions must be unavailable to Outlet Managers unless explicitly authorized by the API policy. Every outlet operation must carry an authorized selected outlet context. The app must not rely on hiding controls as its access-control mechanism.

# 3. Delivery Partner App

**Navigation model:** partner onboarding/approval, then an availability dashboard with a single authoritative active delivery. Assignment offers, active delivery, collection, transfer and return flows must always reflect backend state. Do not allow the partner to hold more than one active delivery.

| Screen ID | Screen | Purpose / main content and actions | Key data/API dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| DLV-AUTH-001 | Delivery Partner Sign-in | Authenticate partner and restore own account/availability context. | Delivery authentication/session APIs; login method remains to be finalized. | P0 | Confirmed |
| DLV-ONB-001 | Partner Registration | Start partner application and collect required personal/contact information. | POST/GET/PATCH /delivery/onboarding; delivery_partners. | P0 | Confirmed |
| DLV-ONB-002 | Partner Documents | Submit required identity/vehicle/bank or other approved onboarding evidence. | POST /delivery/onboarding/documents; upload authorization/completion; delivery_partner_documents. | P0 | Confirmed |
| DLV-ONB-003 | Approval Status & Profile | View pending/approved/rejected/suspended status, permitted profile fields and resubmission information. | GET /delivery/onboarding/status; GET/PATCH /delivery/profile. | P0 | Confirmed |
| DLV-HOME-001 | Partner Dashboard & Availability | Show online/offline status, active task, new offers, collection balance and operational alerts. | PATCH /delivery/availability; assignments, active task, collections, notifications. | P0 | Confirmed |
| DLV-OFFER-001 | Delivery Assignment Offer | Review offered delivery, pickup/drop summary, distance/earnings information where authorized, and accept/decline before expiry. | GET /delivery/assignments; accept/decline endpoints; assignment offer events. | P0 | Confirmed |
| DLV-TASK-001 | Active Delivery Details | Show accepted task, order/pickup/drop details, required actions and current status. | GET /delivery/tasks/{deliveryId}; assignment/delivery state. | P0 | Confirmed |
| DLV-TASK-002 | Route & Navigation | Display pickup/drop map and launch supported navigation; location sharing only while authorized/needed. | Delivery task, maps/routing provider, POST /delivery/location, location updates. | P0 | Confirmed |
| DLV-TASK-003 | Pickup Workflow | Record arrival at outlet and confirm pickup after required checks. | arrived-at-outlet and picked-up endpoints; delivery_events. | P0 | Confirmed |
| DLV-PAY-001 | Payment Collection | Show amount/method due and record COD/UPI collection outcome and permitted reference. UPI QR/payment-request presentation is conditional on provider/compliance approval; never treat a screenshot or partner assertion alone as proof. | POST /delivery/tasks/{deliveryId}/payment-collection; order_payments/payment_collections; approved UPI session integration when available. | P0 | To Validate |
| DLV-TASK-004 | Delivery OTP Verification | Enter customer-provided delivery OTP and submit for server-side verification; show success/failure without local validation. | POST /delivery/tasks/{deliveryId}/delivered; server-side OTP and delivery state. | P0 | Confirmed |
| DLV-EXC-001 | Customer Unavailable / Failed Attempt | Record failed delivery attempt and raise exception to Admin; show that Admin must contact customer and decide next action. | POST /delivery/tasks/{deliveryId}/delivery-attempt-failed; delivery_exception events. | P0 | Confirmed |
| DLV-RETURN-001 | Return-to-Outlet Journey | After Admin directs return, navigate to outlet, record return journey and show merchant receipt confirmation status. | POST /delivery/tasks/{deliveryId}/return-to-outlet; delivery.return.initiated/received events. | P0 | Confirmed |
| DLV-TRANSFER-001 | Delivery Transfer Inbox | List Admin-initiated transfer requests relevant to outgoing/incoming partner. | GET /delivery/transfers; delivery_transfers. | P1 | Confirmed |
| DLV-TRANSFER-002 | Transfer Details & Acceptance | Incoming partner reviews transfer and recorded outgoing-partner handover location, then accepts or declines if the contract permits. | Transfer detail; POST /delivery/transfers/{transferId}/accept. | P1 | Confirmed |
| DLV-TRANSFER-003 | Physical Handover Confirmation | Outgoing partner confirms handover at the recorded location; incoming partner confirms receipt there. | POST /delivery/transfers/{transferId}/handover and /received; transfer events. | P1 | Confirmed |
| DLV-HISTORY-001 | Delivery History | List completed/cancelled delivery tasks. | GET /delivery/history. | P1 | Confirmed |
| DLV-HISTORY-002 | Delivery History Details | View completed delivery details, timestamps and permitted compensation/adjustment information. | Delivery history detail; delivery_events and financial adjustments. | P1 | Proposed |
| DLV-EARN-001 | Earnings & Adjustments | View earnings, deductions and adjustments with clear period/line-item breakdown. | GET /delivery/earnings; financial accounts/journal lines/adjustments. | P1 | Confirmed |
| DLV-COLL-001 | Collection Balances | Show separate outstanding COD and UPI collection balances and supporting order/deposit breakdown. | GET /delivery/collections; payment_collections, partner_deposits/components. | P0 | Confirmed |
| DLV-DEPOSIT-001 | Submit Partner Deposit | Submit deposit reference/amount and method-specific COD/UPI components. | POST /delivery/deposits; partner_deposits and partner_deposit_components. | P0 | Confirmed |
| DLV-DEPOSIT-002 | Deposit History & Details | View submitted deposits and Admin verification state (Verified, Partially Verified, Disputed), including reasons. | GET /delivery/deposits; deposit_verification_events. | P1 | Confirmed |
| DLV-PAYOUT-001 | Payout History | View weekly payout statements and status. | GET /delivery/payouts. | P1 | Confirmed |
| DLV-PAYOUT-002 | Payout Details | View payout statement line items, adjustments and payment reference. | GET /delivery/payouts/{payoutId}. | P1 | Confirmed |
| DLV-PAYOUT-003 | Payout Instruments | View masked payout destination and add a new version subject to re-verification. | GET/POST /delivery/payout-instruments; partner_payout_instruments. | P1 | Confirmed |
| DLV-NOTIFY-001 | Partner Notifications | View assignment, transfer, deposit and payout notifications. | GET /delivery/notifications; mark read; push tokens. | P1 | Confirmed |
| DLV-SUPPORT-001 | Partner Support Tickets | List/create partner support tickets. | GET/POST /delivery/support/tickets. | P1 | Confirmed |
| DLV-SUPPORT-002 | Partner Support Ticket Details | Read/send messages and attachments; confirm resolution to close. | GET/POST messages; confirm-resolution; support_messages/attachments. | P1 | Confirmed |
| DLV-ACCOUNT-001 | Partner Profile & Settings | View permitted profile, account status, app preferences and logout. | GET/PATCH /delivery/profile; auth/session. | P1 | Proposed |

**Delivery Partner safety/authority note:** The active task screen must be the single source of task navigation within the app. No manual reassignment control is provided to the partner. A transfer is shown only after an Admin-controlled transfer record exists. Customer OTP verification, payment verification, delivery completion and compensation are server-authoritative.

# 4. Admin Web

**Platform:** responsive web application with desktop-first operational layouts. Admin access requires an active server-side Admin membership. Sensitive actions require reason/confirmation and are audited. This is not an Admin mobile app.

| Screen ID | Screen | Purpose / main content and actions | Key data/API dependencies | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| ADM-AUTH-001 | Admin Sign-in & Session Security | Authenticate authorized Admin; support stronger authentication/MFA when configured; handle session expiry/revocation. No public Admin self-registration. | Admin authentication; active admin_memberships; auth_sessions. | P0 | Confirmed |
| ADM-DASH-001 | Operations Dashboard | Show pending approvals, orders requiring intervention, failed assignments, tickets, refunds, deposits and operational alerts. | GET /admin/dashboard; operational event summaries. | P0 | Confirmed |
| ADM-MER-001 | Merchant Application Queue | Search/filter pending, rejected and approved merchant applications. | GET /admin/merchant-applications. | P0 | Confirmed |
| ADM-MER-002 | Merchant Application Review | Inspect business/outlet data and submitted documents; approve or reject with reason. | GET application detail; approve/reject; merchant_documents and uploads. | P0 | Confirmed |
| ADM-MER-003 | Merchant Directory | Search/list merchant accounts by category/status. | GET /admin/merchants. | P1 | Confirmed |
| ADM-MER-004 | Merchant Details & Account Actions | View merchant profile, outlets and status; perform permitted status/detail actions with reason/audit. | GET/PATCH /admin/merchants/{merchantId}; suspend/reactivate policy. | P1 | Confirmed |
| ADM-OUTLET-001 | Outlet Directory & Details | Search/view outlets under merchants and inspect outlet operational status. | Merchant/outlet records; authorized Admin detail queries. | P1 | Proposed |
| ADM-OUTLET-002 | Outlet Ordering Control | Enable/disable ordering for a selected outlet and review current status. Distinct from merchant account suspension. | PATCH /admin/outlets/{outletId}/ordering. | P0 | Confirmed |
| ADM-PARTNER-001 | Delivery Partner Application Queue | Search/filter partner applications awaiting review. | GET /admin/delivery-partner-applications. | P0 | Confirmed |
| ADM-PARTNER-002 | Delivery Partner Application Review | Inspect partner profile/documents; approve or reject with reason. | GET application detail; approve/reject; delivery_partner_documents. | P0 | Confirmed |
| ADM-PARTNER-003 | Delivery Partner Directory | Search/list partners by approval/availability/status. | GET /admin/delivery-partners. | P1 | Confirmed |
| ADM-PARTNER-004 | Delivery Partner Details & Account Actions | View profile, availability, active task, collections and status; suspend/reactivate with reason. | GET/PATCH /admin/delivery-partners/{partnerId}; suspend/reactivate; authorized delivery/collection data. | P1 | Confirmed |
| ADM-CUSTOMER-001 | Customer Directory | Search/list customers for permitted support/operational needs. | GET /admin/customers. | P1 | Confirmed |
| ADM-CUSTOMER-002 | Customer Details & Account Actions | View authorized profile/order summary; suspend/reactivate with reason where permitted. | GET /admin/customers/{customerId}; suspend/reactivate endpoints. | P1 | Confirmed |
| ADM-ORDER-001 | Order Search & Queue | Search/filter orders by status, outlet, merchant, customer, date and exception state. | GET /admin/orders. | P0 | Confirmed |
| ADM-ORDER-002 | Order Details & Event History | Inspect order snapshots, payment, fulfilment proposals, delivery, status history and support links. | GET /admin/orders/{orderId}; orders/order_items/history, payment and delivery data. | P0 | Confirmed |
| ADM-ORDER-003 | Exceptional Order Intervention | Cancel or correct order status only for a genuine operational reason; capture reason and explicit confirmation. This is an action panel within order details, not a separate page. | POST cancel/correct-status; Admin audit log. | P0 | Confirmed |
| ADM-DELIVERY-001 | Live Delivery & Assignment Monitor | Monitor active deliveries, assignment state, partner location where authorized, failed assignments and exceptions. | GET /admin/deliveries; delivery_assignments/events/location updates. | P0 | Confirmed |
| ADM-DELIVERY-002 | Delivery Details & Intervention | Inspect a delivery, intervene with reason and see current/previous partner assignment. | Delivery detail; POST /admin/deliveries/{deliveryId}/intervene. | P0 | Confirmed |
| ADM-DELIVERY-003 | Customer Contact & Unavailable Decision | Record manual customer contact attempt; show five-minute response window; after it expires, record resume or cancel/return-to-merchant decision. | POST customer-contact-attempts; POST customer-unavailable/decision; delivery_events. | P0 | Confirmed |
| ADM-DELIVERY-004 | Delivery Transfer Management | Initiate Admin-controlled transfer, select eligible incoming partner, record outgoing partner's current handover location and monitor accept/handover/receipt. | POST /admin/deliveries/{deliveryId}/transfers; delivery_transfers and transfer events. | P1 | Confirmed |
| ADM-REFUND-001 | Refund Review Queue | Search/filter refund cases by status, order, reason and responsible party. | GET /admin/refunds; refund_cases. | P1 | Confirmed |
| ADM-REFUND-002 | Refund Case Review & Processing | Review evidence/destination/amount; approve or reject with reason; record actual provider/manual completion separately. | GET refund detail; approve/reject/record-completion; refund_destinations, transactions and ledger. | P1 | Confirmed |
| ADM-RETURN-001 | Clothing Return Monitor | Monitor return requests, merchant decisions, attempt count and overdue/exception cases. | GET /admin/returns; return_requests/items/evidence/status_history. | P1 | Confirmed |
| ADM-DEPOSIT-001 | Partner Deposit Queue | List/filter submitted partner deposits and separate COD/UPI components. | GET /admin/partner-deposits; partner_deposits/components. | P0 | Confirmed |
| ADM-DEPOSIT-002 | Deposit Verification & Dispute Resolution | Verify, partially verify or dispute deposit; resolve dispute with reason/outcome/adjustment. | POST verify; POST resolve-dispute; deposit_verification_events and financial_adjustments. | P0 | Confirmed |
| ADM-SETTLE-001 | Merchant Settlement Queue | Review merchant settlement periods/status and pending payment records. | GET /admin/settlements; merchant_settlements/lines. | P1 | Confirmed |
| ADM-SETTLE-002 | Merchant Settlement Details & Payment Record | Inspect statement/deductions and record manual merchant payment/reference. | Settlement detail; POST /admin/settlements/{settlementId}/record-payment. | P1 | Confirmed |
| ADM-PAYOUT-001 | Partner Payout Queue | Review partner payout statements and status. | GET /admin/partner-payouts. | P1 | Confirmed |
| ADM-PAYOUT-002 | Partner Payout Details & Payment Record | Inspect payout lines/adjustments and record manual payment/reference. | GET payout detail; POST /admin/partner-payouts/{payoutId}/record-payment. | P1 | Confirmed |
| ADM-SERVICE-001 | Service Area List & Map | View/search configured service areas and their enabled state. | GET /admin/service-areas; service_areas. | P0 | Confirmed |
| ADM-SERVICE-002 | Create / Edit Service Area | Create service area and update permitted boundaries/configuration; enable/disable. | GET/POST /admin/service-areas; PATCH /admin/service-areas/{id}. | P0 | Confirmed |
| ADM-SUPPORT-001 | Support Ticket Queue | Search/filter tickets by category, status, actor, order and age. | GET /admin/support/tickets; support_tickets. | P0 | Confirmed |
| ADM-SUPPORT-002 | Support Ticket Details & Conversation | Read/respond, attach evidence, assign/update permitted status and mark Resolved. Admin must not close; customer confirms closure. | GET ticket/messages; POST messages; PATCH ticket; support history. | P0 | Confirmed |
| ADM-USER-001 | User Account Lookup & Suspension | Locate a user and perform permitted suspend/reactivate action with reason and audit. | GET /admin/customers and user records; POST /admin/users/{userId}/suspend/reactivate. | P1 | Confirmed |
| ADM-AUDIT-001 | Admin Audit Log | Search Admin action history with actor, target, action, reason, timestamp and request reference. | GET /admin/audit-logs; admin_audit_logs. | P1 | Confirmed |
| ADM-SETTINGS-001 | Platform Operational Settings | View/update only approved operational settings; clearly distinguish configuration from unresolved business rules. | GET/PATCH /admin/platform-settings; platform_settings and audit log. | P1 | Confirmed |

**Admin scope note:** The API design does not currently define an Admin announcement composer or a full Admin user/role-management console. Those are not added as confirmed screens. Dashboard alerts are included in ADM-DASH-001. Any future Admin role-management or announcement feature requires an explicit API/security design addition.

---

# 5. Shared UI components and patterns

Track reusable components separately from screens. Components should be shared only where platform behaviour is genuinely common; mobile-native and web UI primitives remain separate.

### Shared concepts / mobile primitives

- App header, page title, navigation bar and selected outlet/address context.
- Search input, category selector, filter/sort controls.
- Outlet card, product card, product media gallery and product choice controls.
- Price, tax/charge and order summary breakdown.
- Cart item, quantity selector and unavailable-item message.
- Address card, map pin selector and serviceability result.
- OTP input, form field, validation message and upload control.
- Primary/secondary/destructive action, confirmation dialog and bottom sheet.
- Order status badge, order timeline and delivery progress.
- Assignment offer card, map/location view and delivery action footer.
- Payment/collection status, COD/UPI amount display and deposit breakdown.
- Support ticket row, conversation/message item and attachment preview.
- Notification item, loading skeleton, empty state, error/retry state and offline banner.

### Admin Web primitives

- Data table with pagination, sorting, filters and saved search where required.
- Detail side panel, status/action toolbar and audit timeline.
- Document/evidence preview with private signed access.
- Map with active delivery pins and selected delivery detail.
- Financial amount breakdown, reconciliation table and payment-reference form.
- Confirmation/reason dialog for sensitive actions.
- Responsive navigation/sidebar, permission-aware navigation and session-expiry handling.

Do not share web components directly with React Native. Reuse design tokens and platform-neutral validation/contracts where stable.

# 6. Cross-screen states and behaviour

Assess these states on every applicable screen. They are not separate inventory screens unless a distinct navigable workflow is needed.

1. Initial loading, refresh and pagination.
2. Empty state with a relevant next action.
3. API/network error, retry and request timeout.
4. Offline state and reconnect/resynchronization.
5. Session expiry, logout and interrupted authentication.
6. Permission denied (location, camera, notifications) and permission unavailable.
7. Service unavailable, outlet closed or ordering disabled.
8. Product unavailable, stock conflict, price changed and cart reconciliation conflict.
9. Quote expired, quote changed, order submission pending/unknown or idempotent retry.
10. Order transition conflict or action no longer permitted.
11. Assignment offer expired/declined, no partner found and active-delivery conflict.
12. Location unavailable/stale and map provider failure.
13. OTP incorrect, expired, exhausted attempts and resend cooldown.
14. Payment pending, failed, unverified, reversed or disputed; never present an unverified collection as successful.
15. Upload progress, upload failure, unsupported file and scan/review pending.
16. Refund pending/rejected/completed; return attempt limit/window expired.
17. Deposit pending/partially verified/disputed and balance reconciliation.
18. Unauthorized resource, wrong merchant/outlet scope and suspended account.
19. Real-time event duplicate/out-of-order/reconnect; refetch REST state after reconnect.
20. Admin action requires reason, confirmation, permission or fresh data.

# 7. Navigation and key user journeys

### Customer

1. App launch → choose/confirm delivery location → home → category/outlet → storefront → product details.
2. Product → add to cart → cart → checkout quote → phone OTP → required customer details → explicit cart choice if guest and account carts both exist → place order → order result.
3. Orders → order details → live tracking → payment details → delivery completion.
4. Order details → review fulfilment proposal → accept/reject → updated order details.
5. Eligible clothing order → return request → return status.
6. Food/meat issue → evidence submission → refund case/destination where required.
7. Support tickets → ticket details/messages → customer confirms resolution or reopens while permitted.

### Merchant

1. Sign-in → onboarding → business/outlet details → documents → application status.
2. Approved owner → merchant dashboard → outlet selector → outlet dashboard.
3. Owner → canonical product catalogue → create/edit product → outlet listing → set outlet price/availability → inventory.
4. Outlet Manager → assigned outlet dashboard → incoming order queue → order details → accept/reject/propose changes → prepare → ready for pickup.
5. Outlet → return queue → review evidence → approve/reject → confirm receipt when partner returns an order.
6. Owner/authorized user → settlement history/details → payout destination.

### Delivery Partner

1. Sign-in → onboarding/profile/documents → approval status → dashboard.
2. Online → assignment offer → accept/decline → active delivery → navigate to outlet → pickup.
3. Active delivery → collection state (when applicable) → navigate to customer → OTP verification → delivery completion.
4. Customer unavailable → failed attempt → wait for Admin decision → return to outlet → merchant receipt.
5. Admin transfer → transfer inbox → accept → reach recorded handover location → handover/receipt confirmation.
6. Dashboard → collection balances → deposit submission → deposit history/verification.
7. Earnings → payout history/details → payout instrument.

### Admin Web

1. Sign-in → operations dashboard → approvals, order exceptions, delivery exceptions, refunds, deposits and support queues.
2. Merchant/partner application queue → application review → approve/reject with reason.
3. Order search → order detail/history → permitted exceptional intervention.
4. Live delivery monitor → delivery detail → manual customer contact → five-minute response window → resume or return decision.
5. Delivery detail → initiate transfer → incoming partner acceptance → handover and receipt monitoring.
6. Refund queue → review evidence/destination → approve/reject → record actual completion.
7. Deposit queue → verify/partially verify/dispute → resolve dispute.
8. Settlement/payout queue → statement detail → record manual payment/reference.
9. Service areas/outlet ordering → operational configuration.
10. Support queue → ticket conversation → respond/mark Resolved; customer alone confirms closure.
11. Audit log → review sensitive Admin actions.

# 8. Design and implementation conventions

- Screen IDs are permanent identifiers. Never recycle a removed screen ID.
- Prefixes: CUS (Customer), MER (Merchant), DLV (Delivery Partner), ADM (Admin Web).
- Keep the screen name stable; use a new ID only for a genuinely new navigable screen.
- Modals, sheets, confirmation dialogs, tab contents and inline action panels belong to their parent screen unless they have independent navigation/state complexity.
- Loading, empty, error and permission states belong to the relevant screen's state specification, not separate screen IDs.
- The API and database design remain authoritative for endpoint names, ownership, constraints, state transitions and financial data. This inventory must not create a conflicting business rule.
- All money, stock, delivery eligibility, payment/collection verification, refund, settlement and payout values are backend-authoritative.
- Customer, merchant, outlet, partner and Admin resource access must be enforced by the backend. UI visibility is not authorization.
- Use accessible labels, focus order, keyboard handling, touch targets, contrast and text scaling. Admin Web must support practical desktop data density and responsive fallback.
- Keep English as the initial product language and support the approved light/dark theme direction.
- Do not use living-creature imagery in the UI/visual design.
- Screens must define success, loading, empty, error, offline and retry states where applicable.
- Screen-level acceptance criteria and analytics events are added in the UI/UX specification, not invented here.

# 9. Coverage and explicit design dependencies

| Design area / backend capability | Screen coverage |
| --- | --- |
| Identity, OTP, sessions and Admin membership | CUS-AUTH-001/002, MER-AUTH-001, DLV-AUTH-001, ADM-AUTH-001 |
| Customer profile and addresses | CUS-PROFILE-001, CUS-LOC-002, CUS-ADDRESS-001 |
| Service areas, nearby outlets and category catalogue | CUS-LOC-001/002, CUS-HOME-001, CUS-CAT-001, CUS-OUTLET-001, ADM-SERVICE-001/002 |
| Parent merchant, outlets and memberships | MER-OUTLET-001/002/003, MER-MEMBER-001/002, ADM-MER-003/004, ADM-OUTLET-001/002 |
| Products, outlet listings and inventory | CUS-STORE-001, CUS-PRODUCT-001, MER-CAT-001/002, MER-OUTPROD-001/002, MER-STOCK-001 |
| Guest/authenticated cart and checkout quote | CUS-CART-001/002, CUS-CHECK-001 |
| Orders and fulfilment proposals | CUS-ORDER-001/002/003, MER-ORDER-001/002/003, ADM-ORDER-001/002/003 |
| Delivery assignment, transfer, tracking and exceptions | CUS-TRACK-001, DLV-OFFER-001, DLV-TASK-001–004, DLV-EXC-001, DLV-RETURN-001, DLV-TRANSFER-001–003, ADM-DELIVERY-001–004 |
| COD/UPI collections and deposits | CUS-PAY-001, DLV-PAY-001, DLV-COLL-001, DLV-DEPOSIT-001/002, ADM-DEPOSIT-001/002 |
| Refunds, clothing returns and payout destinations | CUS-ISSUE-001, CUS-RETURN-001/002, CUS-REFUND-001, MER-RETURN-001/002, ADM-REFUND-001/002, ADM-RETURN-001 |
| Financial ledger, merchant settlements and partner payouts | MER-SETTLE-001/002, MER-PAYOUT-001, DLV-EARN-001, DLV-PAYOUT-001–003, ADM-SETTLE-001/002, ADM-PAYOUT-001/002 |
| Support tickets, messages and attachments | CUS-SUPPORT-001/002, MER-SUPPORT-001/002, DLV-SUPPORT-001/002, ADM-SUPPORT-001/002 |
| Notifications, outbox and audit | CUS-NOTIFY-001, MER-NOTIFY-001, DLV-NOTIFY-001, ADM-DASH-001, ADM-AUDIT-001 |

### Dependencies that remain unresolved in the design documents

These do not prevent inventorying the screens, but they must be resolved before the affected visual/interaction contract or production workflow is approved:

1. **UPI collection:** DLV-PAY-001 is marked To Validate. The Lahm-issued QR/payment-request direction is represented, but the provider, verification, settlement and deposit operating model is not approved for production.
2. **Product customization:** CUS-PRODUCT-001 and MER-CAT/OUTPROD screens need the final option-group/variant/add-on rules, allowed selections, outlet overrides and server-side pricing contract.
3. **Commercial and financial formulas:** merchant commission, delivery fee, partner earnings, taxes, refund responsibility and settlement calculations must not be invented in screen copy or UI calculations.
4. **Timeouts and delivery assignment:** merchant response is five minutes; customer-unavailable Admin response is five minutes. Exact partial-fulfilment timeout, offer expiry and 5/7/10 km expansion timing remain configurable/unresolved.
5. **Providers and operational limits:** OTP/SMS, maps/routing, push, storage, payment, upload limits/scanning, monitoring and quantitative service targets remain implementation decisions.
6. **Authentication details:** merchant, partner and Admin login identifier/MFA/session lifetime details remain to be finalized. The screens represent the required sign-in and security states without assuming a provider.

### API detail contracts to close before UX/API freeze

The screen list exposes several detail/review views for which the current API catalogue lists a collection endpoint or action but does not explicitly list a corresponding detail/read endpoint. Do not silently assume those routes exist. Confirm that the collection response includes the full detail/evidence required; otherwise add the appropriate authorized GET-by-ID contract for:

- Merchant application review and delivery-partner application review.
- Admin delivery detail/intervention view.
- Refund case detail and clothing return detail (including evidence and status history).
- Partner deposit detail and merchant settlement detail where the list response is not sufficient.
- Merchant return detail and customer return/refund status retrieval.
- Admin support ticket detail/message history read.
- Delivery transfer detail and delivery history detail if the list response is not sufficient.

The screen inventory records the required user experience; the API document must remain the source of truth for whether a dedicated read endpoint is needed.

### Not added as separate screens

- Separate loading/empty/error pages for every feature.
- A dedicated page for every confirmation dialog or destructive action.
- An Admin announcement composer or Admin role-management console; these are not specified by the current API design.
- A partner-controlled reassignment screen; accepted delivery transfer is Admin-controlled.
- A customer phone-number edit screen; the verified number is immutable in the initial release.
- Physical return screens for food/meat; those issues use evidence/refund workflow.
- A separate UI for automatic settlement calculations; financial values and posting remain backend-owned.

# 10. Screen count and design readiness

| Application | Inventory count | P0 | P1 | P2 |
| --- | --- | --- | --- | --- |
| Customer App | 32 | 21 | 11 | 0 |
| Merchant App | 30 | 18 | 12 | 0 |
| Delivery Partner App | 29 | 15 | 14 | 0 |
| Admin Web | 37 | 19 | 18 | 0 |
| **Total** | **128** | **73** | **55** | **0** |

Counts include only independently navigable screens. Inline dialogs, tabs, state variants and action panels are not counted separately. Priorities should be revisited only if the approved launch scope changes.

**Design readiness:** The product-wide screen inventory is now populated across all four applications and mapped to the architecture, database domains and API workflows. It is ready to be used as the input for screen-by-screen UX specification and wireframing. It does not mean the visual designs are approved or that unresolved provider/business dependencies are finalized.

## 11. Change log

| Date | Change | Notes |
| --- | --- | --- |
| 2026-12-04 | Initial document created | Established the master inventory structure and preliminary screen groups. |
| 2026-12-05 | Product-wide inventory completed | Rebuilt all four app inventories from the reviewed Mobile Application Architecture, Database Design and API & Integration Design; added stable IDs, priorities, API/data dependencies, journeys, coverage mapping and unresolved design dependencies. |