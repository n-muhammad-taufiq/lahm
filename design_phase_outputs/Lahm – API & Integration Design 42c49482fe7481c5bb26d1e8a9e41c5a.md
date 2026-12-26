# Lahm – API & Integration Design

This document defines the API and integration contract baseline for Lahm's four applications: Customer App, Merchant App, Delivery Partner App and Admin Web.

**Status:** Reviewed logical API contract baseline — pending user approval; not a generated OpenAPI specification.

It is a production-oriented design document based on the already agreed requirements, Mobile Application Architecture Design and Database Design. It is a logical API contract, not an implementation or generated OpenAPI specification. Endpoint names and payload examples may be refined after the existing codebase is assessed.

**Existing technology context:** React Native + Expo mobile applications, NestJS backend, PostgreSQL + TypeORM, TanStack Query and Zustand. The recommended initial backend shape is a modular monolith with versioned REST APIs. Redis, a queue, WebSockets and external providers are integration recommendations, not confirmed infrastructure choices.

**Scope boundary:** This document covers API conventions, authentication, authorisation, endpoint groups, business workflows, real-time events, external integrations, reliability, security and operational requirements. Database table definitions remain in the separate Database Design document.

## 1. Decision status and design principles

Use these labels throughout this document:

- **Confirmed:** Explicitly established in Lahm requirements.
- **Recommended:** Technical design recommendation; review before implementation.
- **Proposed:** Candidate solution that requires approval.
- **Unresolved:** Business or provider decision is still open.
- **Deferred:** Outside the initial launch scope.
- **Superseded:** Historical decision that must not be implemented.

Principles:

1. The backend is authoritative for identity, permissions, outlet scope, product availability, stock, pricing, order state, delivery assignment, payment state, refunds, deposits, settlements and partner earnings.
2. All mobile and web clients use the same business APIs. Clients must not independently calculate authoritative totals or advance workflow states.
3. Use resource-oriented REST APIs over HTTPS with JSON request/response bodies. Use real-time channels only for timely updates; REST remains the source for fetching current state.
4. Start with one versioned API and a modular NestJS monolith. Do not split into microservices solely to create separate app APIs.
5. Validate every state transition on the server and record actor, timestamp, reason and resulting state.
6. Critical write operations must be transaction-safe and idempotent where retries could duplicate business effects.
7. Scope every query by authenticated identity, merchant, selected outlet, assigned delivery or Admin permission. Never trust a client-supplied owner or tenant ID.
8. Use explicit DTOs and response schemas. Do not expose TypeORM entities directly.
9. Keep sensitive data and internal financial calculations out of role-inappropriate responses.
10. Publish an OpenAPI specification from the NestJS API and use it as the contract for client integration and testing.

## 2. API architecture and conventions

### 2.1 API base path and versioning

**Recommended:**

- Production base path: `/api/v1`.
- All endpoints use HTTPS.
- JSON is the default content type: `application/json`.
- Use ISO 8601 timestamps with timezone offsets in responses; persist timestamps as UTC.
- Use UUIDs for public resource identifiers.
- Use plural resource names and predictable HTTP methods.
- Do not put secrets, OTP values or personal data in URL query strings.
- Breaking contract changes require a new API version. Additive optional fields may be introduced within v1 with compatibility tests.

Example resource paths:

- `/api/v1/customer/orders`
- `/api/v1/merchant/orders`
- `/api/v1/delivery/assignments`
- `/api/v1/admin/orders`

These role prefixes are logical API boundaries, not separate backend services.

### 2.2 HTTP method and status conventions

| Method | Intended use |
| --- | --- |
| GET | Read a resource or collection; no business side effects |
| POST | Create a resource or execute a named business command |
| PATCH | Update permitted mutable fields |
| PUT | Replace a resource only when full replacement semantics are appropriate |
| DELETE | Remove disposable user-managed data where deletion is permitted |

Common HTTP statuses:

- `200 OK`: successful read or update.
- `201 Created`: resource created.
- `202 Accepted`: asynchronous work accepted but not yet completed.
- `204 No Content`: successful operation with no response body.
- `400 Bad Request`: malformed request or invalid field format.
- `401 Unauthorized`: missing, invalid or expired authentication.
- `403 Forbidden`: authenticated actor lacks permission.
- `404 Not Found`: resource does not exist or is not visible to the actor.
- `409 Conflict`: state conflict, stale version, duplicate operation or inventory conflict.
- `422 Unprocessable Entity`: structurally valid request that violates a business rule.
- `429 Too Many Requests`: rate limit exceeded.
- `500 Internal Server Error`: unexpected server failure.
- `503 Service Unavailable`: temporarily unavailable dependency or maintenance restriction.

Do not return a success status when an asynchronous provider action is merely queued. Return a stable operation/resource ID and expose its status.

### 2.3 Standard response envelope

**Recommended:** Use a consistent envelope for collection and object responses, while allowing `204` for commands that genuinely need no body.

Success example:

```json
{
  "data": {
    "id": "uuid",
    "status": "READY_FOR_PICKUP"
  },
  "meta": {
    "requestId": "uuid"
  }
}
```

Collection example:

```json
{
  "data": [],
  "meta": {
    "requestId": "uuid",
    "pagination": {
      "nextCursor": null,
      "hasMore": false
    }
  }
}
```

Error example:

```json
{
  "error": {
    "code": "ORDER_STATE_CONFLICT",
    "message": "This order can no longer be cancelled by the customer.",
    "details": [],
    "requestId": "uuid"
  }
}
```

Rules:

- `code` is a stable machine-readable value; clients must not branch on message text.
- `message` is safe for display or mapping to a localized client message.
- `details` may contain field-level validation errors, but never secrets or sensitive internal data.
- Include a request/correlation ID on every response.
- Do not expose stack traces, SQL, provider credentials or internal service topology.

### 2.4 Pagination, filtering and sorting

**Recommended:** Cursor pagination for potentially large or frequently changing collections (orders, notifications, ledger/settlement history and support messages). Offset pagination may be used for small Admin reference lists.

- Use a stable cursor based on an indexed sort key, normally `createdAt` plus `id`.
- Enforce a server-side maximum page size (recommended default 20, maximum 100).
- Whitelist sortable and filterable fields; never interpolate arbitrary client sort expressions into SQL.
- Return `nextCursor` and `hasMore`.
- Apply authorization and ownership filters before pagination.
- Do not assume that page offsets remain stable while new orders arrive.

## 3. Authentication and session management

### 3.1 Customer authentication

**Confirmed:** Customers may browse and maintain a guest cart without signing in. Checkout requires phone verification by OTP and the customer's full name.

Recommended flow:

1. Guest browses and maintains a local cart.
2. Customer requests an OTP for a phone number.
3. Backend applies resend, attempt, expiry and abuse controls, then sends the OTP through the configured SMS provider.
4. Customer submits OTP.
5. Backend verifies the challenge, creates or identifies the customer account, and issues an authenticated session.
6. Customer submits required profile details if not already present. The verified mobile number is the account identity and cannot be changed on an existing account in the initial release.
7. If an authenticated cart already exists, the API must return a reconciliation state that lets the customer explicitly choose which cart to keep. Do not merge the guest and authenticated carts automatically. Explain that the unselected cart will be cleared only after the customer confirms the choice. If the choice is interrupted or the request fails, preserve both carts and allow the customer to resume.
8. After the customer confirms the choice, the backend validates the selected cart's outlet, products, quantities, current prices and availability and returns the authoritative cart. Guest cart data must never overwrite an existing authenticated cart without the explicit customer choice.

Candidate endpoints:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/auth/otp/request` | Request a login/checkout OTP |
| POST | `/auth/otp/verify` | Verify OTP and issue session |
| POST | `/auth/refresh` | Rotate/refresh session credentials |
| POST | `/auth/logout` | Revoke current session |
| GET | `/auth/me` | Return current identity and role context |

OTP requirements:

- OTP is valid for 5 minutes, single-use and never stored or logged in plaintext.
- Enforce a 30-second resend cooldown and a maximum of 5 OTP requests for the same phone number within a 15-minute window. Apply the request cap across any rolling 15-minute window.
- Permit at most 5 incorrect verification attempts for an issued OTP; after the fifth incorrect attempt, that OTP is unusable.
- Issuing a new OTP immediately invalidates the previously issued OTP for the same phone/purpose.
- Enforce additional per-phone, per-IP/device and abuse-based rate limits.
- Do not reveal whether a phone number belongs to an existing account before successful verification.
- Session tokens must be revocable; refresh tokens should be rotated and stored hashed server-side.
- Access-token lifetime and refresh-token lifetime are configuration decisions to be finalized during security implementation.

### 3.2 Merchant and delivery partner authentication

Merchant owners, outlet managers and delivery partners authenticate through verified accounts. Their onboarding/approval state controls access to operational APIs.

- Pending or rejected accounts may access only permitted onboarding/status endpoints.
- Suspended accounts cannot perform operational actions.
- An approved merchant owner can access their merchant account and permitted outlets.
- An Outlet Manager can access only the assigned outlet.
- A delivery partner can access only their own profile and assigned/accepted delivery work.
- The exact login identifier and OTP/password policy for merchant, partner and Admin accounts remains to be confirmed.

### 3.3 Admin authentication

**Recommended:** Separate Admin authentication policy with stronger controls than customer authentication, including MFA where supported, short session lifetimes, revocation and security event logging. Admin account creation and recovery must not be exposed as public self-registration.

## 4. Authorisation and data isolation

Authorisation must be enforced in NestJS guards/policies and in resource queries. Hiding a button in the client is not access control.

| Actor | API access boundary |
| --- | --- |
| Guest | Public catalogue, serviceability and guest cart-compatible read APIs |
| Customer | Own profile, addresses, cart, orders, payments, returns, support and notifications |
| Merchant Owner | Own merchant account and its outlets, subject to approval/status |
| Outlet Manager | Assigned outlet only; no access to another outlet's orders, stock or income |
| Delivery Partner | Own profile, availability and assigned delivery tasks; no other partner's tasks or internal merchant financials |
| Admin | Initial unrestricted Admin account; all Admin actions still require audit and sensitive-action confirmation |

Rules:

- Derive user identity from the validated session, never from a client-provided `userId`.
- Derive merchant membership and outlet permissions from server-side membership records.
- Require an explicit selected outlet context for outlet-scoped merchant operations. Validate that the user is allowed to manage that outlet on every request.
- Product records are owned by the parent merchant; outlet product listings may only link products owned by the same merchant as the selected outlet. Owners may manage the parent merchant's catalogue, while Outlet Managers are restricted to permitted operations for their assigned outlet.
- Do not treat a client-supplied `outletId` as proof of access.
- Delivery assignment access is checked against the authenticated partner and assignment state.
- Customer order access is checked against the owning customer.
- Admin access requires an active server-side Admin membership/role. Admin overrides require an Admin policy check, a reason where required, and an audit record.
- Return 404 rather than disclose the existence of inaccessible private resources where appropriate.

## 5. Endpoint catalogue by application/domain

The following is a logical endpoint inventory. Exact payload schemas and final route names are to be generated in the OpenAPI contract before implementation.

### 5.1 Public discovery and serviceability

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/service-areas/check` | Check whether a delivery address/coordinate is in an enabled service area |
| GET | `/outlets/nearby` | List eligible outlets for a location/category |
| GET | `/outlets/{outletId}` | Outlet details and current ordering availability |
| GET | `/catalog/categories` | List enabled categories |
| GET | `/outlets/{outletId}/products` | Browse outlet-specific products |
| GET | `/products/{productId}` | Product details where public visibility permits |
| POST | `/uploads/authorizations` | Request a scoped, short-lived upload authorization for an allowed file category/resource |
| POST | `/uploads/{uploadId}/complete` | Confirm upload completion so the backend can verify metadata/scan and link the asset |

Discovery must remain available when no merchant is open or service is unavailable. Responses should distinguish browsing availability from ordering eligibility. Do not imply that an outlet can accept an order unless the backend confirms its current status and serviceability.

### 5.2 Customer APIs

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET/PATCH | `/customer/profile` | Read/update permitted customer profile fields; verified mobile number is not editable in the initial release |
| GET/POST | `/customer/addresses` | List/create addresses |
| PATCH/DELETE | `/customer/addresses/{addressId}` | Update/remove permitted address |
| GET | `/customer/cart` | Fetch server cart |
| POST | `/customer/cart/reconcile` | Start or complete explicit guest/account cart reconciliation; require the customer's keep-choice when both carts exist |
| POST | `/customer/cart/items` | Add an item |
| PATCH/DELETE | `/customer/cart/items/{itemId}` | Change quantity/remove item |
| POST | `/customer/cart/validate` | Revalidate current cart and pricing |
| POST | `/customer/checkout/quote` | Calculate current checkout quote |
| POST | `/customer/orders` | Place order from validated cart/quote |
| GET | `/customer/orders` | List own orders |
| GET | `/customer/orders/{orderId}` | Order details and timeline |
| POST | `/customer/orders/{orderId}/cancel` | Request cancellation while customer cancellation is permitted |
| POST | `/customer/orders/{orderId}/fulfilment-response` | Accept/reject merchant partial-fulfilment proposal |
| GET | `/customer/orders/{orderId}/payment` | Read payment state and permitted instructions |
| POST | `/customer/orders/{orderId}/returns` | Submit eligible clothing return request |
| POST | `/customer/returns/{returnId}/cancel` | Cancel the customer's return request where cancellation is still permitted |
| POST | `/customer/orders/{orderId}/refund-evidence` | Submit evidence for eligible food/meat issue |
| POST | `/customer/refund-destinations` | Add a new protected bank-account or UPI refund-destination version when required; do not overwrite a destination already referenced by a refund |
| GET | `/customer/refund-destinations` | List the customer's masked saved refund destinations |
| GET/POST | `/customer/support/tickets` | List/create support tickets |
| GET/POST | `/customer/support/tickets/{ticketId}/messages` | Read/send ticket messages |
| POST | `/customer/support/tickets/{ticketId}/confirm-resolution` | Confirm resolved ticket and close it |
| POST | `/customer/support/tickets/{ticketId}/reopen` | Reopen a Resolved ticket with reason |
| GET | `/customer/notifications` | List notifications |
| POST | `/customer/notifications/{notificationId}/read` | Mark notification read |

Customer cancellation is allowed only before merchant acceptance. After acceptance, the customer cannot directly cancel under the current initial-release rule. The API must reject invalid attempts with a stable business error.

### 5.3 Merchant APIs

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/merchant/onboarding` | Submit merchant registration |
| GET/PATCH | `/merchant/onboarding` | Read/update permitted onboarding details |
| POST | `/merchant/onboarding/documents` | Upload/submit required evidence |
| GET | `/merchant/onboarding/status` | Read approval/rejection status |
| GET | `/merchant/outlets` | List authorised outlets |
| GET/POST | `/merchant/memberships` | List/invite or create outlet-manager memberships where the owner is authorised |
| PATCH/DELETE | `/merchant/memberships/{membershipId}` | Update or deactivate an outlet-manager membership |
| POST | `/merchant/outlets` | Create outlet where permitted |
| GET/PATCH | `/merchant/outlets/{outletId}` | Read/update outlet details |
| GET | `/merchant/outlets/{outletId}/dashboard` | Outlet-scoped operational summary |
| GET | `/merchant/products` | List the parent merchant's canonical product catalogue; owner-scoped |
| POST | `/merchant/products` | Create a canonical product under the parent merchant; owner-only |
| GET/POST | `/merchant/outlets/{outletId}/products` | List outlet listings / create an outlet listing that references a product owned by the same parent merchant |
| PATCH | `/merchant/products/{productId}` | Update canonical product details; owner-only and parent-merchant scoped |
| PATCH | `/merchant/outlets/{outletId}/products/{outletProductId}` | Update listing-level details/availability for a listing owned by the selected outlet; variant prices are managed on outlet product variants |
| DELETE | `/merchant/products/{productId}` | Deactivate a canonical product where no historical constraint prevents it; owner-only |
| DELETE | `/merchant/outlets/{outletId}/products/{outletProductId}` | Remove/deactivate only the selected outlet's listing; preserve historical order references |
| POST | `/merchant/outlets/{outletId}/inventory/{outletProductVariantId}/adjustments` | Record an idempotent stock receipt/manual adjustment for the exact outlet variant |
| GET | `/merchant/outlets/{outletId}/orders` | List outlet orders |
| GET | `/merchant/outlets/{outletId}/orders/{orderId}` | Read order |
| POST | `/merchant/outlets/{outletId}/orders/{orderId}/accept` | Accept order |
| POST | `/merchant/outlets/{outletId}/orders/{orderId}/reject` | Reject order with reason |
| POST | `/merchant/outlets/{outletId}/orders/{orderId}/cancel` | Merchant cancellation with reason |
| POST | `/merchant/outlets/{outletId}/orders/{orderId}/preparing` | Mark Preparing |
| POST | `/merchant/outlets/{outletId}/orders/{orderId}/ready` | Mark Ready for Pickup |
| POST | `/merchant/outlets/{outletId}/orders/{orderId}/fulfilment-proposals` | Propose unavailable item/quantity changes |
| GET | `/merchant/outlets/{outletId}/returns` | List eligible clothing return requests for the outlet |
| POST | `/merchant/outlets/{outletId}/returns/{returnId}/approve` | Approve an eligible return |
| POST | `/merchant/outlets/{outletId}/returns/{returnId}/reject` | Reject a return with reason |
| POST | `/merchant/outlets/{outletId}/orders/{orderId}/return-received` | Merchant confirms receipt of an order returned by the delivery partner |
| GET | `/merchant/outlets/{outletId}/settlements` | View outlet settlement history/details |
| GET | `/merchant/payout-instruments` | Read masked merchant bank/UPI payout destination versions |
| POST | `/merchant/payout-instruments` | Add a new payout-destination version; require re-verification and deactivate the prior version only after the new one is accepted |
| GET | `/merchant/outlets/{outletId}/notifications` | Outlet-relevant notifications |
| GET/POST | `/merchant/support/tickets` | List/create merchant support tickets |
| GET/POST | `/merchant/support/tickets/{ticketId}/messages` | Read/send merchant ticket messages |
| POST | `/merchant/support/tickets/{ticketId}/confirm-resolution` | Confirm resolution and close the ticket |

**Inventory read and adjustment endpoints**

- `GET /merchant/outlets/{outletId}/inventory/{outletProductVariantId}`: return on-hand, reserved and derived available quantity for that outlet variant.
- `GET /merchant/outlets/{outletId}/inventory/{outletProductVariantId}/movements`: return paginated, read-only stock history with before/after balances, reason, actor and timestamp.
- `POST /merchant/outlets/{outletId}/inventory/{outletProductVariantId}/adjustments`: record a stock receipt/manual adjustment using a signed quantity delta, mandatory reason and idempotency key.

The adjustment endpoint must not accept a client-supplied resulting balance. The backend calculates the result under a row lock or atomic conditional update, rejects any change that would make on-hand lower than reserved, and writes the balance update and movement history in one transaction. Repeated requests with the same idempotency key must not apply stock twice. Every request is outlet-scoped and permission-checked. Exact stock-adjustment role permissions remain pending the Merchant Owner/Outlet Manager permission matrix.

Additional Merchant outlet operation:

- PATCH `/merchant/outlets/{outletId}/ordering` — enable/disable ordering for the selected outlet, subject to owner/Outlet Manager permissions and backend checks. This is distinct from the outlet's account/operational suspension state.

Merchant order commands must validate the current order state, outlet ownership, reserved stock and response deadline. A merchant must not accept or modify an order belonging to another outlet. Cancellation before a delivery partner is allocated must not create a partner-cancellation deduction. If cancellation occurs after partner allocation/dispatch, the backend must use the immutable partner location/distance snapshot captured at offer/assignment and the recorded distance travelled at cancellation to calculate the applicable partner compensation from the confirmed distance-based rule, then record the corresponding merchant deduction as an auditable financial adjustment. Do not allow a merchant to bypass the post-Ready-for-Pickup restriction; only a specifically permitted exception may proceed, with the required partner compensation. The exact rate/formula remains a business configuration and must not be hard-coded in this API design.

### 5.4 Delivery partner APIs

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/delivery/onboarding` | Submit partner registration |
| GET/PATCH | `/delivery/profile` | Read/update permitted profile fields |
| POST | `/delivery/onboarding/documents` | Submit onboarding documents |
| GET | `/delivery/onboarding/status` | Read approval status |
| PATCH | `/delivery/availability` | Go online/offline when eligible |
| GET | `/delivery/assignments` | List current offers/assigned tasks |
| POST | `/delivery/assignments/{assignmentId}/accept` | Accept an offer |
| POST | `/delivery/assignments/{assignmentId}/decline` | Decline an offer |
| GET | `/delivery/tasks/{deliveryId}` | Read assigned delivery details |
| POST | `/delivery/tasks/{deliveryId}/arrived-at-outlet` | Record arrival where required |
| POST | `/delivery/tasks/{deliveryId}/picked-up` | Confirm pickup |
| POST | `/delivery/tasks/{deliveryId}/arrived-at-customer` | Record arrival at customer |
| POST | `/delivery/tasks/{deliveryId}/delivery-attempt-failed` | Record customer-unavailable attempt and raise the exception to Admin |
| POST | `/delivery/tasks/{deliveryId}/return-to-outlet` | Record the return journey/arrival at the merchant after Admin directs return |

Additional Delivery Partner endpoints (logical additions to the table above):

- GET `/delivery/transfers` — list transfer requests relevant to the authenticated partner.
- POST `/delivery/transfers/{transferId}/accept` — incoming partner accepts an Admin-initiated transfer.
- POST `/delivery/transfers/{transferId}/handover` — outgoing partner confirms physical handover at the recorded location.
- POST `/delivery/transfers/{transferId}/received` — incoming partner confirms receipt at the recorded handover location.
- POST `/delivery/tasks/{deliveryId}/payment-collection` — report COD/UPI collection result and permitted reference/evidence under the approved collection model.
- POST `/delivery/tasks/{deliveryId}/delivered` — confirm delivery after server-side OTP verification and required payment/collection checks.
- POST `/delivery/location` — submit permitted location update.
- GET `/delivery/history` — read the authenticated partner's completed/cancelled delivery history.
- GET `/delivery/earnings` — read own earnings and adjustments.
- GET `/delivery/payouts` — read own weekly payout statements and status.
- GET `/delivery/payouts/{payoutId}` — read own payout statement and line-item breakdown.
- GET `/delivery/payout-instruments` — read masked partner bank/UPI payout destination versions.
- POST `/delivery/payout-instruments` — add a new payout-destination version; require re-verification and deactivate the prior version only after the new one is accepted.
- GET `/delivery/collections` — read separate outstanding COD and UPI collection balances, with supporting order/deposit breakdowns.
- POST `/delivery/deposits` — submit a deposit and payment-method breakdown.
- GET `/delivery/deposits` — read own deposit and verification history.
- GET/POST `/delivery/support/tickets` — list/create delivery partner support tickets.
- GET/POST `/delivery/support/tickets/{ticketId}/messages` — read/send delivery partner ticket messages.
- POST `/delivery/support/tickets/{ticketId}/confirm-resolution` — confirm resolution and close the ticket.
- GET `/delivery/notifications` — list notifications for the authenticated delivery partner.
- POST `/delivery/notifications/{notificationId}/read` — mark a notification read.

A partner may have only one active delivery at a time. Enforce this on the backend and database, not only in the app. A partner cannot mark an order delivered without successful server-side OTP verification.

### 5.5 Admin APIs

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/admin/dashboard` | Pending approvals, intervention orders, tickets, failed assignments and pending refunds |
| GET | `/admin/merchant-applications` | List/filter applications |
| POST | `/admin/merchant-applications/{id}/approve` | Approve application |
| POST | `/admin/merchant-applications/{id}/reject` | Reject with reason |
| GET | `/admin/delivery-partner-applications` | List/filter partner applications |
| POST | `/admin/delivery-partner-applications/{id}/approve` | Approve partner |
| POST | `/admin/delivery-partner-applications/{id}/reject` | Reject with reason |
| GET | `/admin/orders` | Search/filter orders |
| GET | `/admin/orders/{orderId}` | Full authorised order and event history |
| POST | `/admin/orders/{orderId}/cancel` | Exceptional Admin cancellation with reason |
| POST | `/admin/orders/{orderId}/correct-status` | Correct status for a genuine operational reason with audit |
| GET | `/admin/deliveries` | Monitor delivery and assignment |
| POST | `/admin/deliveries/{deliveryId}/intervene` | Record Admin intervention |
| POST | `/admin/deliveries/{deliveryId}/customer-contact-attempts` | Record Admin's manual customer contact attempt and start the required five-minute response window |
| POST | `/admin/deliveries/{deliveryId}/customer-unavailable/decision` | After the response window, record Admin's decision to resume delivery or cancel and direct return-to-merchant |
| POST | `/admin/deliveries/{deliveryId}/transfers` | Initiate an Admin-controlled transfer of an accepted delivery with an explicit handover location at the outgoing partner's current location |
| GET | `/admin/refunds` | Review refund cases |
| GET | `/admin/returns` | Monitor clothing return requests and exception cases |
| POST | `/admin/refunds/{refundId}/approve` | Approve refund |
| POST | `/admin/refunds/{refundId}/reject` | Reject with reason |
| POST | `/admin/refunds/{refundId}/record-completion` | Record provider/manual refund completion |
| GET | `/admin/partner-deposits` | Review partner deposits |
| POST | `/admin/partner-deposits/{depositId}/verify` | Record Verified/Partially Verified/Disputed result |
| POST | `/admin/partner-deposits/{depositId}/resolve-dispute` | Resolve dispute with reason and adjustment |
| GET | `/admin/settlements` | Review merchant settlements |
| POST | `/admin/settlements/{settlementId}/record-payment` | Record manual merchant payout |
| GET | `/admin/partner-payouts` | Review partner payouts |
| GET | `/admin/partner-payouts/{payoutId}` | Read payout statement and line-item breakdown |
| POST | `/admin/partner-payouts/{payoutId}/record-payment` | Record manual partner payout |
| GET/POST | `/admin/service-areas` | Manage service areas |
| PATCH | `/admin/service-areas/{id}` | Enable/disable service area |
| PATCH | `/admin/outlets/{outletId}/ordering` | Enable/disable outlet ordering |
| GET/PATCH | `/admin/platform-settings` | Read/update approved operational settings |
| GET | `/admin/support/tickets` | Monitor support |
| POST | `/admin/support/tickets/{ticketId}/messages` | Send Admin response |
| PATCH | `/admin/support/tickets/{ticketId}` | Update permitted ticket status/assignment; Admin may mark Resolved but cannot directly close it |
| POST | `/admin/users/{userId}/suspend` | Suspend with reason and confirmation |
| POST | `/admin/users/{userId}/reactivate` | Reactivate where permitted |
| GET | `/admin/customers` | Search/list customers for permitted operational support |
| GET | `/admin/customers/{customerId}` | Read authorised customer profile and relevant account/order summary |
| POST | `/admin/customers/{customerId}/suspend` | Suspend customer account with reason and audit |
| POST | `/admin/customers/{customerId}/reactivate` | Reactivate customer where permitted |
| GET | `/admin/merchants` | Search/list merchant accounts |
| GET/PATCH | `/admin/merchants/{merchantId}` | Read/update permitted merchant account status/details |
| GET | `/admin/delivery-partners` | Search/list delivery partners |
| GET/PATCH | `/admin/delivery-partners/{partnerId}` | Read/update permitted partner status/details |
| POST | `/admin/delivery-partners/{partnerId}/suspend` | Suspend partner with reason and audit |
| POST | `/admin/delivery-partners/{partnerId}/reactivate` | Reactivate partner where permitted |
| GET | `/admin/audit-logs` | Search audit history |

Sensitive Admin commands must require a reason and a deliberate confirmation step in the UI. The server must still enforce the permission and validation; UI confirmation alone is insufficient. Admin cannot bypass delivery OTP verification or refund approval requirements. Admin cannot close a support ticket directly; the customer confirms resolution.

### Product variants and customization — cross-app contract

The product catalogue and customer-selection model must follow the normalized database design. These are logical contract requirements; exact DTO schemas and final route naming remain part of the OpenAPI deliverable.

| App | Method | Endpoint / command | Contract |
| --- | --- | --- | --- |
| Customer / public | GET | `/outlets/{outletId}/products/{outletProductId}` | Return the outlet listing, active sellable variants, variant attributes, effective outlet prices/quantity rules, active customization groups/options, effective option price adjustments and availability. |
| Merchant Owner | POST | `/merchant/products` | Create the parent-merchant canonical product and its optional variant attributes, variants and customization groups/options in one transaction. If no variants are supplied, create one default variant automatically. |
| Merchant Owner | PATCH | `/merchant/products/{productId}/configuration` | Manage canonical variant definitions/attributes and customization groups/options. Owner-only; never rewrite historical order snapshots. |
| Merchant Owner / Outlet Manager | POST | `/merchant/outlets/{outletId}/products` | Link a product owned by the parent merchant to the selected outlet and configure the outlet's sellable variants. |
| Merchant Owner / assigned Outlet Manager | PATCH | `/merchant/outlets/{outletId}/products/{outletProductId}/variants/{outletProductVariantId}` | Update only outlet-specific variant price, sale unit, quantity limits/step and availability. Validate that the variant belongs to this listing and outlet. |
| Merchant Owner / assigned Outlet Manager | PATCH | `/merchant/outlets/{outletId}/products/{outletProductId}/customization-settings` | Enable/disable canonical groups/options and apply permitted outlet-level option price overrides. Do not change canonical group/option definitions from this command. |
| Merchant Owner / assigned Outlet Manager | PATCH | `/merchant/outlets/{outletId}/inventory/{outletProductVariantId}` | Apply a stock adjustment to the exact outlet variant with reason, before/after quantities, actor and timestamp. |
| Customer | POST/PATCH | `/customer/cart/items` and `/customer/cart/items/{itemId}` | Accept the selected outlet variant ID, quantity and selected customization option IDs/selection quantities. Do not accept client prices or totals. Validate all IDs against the cart's outlet and product. |

**Selection and pricing rules**

- A variant is a distinct sellable configuration with its own outlet price and stock identity (for example clothing size/colour or meat pack size). A customization is a choice applied to that variant (for example food add-ons or preparation choices); do not represent every add-on as a separate variant.
- Simple products must remain easy to publish: the server creates a default variant when the merchant does not configure variants.
- Customer product detail must show only variants and options currently available at the selected outlet. The same parent product may have different outlet prices, stock and option availability.
- The cart stores identifiers and quantities, not authoritative prices. The checkout quote recalculates the base variant price and every selected customization adjustment from backend data.
- Order creation snapshots product, variant attributes, customization group/option names, selected quantities and each applied price adjustment. Later catalogue edits must not change an existing order.
- The backend validates variant ownership, outlet listing, group selection mode/min/max, option availability, outlet overrides and quantity step/min/max on every relevant cart mutation and checkout.
- Parent catalogue creation/editing is Merchant Owner-only. Outlet Managers may link existing products and manage only permitted outlet-level variant pricing, inventory, availability and customization settings for their assigned outlet. Enforce this in authorization and database ownership checks, not only in UI visibility.
- Category configuration remains data-driven: Food can use portions and add-ons; Meat can use fixed packs or configured measured quantities and preparation choices; Clothing can use size/colour variants and optional personalization. These are configuration examples, not hard-coded category-specific database tables.

## 6. Core workflow contracts

### 6.1 Cart validation and checkout

1. Customer selects one outlet. A cart is scoped to exactly one outlet.
2. Add/update/remove requests are validated against outlet ownership, current product and variant state, selected customization options, group selection rules and permitted variant quantity.
3. Cart validation recalculates the selected outlet variant price and every applicable customization adjustment from backend data.
4. Checkout quote validates serviceability, outlet ordering status, stock, delivery fee, applicable charges and payment methods.
5. The quote returns a short-lived quote ID/version and a complete item/amount breakdown. Each item snapshot includes the selected canonical product, outlet variant, variant attributes, customization group/options, selection quantities and applied price adjustments. The quote is bound server-side to the authenticated customer, cart ID/version, selected outlet, delivery address/serviceability result, item snapshots and selected payment method. The client displays the backend quote without recomputing it.
6. Order creation submits the quote reference and an idempotency key. The backend revalidates critical conditions inside a database transaction.
7. The transaction reserves inventory atomically, creates the order and item snapshots, records the payment intent/collection expectation, and emits an outbox event.
8. If any critical validation fails, no partial order or stock reservation remains.

The API must not trust client-supplied product/variant/customization prices, totals, stock counts, discounts or delivery fees. Canonical products belong to the parent merchant; outlet listings belong to a specific outlet and may reference only products owned by that outlet's parent merchant. Outlet Managers may manage only permitted listings for their assigned outlet; parent catalogue creation/editing is owner-scoped. A changed price or unavailable item must be returned explicitly for customer review rather than silently charging a different total.

**Cart and checkout API details**

- Add `POST /customer/cart/items/{itemId}/price-acknowledgement`. The request identifies the exact current `priceVersion` and displayed price; the server verifies that the version is still current, records the acknowledgement and updates the cart line's accepted-price baseline. A stale version must be rejected and the latest price returned. A later increase creates a new version and requires a new acknowledgement.
- Cart mutation requests must include the expected cart version. On a stale version, return a conflict with the latest authoritative cart instead of overwriting another device's successful change. The client refreshes/reconciles and retries only when safe.
- `POST /customer/cart/validate` returns each line's current outlet variant price, previous/current price when changed, whether acknowledgement is required, current availability, available stock, merchant quantity limit, selected customization validity, and whether the line is eligible for checkout.
- Unavailable lines remain visible but are excluded from the quote's item list and total; the customer can proceed with other eligible lines. A line whose selected quantity exceeds available stock remains in the cart at the selected quantity and blocks order placement until the customer reduces it. A closed outlet or unserviceable address blocks order placement.
- On guest authentication, `POST /customer/cart/reconcile` must implement the explicit keep-guest or keep-account choice. Never merge two populated carts automatically. Preserve both carts until the choice is confirmed; if keeping the guest cart, validate all product/merchant/outlet/variant/customization IDs and replace the account cart transactionally.
- Adding an item from another outlet requires explicit confirmation to replace the current cart or cancel. The server must not clear the old cart until the replacement/add operation succeeds.
- Checkout quote creation binds customer, cart ID/version, merchant/outlet, selected address and payment method (COD/UPI), and contains only eligible order lines. Any change to cart version, address, price acknowledgement or other quote input requires a fresh quote. Quote TTL is short-lived but its exact duration remains a design setting to finalize.
- Order creation consumes a quote once, requires an idempotency key, revalidates all critical conditions, atomically reserves stock and creates order snapshots, then converts/clears the cart. A timeout or uncertain network response must be reconciled by idempotency key; do not clear the cart based only on a client-side success assumption.

### 6.2 Merchant response and partial fulfilment

- New order is visible only to the selected outlet.
- Merchant has an Admin-configured response window. The exact duration and initial default remain unresolved; timeout behaviour must be implemented consistently.
- Merchant can accept or reject the incoming order with reason. If an item/quantity becomes unavailable after acceptance, the merchant can propose a partial-fulfilment change.
- A partial-fulfilment proposal requires customer approval. Rejection or no response by the still-unresolved customer response timeout cancels the whole order and releases reserved stock.
- Every accept/reject/proposal/response/timeout is an auditable state transition.
- Duplicate requests and delayed client retries must not create duplicate proposals or transition the order twice.

### 6.3 Order lifecycle and state ownership

The backend owns the canonical order status. Candidate status vocabulary must be finalized against the SRS and state machine; do not infer status from client screens.

| Actor | Permitted actions |
| --- | --- |
| Customer | View order; cancel only before merchant acceptance; respond to fulfilment proposal |
| Merchant | Accept/reject; mark Preparing; mark Ready for Pickup; cancel where permitted with reason |
| Delivery Partner | Confirm pickup and delivery through assigned task workflow |
| Admin | Exceptional intervention/correction with reason and audit, subject to protected controls |

All transitions must validate the prior state, actor, role, resource ownership, timing and required evidence. Persist an order status history record and publish an event only after the database transaction commits.

**Order API details and cancellation behaviour**

- Merchant accept command must include the merchant's initial `preparationTimeEstimateMinutes`. Store it once and calculate `estimatedReadyAt` on the server. Do not expose a merchant command to revise the estimate after acceptance; Lahm calculates and displays when it has been exceeded.
- Merchant reject command requires a reason that is shown to the customer. Merchant cancellation after acceptance is permitted without prior Admin approval, but requires one of the confirmed reason codes: `ITEM_UNAVAILABLE`, `EQUIPMENT_OPERATIONAL_ISSUE`, `STORE_UNABLE_TO_FULFIL`, `INCORRECT_ORDER_DETAILS`, `OTHER`. Require explanatory text for OTHER. The response and order detail expose the merchant's selected reason.
- Customer cancellation command is accepted only before merchant acceptance. After acceptance, reject customer-initiated cancellation, including requests routed through Support in the initial release.
- Merchant response timeout is Admin-configured; its exact duration and initial default remain unresolved. If no merchant response arrives before the configured deadline, the system cancels the order, releases reservations, records `MERCHANT_NO_RESPONSE`, and sends in-app/push notifications. Timeout configuration scope and exact notification wording remain unresolved.
- For customer pre-acceptance cancellation, merchant post-acceptance cancellation, and merchant-response timeout: automatically create a refund case when the order was paid by UPI, for Admin review and manual processing; do not create a refund for COD. Refund amount/responsibility edge cases remain in the financial design.
- Partial-fulfilment proposal requests identify each affected order item, its original quantity, proposed fulfillable quantity, unavailable quantity and reason. The server prepares a revised amount breakdown for customer review but does not change the order total or release the unavailable stock before approval. On approval, apply the quantity/amount/inventory changes atomically. Rejection or response timeout cancels the entire order and releases all remaining reservations. The customer response timeout duration and detailed amount/fee/refund recalculation rules remain unresolved.
- Order details must return the order-time customer name/phone, merchant/store name, outlet name/address/contact, delivery address, item/variant/customization snapshots, current amount breakdown and merchant cancellation reason where applicable. Later profile/address/catalogue edits must not alter these values.
- Every order command validates current state and resource ownership, uses idempotency for retry safety, writes order_status_history and outbox events transactionally, and returns the canonical server order state.

### 6.4 Delivery assignment and fulfilment

- Assignment starts when the order becomes Ready for Pickup.
- Search eligible online, approved partners by nearest-first priority, using radius tiers of 5 km, then 7 km, then 10 km maximum.
- Exact expansion timing, offer timeout and retry interval are configuration details to finalize.
- If no eligible partner is found, create an operational alert for Admin; do not fabricate an assignment.
- A partner has at most one active delivery.
- Assignment offers are distinct records so declined and expired offers remain traceable. Do not automatically transfer an already accepted active delivery to another partner. Any transfer of an accepted delivery requires an explicit Admin-controlled workflow and a recorded handover; the incoming partner must travel to the outgoing partner's handover location.
- Pickup and delivery confirmations are server-validated transitions.
- Delivery completion requires customer OTP verification. OTP is verified by the backend; clients never decide that the OTP is valid.
- Where the approved operating model requires the delivery partner to collect COD or UPI, record the collection as a separate server-validated operation linked to the delivery and order payment. Do not treat a client-side success screen, screenshot or unverified partner assertion as proof of UPI receipt.
- If the customer is unavailable, the delivery partner records the failed attempt and the exception is raised to Admin. Admin manually contacts the customer and allows the required five-minute response window. If the issue is not resolved, Admin cancels the delivery/order through the permitted exception workflow and directs the partner to return the order to the merchant. The merchant must confirm receipt. Record the failed attempt, Admin contact/decision, return journey, merchant receipt and partner compensation. The partner is entitled to the applicable delivery and return-distance compensation under the confirmed rule; the exact rate/formula must not be invented by the API.

### 6.5 Payment collection and partner deposits

**Confirmed payment methods:** COD and UPI. The earlier COD-only rule is superseded.

Confirmed collection/deposit requirements:

- Record each order's payment method and amount.
- Maintain separate partner-wise COD cash and UPI collection balances.
- Delivery partners deposit accumulated collections by end of each working day; if same-day deposit is impractical due to banking/payment-processing constraints, by the following morning.
- A combined deposit may contain both methods, but COD and UPI components must remain separately recorded and reconciled.
- Admin classifies a deposit as Verified, Partially Verified or Disputed.
- Only verified amounts reduce the outstanding collection balance.
- A disputed amount remains outstanding until Admin resolves it and records reason, outcome, actor, timestamp and any balance adjustment.
- Overdue balances are visible to Admin. There is no automatic delivery-assignment block solely because a deposit is overdue; any intervention is a manual Admin decision.

**Launch-blocking unresolved validation:** The SRS records partner-owned UPI account/QR collection as a provisional operating proposal, while an earlier product discussion describes a Lahm-provided QR. These are not the same arrangement, and the conflict is not resolved. Neither model is approved for production activation until qualified Indian legal/accounting advisers and the relevant bank/payment provider validate it. Keep the database and API provider-neutral; do not hardcode partner-owned QR or Lahm-issued QR, and do not treat a screenshot or partner assertion alone as verified payment. After the operating model is approved, define the required QR/payment-session creation, collection confirmation and reconciliation contract. Exact cutoff time, holiday handling, maximum outstanding balance, acceptable proof and reversal/dispute handling remain open.

**Payment, deposit and payout API details**

- Delivery collection command records the order payment ID, method, amount, collection time and permitted reference/evidence. The backend identifies the accepted delivery partner; never trust a client-supplied partner ID. Collection status remains reported until the approved method-specific verification rule is met.
- Keep UPI collection-session/QR creation disabled as an implementation contract until the SRS's provisional partner-owned QR model and the earlier Lahm-issued QR discussion are reconciled and compliance approval is obtained.
- `GET /delivery/collections` returns the partner's separate outstanding COD and UPI balances, collection/deposit breakdowns, applicable deposit deadline and overdue status. `POST /delivery/deposits` submits a combined total with separate COD and UPI components and optional proof/reference.
- Add `GET /admin/partner-collections` and `GET /admin/partner-collections/{partnerId}` for Admin visibility into method-separated outstanding balances, due dates, overdue amounts and source records.
- Admin deposit verification accepts method-specific verified amounts and a status of Verified, Partially Verified or Disputed, with reason/evidence. Only verified components reduce the partner's outstanding balance. Dispute resolution requires a reason and any approved adjustment; preserve the complete verification event history.
- Weekly merchant settlement and partner payout record-payment commands create a new payment-attempt record with amount, bank-transfer/UPI method, transaction reference, actor and timestamp. Failed/pending/unknown attempts remain outstanding; retries create new attempt records. Only confirmed successful payments mark the settlement/payout paid.
- Merchant and partner payout statements expose line-item earnings, commission, deductions, adjustments, collection balances (separate from earnings) and all payment attempts. Do not expose collection liabilities as partner income.
- The single Admin account may directly prepare, process and record payouts in the initial release; no second approval endpoint/workflow is required.

### 6.6 Refunds, returns and financial adjustments

- Food/meat issues use the refund/evidence workflow; no physical return is supported.
- Clothing returns use a return request with reason and evidence, merchant approval, a one-day submission window and a maximum of two attempts. Customer may cancel a return request.
- Refunds are Admin-reviewed/approved according to the applicable workflow. A refund request, approval and actual completion are distinct states.
- COD and UPI refund handling differ. Do not create a fictitious provider refund transaction for COD.
- Responsibility allocation among merchant, partner and Lahm must be recorded with a total of 100%; exact calculation rules remain unresolved.
- Recoverable merchant/partner shares may be deducted from future settlement/earnings; disputes pause the disputed amount and are resolved by Admin with auditable adjustments.
- All money movements must be idempotent and ledger-backed. Never edit a posted financial transaction in place; use a reversal/correction entry.

**Refund responsibility, deductions and dispute API contract**

- Admin refund approval must record the approved amount and one or more responsibility allocations across Merchant, Delivery Partner and Lahm. The allocation percentages for each active version must total 100%; the backend validates this and calculates the allocated amounts from the approved refund amount.
- Merchant-responsible shares create recoverable merchant financial adjustments. Recover them from the next merchant settlement, carrying any remainder forward.
- Delivery-partner-responsible shares create recoverable partner adjustments. Recover them from the next available delivery earnings payout, carrying any remainder forward.
- Lahm's share is a platform expense and is never deducted from merchant or partner balances.
- Merchants and delivery partners can submit a dispute against an eligible responsibility decision/deduction with explanation and supporting evidence. Admin records accepted, partially accepted or rejected outcome. A disputed amount remains separately identifiable while under review. Accepted/partially accepted disputes create correcting adjustments and reversing ledger entries where needed; do not edit posted entries. Exact dispute submission window, evidence limits, review SLA and whether recovery pauses during review remain unresolved.
- Refund destination details (bank account or UPI ID) are collected only when a refund is requested and must be encrypted/masked, access-controlled and retained only under the approved privacy policy. Admin approves the refund before manually sending it through the appropriate external bank/UPI app and records completion reference/date/evidence. For customer QR-based UPI collections, do not create a payment-gateway refund integration in the initial release; manual Admin refund is the confirmed process.
- Full and partial refunds are supported. The approved amount must not exceed the remaining eligible refundable amount. Prevent duplicate/excess refunds transactionally. Multiple refund requests against the same order and exact item/quantity-level limits remain unresolved.
- Refunds attributable to merchant product/fulfilment issues must adjust merchant settlement and the commission attributable to the refunded product portion consistently. Exact full/partial refund, tax and commission calculations remain unresolved; keep line-level basis/rate snapshots and do not hardcode a formula.

**Deposit verification event API contract**

- Each Admin verification or dispute-resolution command appends an immutable deposit verification event containing the prior and resulting verified amounts, payment method, actor, timestamp, reason and any approved balance adjustment.
- A combined deposit retains separate COD and UPI components. The submitted amount and verified amount at the deposit level must equal the sum of the corresponding components. Enforce in one transaction.
- A disputed component remains outstanding until Admin resolves it. Only verified amounts reduce the matching method-specific balance. Any adjustment must be explicit and auditable.
- Overdue partner deposits remain visible to Admin but do not automatically block delivery assignment.

**Weekly settlement and payout API contract**

- Merchant settlements and delivery partner earnings payouts are weekly in the initial release. The exact weekly day and cutoff remain configurable/open.
- A settlement/payout statement is generated from immutable source lines and includes its calculation snapshots. Admin can record one or more payment attempts by bank transfer or UPI. Each attempt records amount, method, transaction reference, Admin actor, timestamp and outcome.
- Failed, pending, reversed or unknown-outcome attempts remain outstanding; retries create new attempt records. Only confirmed successful payment amounts reduce the outstanding amount. Support partial successful payments without marking the full statement paid prematurely.
- Admin can directly prepare, process and record payouts in the initial release; no second approval workflow.
- Do not automatically offset partner COD/UPI collection liabilities against partner earnings. Keep these as separate balances unless a future approved financial policy explicitly permits netting.
- Merchant commission is a percentage of product subtotal; exclude customer delivery charges. The actual percentage and treatment of discounts, taxes, refunds, partial fulfilment and adjustments remain unresolved.
- Delivery partner earnings use the same outlet-to-customer road-route distance as the customer delivery charge, not actual GPS travel distance. A minimum base earning plus Admin-configurable distance rate/slabs applies; exact values and exception compensation remain unresolved.

**Additional financial API endpoints**

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/delivery/collections` | Read the authenticated partner's separate COD/UPI collection balances and deposit deadline |
| POST | `/delivery/deposits` | Submit a combined deposit with separate COD and UPI component amounts |
| GET | `/delivery/financial-adjustments` | View the partner's recoveries, disputed amounts and adjustment history |
| POST | `/delivery/financial-adjustments/{adjustmentId}/disputes` | Dispute an eligible partner deduction with explanation/evidence |
| GET | `/merchant/financial-adjustments` | View merchant recoveries, disputed amounts and adjustment history |
| POST | `/merchant/financial-adjustments/{adjustmentId}/disputes` | Dispute an eligible merchant deduction with explanation/evidence |
| GET | `/admin/partner-collections` | View partner-wise outstanding COD/UPI balances and overdue status |
| GET | `/admin/partner-collections/{partnerId}` | Read partner collection/deposit detail and method reconciliation |
| POST | `/admin/financial-adjustment-disputes/{disputeId}/decide` | Record Admin decision and resulting financial adjustment |
| GET | `/admin/settlements/{settlementId}` | Read merchant settlement statement, source lines and payment attempts |
| POST | `/admin/settlements/{settlementId}/payment-attempts` | Record a merchant bank/UPI payment attempt or retry |
| POST | `/admin/partner-payouts/{payoutId}/payment-attempts` | Record a partner bank/UPI payout attempt or retry |
| GET | `/customer/refunds` | Read customer refund history and status |
| POST | `/customer/refunds` | Request full/partial refund and submit nominated bank/UPI destination where required |

The existing `record-payment` routes may be retained as command aliases only if they create a distinct payment-attempt record for every call. Do not overwrite the previous attempt. All financial write commands require idempotency, role/resource ownership validation and transactional ledger posting.

### 6.7 Support tickets

Allowed categories: Order Issue, Payment Issue, Delivery Issue, Account Issue and Other.

Allowed statuses: Open, In Progress, Waiting for User, Resolved and Closed.

- Customer creates a ticket and sends messages/attachments.
- Admin responds and changes status where permitted.
- Admin cannot directly close a ticket.
- Customer confirms a Resolved ticket to move it to Closed.
- Customer may reopen a Resolved ticket with a reason.
- Closed tickets are permanently closed under the current requirement.
- Ticket messages and status changes remain in history.

## 7. Real-time updates and event contracts

### 7.1 Transport recommendation

**Recommended:** WebSockets (NestJS gateway) for authenticated live updates, with REST as the durable read/recovery path. Push notifications are used when the app is backgrounded or disconnected. Exact WebSocket infrastructure/provider remains to be selected.

WebSocket connection must authenticate the session. Subscribe the connection only to server-authorized channels; never allow a client to subscribe to arbitrary user, outlet or order IDs without ownership checks.

Candidate channels:

- `user:{userId}`
- `customer:{customerId}`
- `merchant:{merchantId}:outlet:{outletId}`
- `delivery-partner:{partnerId}`
- `admin:operations`

Channel names are internal routing concepts; clients must not gain access merely by guessing a channel name.

### 7.2 Event envelope

Recommended event shape:

```json
{
  "eventId": "uuid",
  "eventType": "order.status.changed",
  "occurredAt": "2026-12-04T10:00:00Z",
  "aggregate": {
    "type": "order",
    "id": "uuid",
    "version": 7
  },
  "data": {
    "status": "READY_FOR_PICKUP"
  },
  "requestId": "uuid"
}
```

Rules:

- Events are notifications that state changed, not commands.
- Include event ID and aggregate version for deduplication and stale-event detection.
- Do not include more personal/financial data than the recipient needs.
- Clients should invalidate/refetch the relevant REST resource after receiving critical events.
- Clients must tolerate duplicate, delayed and out-of-order events.
- Reconnect must trigger REST resynchronization; do not rely on receiving every event while offline.

### 7.3 Initial event catalogue

| Event | Recipients | Client action |
| --- | --- | --- |
| `order.created` | Merchant outlet, Admin; customer confirmation | Refresh order queues/details |
| `order.status.changed` | Customer, merchant, relevant partner, Admin | Refresh order timeline |
| `order.fulfilment.proposed` | Customer, merchant, Admin | Show proposal and response action |
| `order.fulfilment.responded` | Merchant, customer, Admin | Refresh order |
| `delivery.assignment.offered` | Selected partner | Show offer |
| `delivery.assignment.changed` | Partner, merchant, customer, Admin as relevant | Refresh task/order |
| `delivery.transfer.created` | Outgoing partner, incoming partner, Admin | Show the transfer and the recorded handover location |
| `delivery.transfer.handover.confirmed` | Outgoing partner, incoming partner, Admin | Refresh transfer/active assignment state |
| `delivery.return.initiated` | Partner, merchant, Admin | Show return-to-outlet workflow |
| `delivery.return.received` | Partner, merchant, Admin and customer as appropriate | Refresh final exception outcome |
| `delivery.location.updated` | Customer for active delivery; Admin where permitted | Update tracking view |
| `delivery.exception.created` | Admin and relevant actors | Show intervention alert |
| `payment.collection.updated` | Partner, Admin, relevant customer/merchant view | Refresh payment state |
| `partner.deposit.updated` | Partner and Admin | Refresh collection balance/status |
| `refund.status.changed` | Customer, Admin and responsible merchant/partner as permitted | Refresh refund details |
| `settlement.status.changed` | Relevant merchant or partner, Admin | Refresh payout history |
| `support.ticket.updated` | Ticket participants | Refresh ticket thread/status |
| `notification.created` | Intended user | Update notification badge/list |

This is the initial catalogue, not a complete final event specification. Exact event triggers, payload fields, delivery guarantees and retention must be finalized during implementation design.

## 8. External integrations

Integrations should be behind provider-neutral NestJS interfaces/adapters. Do not couple business modules directly to one vendor SDK.

| Integration | Purpose | Design requirements / status |
| --- | --- | --- |
| SMS/OTP provider | Deliver login OTP | Provider selection unresolved; rate limits, delivery failure handling and cost controls required |
| Push notification provider | Background notifications | Provider selection unresolved; store device tokens, handle invalid tokens and retry policy |
| Maps/geocoding/routing | Address validation, serviceability and road distance | Provider and pricing unresolved; use road-route distance where required for delivery fee/partner earnings |
| Object storage | Product images, onboarding documents, return/support evidence | Recommended; store object keys and metadata in DB, not binary files; issue short-lived signed upload/download URLs |
| Payment/UPI provider or bank integration | Verify payments/refunds where applicable | UPI collection mechanism (partner-owned QR/account versus Lahm-issued QR/payment request) is unresolved; both require compliance and bank/payment-provider validation before activation |
| Monitoring/error reporting | API errors, performance and operational alerts | Select provider and retention; redact sensitive values |
| Email provider | Optional transactional/admin communication | Not required until channels are confirmed |

### 8.1 Provider webhook handling

For any provider webhook:

1. Verify provider signature/authenticity before processing.
2. Persist the raw event metadata and provider event ID safely; redact secrets and unnecessary personal data.
3. Enforce uniqueness on provider event ID to prevent duplicate processing.
4. Acknowledge only after durable receipt/queueing according to provider requirements.
5. Process asynchronously where appropriate.
6. Reconcile provider state with internal state; do not trust client redirect/success screens as proof of payment.
7. Handle retries, out-of-order events, reversals and terminal failures.
8. Never let a webhook directly bypass the domain state machine.

If the selected UPI collection model does not provide verifiable provider webhooks, define a trusted reconciliation process before launch; screenshots or partner assertions alone are not authoritative verification.

### 8.2 File upload flow

Recommended flow:

1. Client requests an upload authorization for a permitted file category and parent resource.
2. Backend validates actor, file category, declared size/type and resource access.
3. Backend returns a short-lived signed upload URL or upload token.
4. Client uploads directly to object storage.
5. Client calls a completion endpoint with the upload reference.
6. Backend verifies object metadata and, where required, scans/processes the file before linking it to the business record.

Do not accept arbitrary public URLs as evidence. Enforce file size/type limits, safe filenames, private storage, access-controlled downloads and retention/deletion policies. Exact limits and malware scanning provider remain to be defined.

## 9. Reliability, concurrency and idempotency

### 9.1 Idempotency

Require an `Idempotency-Key` header for critical retryable commands, including:

- Order creation.
- Explicit guest/account cart reconciliation when it can replace/clear a cart.
- Payment initiation/confirmation where applicable.
- Refund creation/completion recording.
- Partner deposit submission.
- Settlement/payout recording.
- Financial adjustments.
- Other commands whose duplicate execution could create duplicate business effects.

Store the key scoped to authenticated actor + operation, along with request hash and final result. Reuse with the same payload returns the original result. Reuse with a different payload returns a conflict. Define a retention period appropriate to the business risk; do not expire keys while an operation can still be retried or reconciled.

### 9.2 Optimistic concurrency and state conflicts

For mutable resources, return a version or `updatedAt` value and require an expected version for sensitive concurrent updates where appropriate. Use database transactions and row-level locking/conditional updates for stock reservation, order transitions, active delivery uniqueness and financial posting.

Return `409` with a stable code when the resource changed since the client read it. The client should refetch and ask the user to retry where necessary; it must not silently overwrite another actor's update.

### 9.3 Transactional outbox and background jobs

**Recommended:** Use a transactional outbox so a database commit and the intent to publish an event/notification are recorded atomically. A worker publishes events and processes asynchronous work. Redis + BullMQ is a candidate queue implementation, subject to deployment/resource review.

Workers must be idempotent. Track attempts, last error, next retry time and terminal failure. Use dead-letter/manual review handling for exhausted critical jobs. Do not lose order, payment, refund, deposit or payout events when a worker or provider is temporarily unavailable.

### 9.4 Timeouts and retries

- Use bounded timeouts for external provider calls.
- Retry only transient failures and only when the operation is safe/idempotent.
- Use exponential backoff with jitter and a maximum retry policy.
- Do not retry permanent validation/authentication failures.
- Record timeout outcomes distinctly from confirmed provider failure; a timeout may mean the provider completed the operation but the response was lost.
- Reconcile uncertain payment/refund/deposit states before retrying a new financial operation.

## 10. Security, privacy and audit

- Enforce TLS, secure token storage on devices, session revocation and refresh-token rotation.
- Validate DTOs, reject unexpected fields where appropriate, normalize identifiers and prevent mass assignment.
- Apply rate limits to OTP, login, search, uploads and sensitive Admin operations.
- Protect against IDOR/BOLA by enforcing ownership and role scope on every resource lookup.
- Use least-privilege provider credentials and rotate secrets; secrets belong in a secrets manager/environment configuration, not source code or database rows.
- Encrypt sensitive stored identifiers and payout details; restrict access and log reads/changes where warranted.
- Never log OTPs, access/refresh tokens, full payment credentials, sensitive document numbers or unnecessary precise location history.
- Minimize delivery location collection and retention; expose live location only to authorized parties during an active delivery and for a defined purpose.
- Validate upload content and prevent public access to private documents/evidence.
- Record Admin actions with actor, action, target, reason, timestamp, request ID and before/after values where appropriate.
- Sensitive bank/UPI payout-instrument changes require separate verification and an audit trail.
- Apply applicable Indian privacy, consumer, payment, tax and sector-specific obligations after qualified legal review.

## 11. Observability and operational controls

Every request should carry or receive a correlation/request ID propagated to logs, workers and provider calls.

Monitor at minimum:

- API availability, latency and error rates by route.
- OTP send/verify failure and abuse/rate-limit patterns.
- Checkout/order creation failures and idempotency conflicts.
- Inventory reservation conflicts and unexpected stock mismatches.
- Merchant response timeouts and auto-cancellations.
- Delivery assignment attempts, radius expansion, no-partner alerts and failed delivery attempts.
- Payment/UPI verification exceptions, partner outstanding balances and overdue deposits.
- Deposit verification/dispute queues.
- Refund, settlement and payout failures or pending states.
- Outbox/queue backlog, retry exhaustion and WebSocket/push delivery health.
- Admin actions and suspicious access attempts.

Logs must be structured and redacted. Alerts should be actionable and routed to the responsible operational role. Define numeric service-level targets and alert thresholds during capacity/release planning; they remain unresolved.

Maintenance mode must be enforced by the backend, not just the UI. The exact treatment of existing carts, accepted orders and active deliveries during maintenance remains unresolved and must be specified before enabling the control in production.

## 12. Testing and contract governance

Required test layers:

1. **DTO/schema tests:** required fields, formats, bounds, unknown fields and response shape.
2. **Unit tests:** domain rules, pricing calculations, state transitions and permission policies.
3. **Integration tests:** PostgreSQL transactions, unique constraints, row locking, idempotency and outbox processing.
4. **API contract tests:** generated OpenAPI schema and client compatibility.
5. **Authorization tests:** cross-customer, cross-merchant, cross-outlet and cross-partner access attempts.
6. **Workflow tests:** checkout, stock reservation/release, merchant timeout, partial fulfilment, delivery assignment, OTP completion, cancellation, refunds, returns, partner deposits and settlements.
7. **Failure/retry tests:** duplicate requests, provider timeouts, webhook duplicates/out-of-order events, queue outage and reconnect/resynchronization.
8. **Security tests:** rate limiting, IDOR/BOLA, token revocation, upload access and sensitive-data redaction.
9. **End-to-end tests:** critical journeys across all four apps and backend.

OpenAPI is the contract source for route, request, response, error and authentication documentation. Breaking changes must be reviewed and versioned. Every API change should include corresponding tests and client impact assessment.

## 13. Open decisions and implementation gates

### Must be resolved before enabling affected production workflows

1. **UPI operating model and compliance:** Validate the proposed Lahm-issued UPI QR/payment-request and collection/deposit arrangement presented through the Delivery Partner App with qualified Indian legal/accounting advisers and the bank/payment provider. Confirm transaction verification, failed/pending/reversed payments and disputed collections. Keep provider-specific contracts behind adapters until approved.
2. **Commercial formulas:** Confirm merchant commission, customer delivery-fee slabs/rules, partner earning formula/rates and applicable taxes/charges before live pricing, settlement and payout calculations.
3. **Refund and financial rules:** Finalize responsibility allocation calculations, partial refund rules, payment reversal handling and financial recovery rules.
4. **Service areas:** Confirm exact Chennai service-zone boundaries and rollout order before accepting orders in those areas.
5. **Legal/regulatory review:** Confirm applicable privacy, consumer/e-commerce, FSSAI, tax, invoicing, payment and recordkeeping requirements with qualified professionals.

### Resolve during API implementation planning

- Exact access/refresh token lifetime and merchant/partner/Admin login method.
- Product variants/customization options: define catalogue read contracts, outlet-specific overrides, allowed selections, quantity/selection constraints and server-side price calculation in alignment with CUS-F06.
- Exact partial-fulfilment response timeout and merchant timeout configuration behaviour.
- Delivery offer timeout, retry cadence and 5/7/10 km radius expansion timing.
- Exact event catalogue, event payloads, delivery guarantees, push provider and retry/read/retention rules.
- Maps/routing, SMS, push, storage, payment and monitoring providers.
- File type/size limits, scanning and retention.
- Maintenance-mode behaviour for in-flight orders/deliveries.
- API rate limits, quantitative performance/availability targets and operational alert thresholds.
- Final status enums and transition matrix aligned to the SRS and database schema.

## 14. Recommended implementation sequence

1. Confirm the API state machine and endpoint contract against the latest requirements and database design.
2. Establish NestJS API conventions, validation, error envelope, OpenAPI generation, request IDs and authentication/session handling.
3. Implement identity, role policies, merchant/outlet scoping and Admin audit foundation.
4. Implement public discovery, serviceability, catalogue, customer cart and checkout quote.
5. Implement order creation, idempotency, stock reservation, order state history and transactional outbox.
6. Implement merchant order actions and partial-fulfilment proposal workflow.
7. Implement delivery partner availability, assignment, offer handling, delivery OTP and exception workflows.
8. Implement COD/UPI records, partner collection balances, deposits and Admin verification; do not activate the unvalidated UPI collection mechanism before its approval gate.
9. Implement refunds, returns, financial ledger, settlements and payouts after formulas and policies are confirmed.
10. Implement support, notifications, Admin operational tools, observability and end-to-end tests.
11. Review the existing codebase and adapt route names, DTOs and module boundaries without weakening the confirmed business rules.

**Design outcome:** This document establishes a consistent API and integration baseline for all four Lahm applications. It is ready to guide detailed endpoint contracts and implementation planning, subject to the listed launch-blocking decisions and later codebase assessment.