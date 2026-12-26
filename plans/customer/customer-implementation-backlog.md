# Lahm Customer App — Dependency-Ordered Implementation Backlog

This backlog expands the Customer App Master Plan into reviewable implementation tasks. It is a task definition, not authorization to implement several tasks at once. Execute one task at a time after checking the source documents, current code and dependencies.

## Task conventions

- IDs use `CUS-IMP-###` and are distinct from `CUS-*` screen inventory IDs.
- Phases 0–8 match [Customer App Master Plan](./customer-master-plan.md). Dependencies are task IDs or explicitly provisional shared-capability references.
- `BE-PROV-*`, `MER-PROV-*`, `DEL-PROV-*`, and `ADM-PROV-*` are unresolved external task references, not claims that those capabilities exist. Replace them with canonical IDs when their plans are approved.
- Status for every task begins **Not Started**. Priority reflects execution order; P1 does not remove a confirmed launch requirement. Task estimates are focused engineering sessions (FS), not calendar days, and supplement rather than replace the existing phase estimates in the Master Plan.
- Acceptance criteria describe observable behavior. Tests must cover the named criteria and applicable lifecycle stages: entry, in-flight, commit, and failure/recovery.
- Screen IDs refer to the Customer screen inventory; an inventory status or Stitch HTML file is not visual approval. API paths are capability references from the current logical baseline and remain subject to approved contracts.

## Phase 0 — Contract and app foundation

### CUS-IMP-001 — Reconcile Customer scope and traceability
- **Module/objective:** Planning; establish an approved trace from confirmed requirements to tasks, screens and launch gates.
- **Scope:** Reconcile Customer master plan, requirements, decisions, screen inventory, design exports and current repository; record conflicts and unresolved decisions without promoting assumptions.
- **Dependencies:** None.
- **Backend/API dependencies:** None.
- **Screens:** All Customer inventory IDs (traceability only).
- **Acceptance:** Every confirmed launch workflow maps to a phase/task; proposals and conflicts are labelled; no Merchant/Delivery/Admin work is silently included.
- **Tests:** Traceability review against source documents and task/screen ID uniqueness check.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Older `context/plan.md` may conflict with the current Customer plan; reconcile before treating its unchecked items as requirements.

### CUS-IMP-002 — Approve Customer API and data contracts
- **Module/objective:** Contracts; agree request/response shapes, ownership, errors and state transitions before client features bind to them.
- **Scope:** Review logical auth, discovery, outlet/catalogue, customization, address, cart/quote/order, payment, tracking and support contracts; resolve schema/API questions needed by the Customer critical path.
- **Dependencies:** CUS-IMP-001.
- **Backend/API dependencies:** BE-PROV-CONTRACTS (canonical ID pending).
- **Screens:** None directly; contract consumers across all phases.
- **Acceptance:** Approved versioned contracts or explicitly blocked fields are documented; server-authoritative price, availability, permissions, validation, idempotency and error behavior are specified.
- **Tests:** Contract examples and negative-case review; no client implementation proceeds against guessed fields.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Physical schema and final OpenAPI are not approved; do not infer unsettled customization, payment or refund policies.

### CUS-IMP-003 — Establish shared mobile/API foundation
- **Module/objective:** App foundation; provide reliable typed API access and shared client infrastructure for Customer features.
- **Scope:** Verify/implement environment configuration, API client, typed errors, token storage boundary, TanStack Query setup, design-token imports and app startup/error gates using retained project configuration.
- **Dependencies:** CUS-IMP-002.
- **Backend/API dependencies:** BE-PROV-HEALTH-CONFIG; existing environment and auth contracts.
- **Screens:** CUS-ENTRY-001.
- **Acceptance:** App starts in configured environments; API failures are visible and recoverable; secrets are not embedded; query cache and session boundaries are explicit; no fabricated fallback data.
- **Tests:** Build/type checks; API client tests for success, timeout, server error and unauthorized response.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Cleaned repository may retain only scaffold-level code; preserve Expo/workspace configuration and avoid assuming removed packages are still present.

### CUS-IMP-004 — Build shared native UI and accessibility primitives
- **Module/objective:** Design system; create reusable native primitives used by multiple Customer screens.
- **Scope:** Tokens, buttons, inputs, cards, badges, steppers, bottom-sheet foundation, skeletons, empty/error states, currency formatting and accessible interaction feedback; keep routes thin.
- **Dependencies:** CUS-IMP-003.
- **Backend/API dependencies:** None.
- **Screens:** Shared across Customer screen inventory.
- **Acceptance:** Components follow tokens and native interaction standards, expose accessibility labels/states, and support loading/disabled/error variants without duplicated inline primitives.
- **Tests:** Component behavior/accessibility checks and visual review against approved Stitch designs where available.
- **Priority/effort/status:** P0 / 3 FS / Not Started.
- **Risks:** HTML prototypes are reference material, not a mandate to reproduce web-only patterns in native UI.

### CUS-IMP-005 — Implement navigation shell and app lifecycle gates
- **Module/objective:** Navigation; establish route groups and shared gates for location, session restoration, foreground refresh and deep links.
- **Scope:** Thin Expo Router routes, tab/navigation shell, safe-area layout, splash/session restoration, connectivity/foreground lifecycle hooks and not-found/recovery routes.
- **Dependencies:** CUS-IMP-003, CUS-IMP-004.
- **Backend/API dependencies:** Existing session refresh/health contracts; BE-PROV-AUTH.
- **Screens:** CUS-ENTRY-001; route shells for all inventoried screens.
- **Acceptance:** Guest can enter browsing; restored sessions route correctly; protected routes recover expired sessions; lifecycle events are exposed to query refresh policies.
- **Tests:** Navigation tests for guest, valid/expired session, cold start and foreground return.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Do not block guest browsing on authentication or location permission.

## Phase 1 — Guest access, identity and location

### CUS-IMP-006 — Implement guest browsing and session boundary
- **Module/objective:** Guest access; enable catalogue discovery before account creation.
- **Scope:** Guest session state, browse entry, sign-in prompt boundaries and secure transition from guest state to authenticated state.
- **Dependencies:** CUS-IMP-005.
- **Backend/API dependencies:** BE-PROV-GUEST-SESSION (if server session is contractually required); otherwise local anonymous identity only where approved.
- **Screens:** CUS-ENTRY-001, CUS-HOME-001, CUS-CAT-001.
- **Acceptance:** Guest can browse permitted discovery/catalogue screens; authentication is required at checkout; guest state does not gain protected customer data or mutate an account cart.
- **Tests:** Guest route/access matrix; sign-in prompt return path; no protected endpoint access.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Do not invent guest-account conversion or cart merge behavior here; it is specified in Phase 4.

### CUS-IMP-007 — Implement phone OTP sign-in and registration
- **Module/objective:** Identity; authenticate customers with confirmed phone-based OTP rules.
- **Scope:** Request/resend/verify OTP, registration name capture, challenge expiry/cooldown/attempt handling, session persistence/refresh and logout.
- **Dependencies:** CUS-IMP-003, CUS-IMP-005, CUS-IMP-006.
- **Backend/API dependencies:** BE-PROV-AUTH-OTP, BE-PROV-SESSION.
- **Screens:** CUS-AUTH-001, CUS-AUTH-002.
- **Acceptance:** OTP validity 5 minutes; 30-second resend cooldown; maximum 5 requests per rolling 15 minutes and 5 wrong attempts per challenge; prior OTP invalidated; trimmed name length 2–100; launch phone is immutable; clear recovery on expiry, rate limit, invalid code and network failure.
- **Tests:** OTP boundary/rate-limit cases, duplicate submission, expired/replayed challenge, registration validation, token refresh and logout.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** SMS provider selection and delivery retry policy remain unresolved; do not weaken server-side limits in the client.

### CUS-IMP-008 — Implement location permission and service-area selection
- **Module/objective:** Location; make discovery and checkout eligibility location-aware while supporting manual selection.
- **Scope:** Permission request/denial states, current-coordinate capture, manual map/search selection, persisted selected location and serviceability query/cache.
- **Dependencies:** CUS-IMP-004, CUS-IMP-005.
- **Backend/API dependencies:** BE-PROV-SERVICEABILITY; map/geocoding provider decision.
- **Screens:** CUS-LOC-001, CUS-LOC-002.
- **Acceptance:** Permission is optional for browsing; denied/unavailable GPS has manual recovery; unserviceable addresses can browse but cannot place an order; selected coordinates and area are explicit and refreshable.
- **Tests:** Permission granted/denied, GPS timeout, manual selection, serviceable/unserviceable response and provider failure.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Initial city/phased rollout are confirmed but exact Chennai service zones and map provider remain open.

### CUS-IMP-009 — Implement profile and address book
- **Module/objective:** Account/location; manage customer profile and delivery addresses needed by checkout.
- **Scope:** Profile read/update within confirmed editable fields; list/create/edit/delete address, default selection, coordinate/landmark capture and ownership-safe empty/error states.
- **Dependencies:** CUS-IMP-007, CUS-IMP-008.
- **Backend/API dependencies:** BE-PROV-CUSTOMER-PROFILE, BE-PROV-ADDRESS.
- **Screens:** CUS-PROFILE-001, CUS-ADDRESS-001.
- **Acceptance:** Address list is server-owned; user can set exactly one default atomically; address ceiling of 20 is enforced; coordinate and serviceability status are retained; unauthorized IDs reveal no other customer data.
- **Tests:** CRUD, default swap/delete promotion, maximum count, ownership/IDOR and validation failures.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Address-field requiredness and geocoding behavior must follow approved contract, not prototype-only fields.

## Phase 2 — Real discovery and catalogue

### CUS-IMP-010 — Integrate outlet-aware merchant discovery
- **Module/objective:** Discovery; show eligible merchants/outlets using real backend data.
- **Scope:** Query nearby outlets by selected location, department and filters; render loading, empty, error and retry states; preserve selected location.
- **Dependencies:** CUS-IMP-008, CUS-IMP-003.
- **Backend/API dependencies:** BE-PROV-DISCOVERY, BE-PROV-OUTLET-READ.
- **Screens:** CUS-HOME-001, CUS-OUTLET-001.
- **Acceptance:** Results are server-filtered for active/serviceable outlets; outlet identity, distance, hours and availability use returned values; no mocked or HQ-substituted outlet data.
- **Tests:** Query/filter parameters, empty results, stale location, API failure and outlet-specific display.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Rating, distance and operating-hours semantics need approved API fields; do not fabricate missing values.

### CUS-IMP-011 — Build department feeds, categories and search
- **Module/objective:** Discovery; enable browsing across confirmed launch departments.
- **Scope:** Department home/feed sections, category tree navigation, search, filters and result pagination using backend query state.
- **Dependencies:** CUS-IMP-004, CUS-IMP-010.
- **Backend/API dependencies:** BE-PROV-CATALOG-READ, BE-PROV-SEARCH.
- **Screens:** CUS-HOME-001, CUS-CAT-001, CUS-SEARCH-001; CUS-SEARCH-002 only if its proposed status is approved.
- **Acceptance:** Product and merchant results respect department, location, outlet, category and availability; search/filter state can be cleared and recovers after errors.
- **Tests:** Department/category mapping, pagination, filters, no-result state and proposed-screen gate.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Grocery is outside initial launch scope; do not expose it as launch-ready without a scope decision.

### CUS-IMP-012 — Implement outlet selection and outlet-specific storefront
- **Module/objective:** Storefront; resolve products, prices, hours and stock for the selected outlet.
- **Scope:** Outlet picker, branch switch confirmation when cart is populated, category/product listing, outlet detail and operating-state display.
- **Dependencies:** CUS-IMP-010, CUS-IMP-011.
- **Backend/API dependencies:** BE-PROV-OUTLET-READ, BE-PROV-STOREFRONT.
- **Screens:** CUS-OUTLET-001, CUS-STORE-001, CUS-PRODUCT-001.
- **Acceptance:** Every product/price/availability is outlet-scoped; switching outlet never silently reinterprets a populated cart; closed outlet state is explicit and checkout-blocking.
- **Tests:** Multiple outlets, inactive/closed outlet, branch switch with empty/populated cart and stale storefront cache.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Sister-branch behavior and outlet selection defaults must match approved serviceability policy.

### CUS-IMP-013 — Specify and verify the limited Merchant catalogue dependency
- **Module/objective:** Cross-app dependency gate; define the minimum real catalogue capability Customer needs without duplicating Merchant implementation tasks.
- **Scope:** Map approved Customer contract fields to the Merchant plan's bounded product/category, sale-unit/quantity-mode, variant/customization, outlet assignment, price and availability authoring tasks; record the canonical dependency IDs and verify a publish/read path when those tasks are delivered.
- **Dependencies:** CUS-IMP-002; coordinate with Customer Phase 2/3.
- **Backend/API dependencies:** BE-PROV-CATALOG-WRITE; MER-PROV-CATALOG-AUTHORING (canonical ID pending).
- **Screens:** Merchant authoring screens are external dependencies; Customer consumes their published data via CUS-IMP-011/012.
- **Acceptance:** The Merchant plan owns and implements the bounded authoring slice; Customer requirements and contract are traceable to it; Customer integration is blocked only on those required fields and behaviors, not on completing the Merchant App.
- **Tests:** Dependency/contract traceability now; when available, verify authoring validation, outlet scoping, publish/read round trip and Customer-visible availability/pricing.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Do not implement Merchant UI or duplicate shared backend tasks in this Customer task; await canonical Merchant task IDs and final product contract.

## Phase 3 — Product variants and customization

### CUS-IMP-014 — Finalize category-aware customization contract and validation
- **Module/objective:** Product selection; lock approved category-specific quantity and option rules before UI implementation.
- **Scope:** Model fixed packs, variable quantities, measured quantities where applicable, sale units, precision/step/min/max, variants, required/optional groups and outlet overrides.
- **Dependencies:** CUS-IMP-002, CUS-IMP-013.
- **Backend/API dependencies:** BE-PROV-CUSTOMIZATION-CONTRACT, BE-PROV-CATALOG-WRITE.
- **Screens:** CUS-PRODUCT-001.
- **Acceptance:** Contract distinguishes fixed and variable amounts, supports measured sale units only for approved categories, defines variant pricing/availability and rejects invalid combinations server-side.
- **Tests:** Contract examples and boundary matrix by approved category; reject unapproved assumptions.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Category applicability, precision and bounds remain decisions; design examples stay provisional until approved.

### CUS-IMP-015 — Build product option and quantity selection
- **Module/objective:** Product detail; allow valid product configuration with transparent units and prices.
- **Scope:** Fixed quantity/package selection, variable/measured amount controls where allowed, sale-unit labels, variants, customization groups and live price explanation.
- **Dependencies:** CUS-IMP-004, CUS-IMP-012, CUS-IMP-014.
- **Backend/API dependencies:** BE-PROV-PRODUCT-DETAIL, BE-PROV-PRICE-QUOTE.
- **Screens:** CUS-PRODUCT-001.
- **Acceptance:** Controls reflect category/outlet contract; unsupported quantity modes are absent; min/max/step/precision and required choices are enforced; displayed totals distinguish unit and variant price.
- **Tests:** Fixed/variable/measured modes, unit conversion/precision, required selections, variant price delta and unavailable variant.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Never infer that every product supports weight or arbitrary fractional quantities.

### CUS-IMP-016 — Validate configured product before add-to-cart
- **Module/objective:** Product/cart boundary; ensure a valid, current configuration enters the cart.
- **Scope:** Submit selected outlet/product/variant/options/quantity to backend validation or authoritative quote; handle changed price, stock and outlet availability before confirming addition.
- **Dependencies:** CUS-IMP-015.
- **Backend/API dependencies:** BE-PROV-CART-VALIDATE, BE-PROV-PRICE-QUOTE.
- **Screens:** CUS-PRODUCT-001, CUS-CART-001.
- **Acceptance:** Invalid configurations cannot be added; server values replace client calculations; changed price requires explicit acknowledgment; recoverable failure preserves the user's selections.
- **Tests:** Invalid category rules, stale price, stock race, outlet closure, timeout and retry without duplicate line.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Validation endpoint and quote lifetime await approved backend contract.

## Phase 4 — Cart and reconciliation

### CUS-IMP-017 — Implement single-outlet cart and line identity
- **Module/objective:** Cart state; represent valid configured items for one selected outlet.
- **Scope:** Cart domain types/store, line identity for product+variant+options+sale unit, quantity edits/removal/clear, persisted local guest state and cart summary.
- **Dependencies:** CUS-IMP-016.
- **Backend/API dependencies:** BE-PROV-CART-READ, BE-PROV-CART-WRITE; guest persistence contract if server-backed.
- **Screens:** CUS-CART-001, CUS-CART-002.
- **Acceptance:** One outlet per cart; distinct customizations remain distinct lines; quantities and money use precise contract types; no client-only mutation is presented as server-confirmed for an authenticated cart.
- **Tests:** Line merge identity, outlet switch, quantity bounds, remove/clear and guest persistence/restart.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Resolve guest cart storage and lifecycle in approved design; cart ownership remains distinct from query server state.

### CUS-IMP-018 — Reconcile guest cart on account transition
- **Module/objective:** Guest-to-account transition; apply the confirmed explicit choice when guest and account carts differ.
- **Scope:** Fetch authenticated cart after sign-in; compare outlet and contents; offer keep guest or keep account only when both are populated; retain both until choice; resume interrupted prompt.
- **Dependencies:** CUS-IMP-007, CUS-IMP-017.
- **Backend/API dependencies:** BE-PROV-CART-READ, BE-PROV-CART-RECONCILE.
- **Screens:** CUS-CART-001, CUS-CART-002, CUS-AUTH-002.
- **Acceptance:** If only one cart has items, keep it; if both are populated, do not auto-merge and require explicit keep-choice; preserve both until confirmed; interrupted reconciliation reappears without losing either cart.
- **Tests:** Four empty/populated combinations, different outlets, cancellation, app restart during prompt and server conflict.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** This is a one-time identity-transition decision and must not be conflated with authenticated cross-device synchronization.

### CUS-IMP-019 — Synchronize authenticated cart across devices and lifecycle
- **Module/objective:** Cart sync; make the backend the source of truth for an account cart.
- **Scope:** Confirmed add/update/remove/clear mutations, optimistic/in-flight feedback policy, query invalidation, refresh on cart open/foreground/reconnect, and convergence after concurrent device edits.
- **Dependencies:** CUS-IMP-017, CUS-IMP-018.
- **Backend/API dependencies:** BE-PROV-CART-READ, BE-PROV-CART-WRITE, BE-PROV-CART-VERSION.
- **Screens:** CUS-CART-001, CUS-CART-002, CUS-PRODUCT-001.
- **Acceptance:** Authenticated server state wins; mutation failure restores last confirmed state; concurrent changes converge to latest accepted backend state; offline mutations are not queued; refresh does not duplicate or erase accepted edits.
- **Tests:** Two-device add/edit/remove races, stale version, retry/timeout, foreground/reconnect refresh and failed mutation rollback.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Versioning/conflict semantics must be defined by backend contract; do not store duplicated server cart in Zustand.

### CUS-IMP-020 — Reconcile cart against outlet, price and inventory events
- **Module/objective:** Cart validation; show current orderability and preserve intent when catalogue state changes.
- **Scope:** Refresh or invalidate cart/catalogue on backend inventory events and foreground/open; represent unavailable/zero stock, insufficient stock, merchant max, price changes and closed outlet separately.
- **Dependencies:** CUS-IMP-012, CUS-IMP-019.
- **Backend/API dependencies:** BE-PROV-CART-VALIDATE, BE-PROV-INVENTORY-EVENT, BE-PROV-OUTLET-STATUS.
- **Screens:** CUS-CART-001, CUS-CART-002, CUS-OUTLET-001.
- **Acceptance:** Zero-stock/unavailable lines stay visible with reason but are excluded from order/totals and do not block other valid items; insufficient positive stock/max retains selected quantity and blocks order until reduced; closed outlet retains cart and blocks checkout; price increase requires item-specific acknowledgement, decrease auto-applies; failed refresh/mutation preserves last confirmed cart.
- **Tests:** Each availability state, event then REST refresh, lost event/foreground recovery, price changes, closed outlet and partial availability.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Event delivery is a refresh signal, not authority; REST revalidation is required and no offline cart write queue is permitted.

## Phase 5 — Checkout, payment and order placement

### CUS-IMP-021 — Build server-authoritative checkout quote and address recheck
- **Module/objective:** Checkout; produce a fresh valid quote from the selected outlet, cart and deliverable address.
- **Scope:** Address selection/review, serviceability recheck, line validation, pricing breakdown, fees/tax, quote expiry and changed-amount confirmation.
- **Dependencies:** CUS-IMP-009, CUS-IMP-020.
- **Backend/API dependencies:** BE-PROV-CHECKOUT-QUOTE, BE-PROV-SERVICEABILITY, BE-PROV-PRICE.
- **Screens:** CUS-CHECK-001.
- **Acceptance:** Address is rechecked and fee recalculated before enabling placement; unserviceable location blocks placement but permits browse; failed quote/check preserves cart; totals are backend-derived; price increases require acknowledgement.
- **Tests:** Serviceable/unserviceable address, changed fee/price, expired quote, unavailable line, closed outlet and quote timeout.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Commercial, tax, delivery-fee and refund formulas remain launch decisions and block production checkout until approved.

### CUS-IMP-022 — Implement payment method selection and gated payment flow
- **Module/objective:** Payment; support confirmed method choices while protecting unresolved UPI operations.
- **Scope:** Payment method selection, COD flow and provider-neutral UPI presentation/hand-off only after legal, accounting, bank/provider and backend verification.
- **Dependencies:** CUS-IMP-021.
- **Backend/API dependencies:** BE-PROV-PAYMENT, BE-PROV-UPI (gated); payment provider decision.
- **Screens:** CUS-PAY-001, CUS-CHECK-001.
- **Acceptance:** COD and UPI are represented as confirmed methods; UPI cannot be activated for live collection until its mechanism and verification contract are approved; pending/failed/cancelled payment states cannot be shown as paid; retry is idempotent.
- **Tests:** COD, gated UPI, payment pending/failure/cancel/timeout, duplicate callback and app return from provider.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Payment mechanism and legal/accounting/provider validation are unresolved; do not infer a specific UPI app, deep link, collect or intent mechanism.

### CUS-IMP-023 — Place order with idempotency and stock reservation
- **Module/objective:** Order placement; atomically create an order from a validated quote without duplicate charges/orders.
- **Scope:** Submit address, outlet, accepted quote, payment choice and idempotency key; handle in-flight state, backend validation and reservation result.
- **Dependencies:** CUS-IMP-021, CUS-IMP-022.
- **Backend/API dependencies:** BE-PROV-ORDER-CREATE, BE-PROV-STOCK-RESERVATION, BE-PROV-IDEMPOTENCY.
- **Screens:** CUS-CHECK-001, CUS-ORDER-001.
- **Acceptance:** Backend revalidates price, stock, outlet open state, serviceability, limits and ownership; duplicate submissions resolve to one order; reservation and order commit are atomic; validation failures identify affected lines and preserve cart.
- **Tests:** Success, each backend rejection, stock race, double tap, network timeout with unknown outcome and same-key retry.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Order mutation is backend-owned; UI must not infer success from request dispatch or clear data on timeout.

### CUS-IMP-024 — Reconcile order result and cart preservation
- **Module/objective:** Checkout completion; clear or preserve cart strictly according to confirmed order outcome.
- **Scope:** Success receipt/navigation, cart cleanup, excluded-line cleanup on success, failed placement recovery and uncertain-outcome reconciliation before retry.
- **Dependencies:** CUS-IMP-023.
- **Backend/API dependencies:** BE-PROV-ORDER-READ, BE-PROV-CART-CLEAR.
- **Screens:** CUS-CHECK-001, CUS-ORDER-001, CUS-ORDERS-001.
- **Acceptance:** Confirmed success clears the entire cart, including previously excluded unavailable lines; failure preserves all last-confirmed cart contents; uncertain response queries by idempotency/order reference before retry; no duplicate order is created.
- **Tests:** Committed success, validation failure, payment failure, disconnect before/after commit, reconciliation and repeat navigation.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Client/backend commit ambiguity requires a queryable idempotency result and explicit pending state.

## Phase 6 — Order lifecycle and cross-app integration

### CUS-IMP-025 — Implement order history, detail and receipt
- **Module/objective:** Orders; let customers review their own orders and persisted purchase details.
- **Scope:** Paginated order list, status/amount/date summaries, order detail, itemized receipt and safe navigation to current tracking.
- **Dependencies:** CUS-IMP-024.
- **Backend/API dependencies:** BE-PROV-CUSTOMER-ORDERS, BE-PROV-ORDER-DETAIL.
- **Screens:** CUS-ORDERS-001, CUS-ORDER-001, CUS-ORDER-002.
- **Acceptance:** Server snapshots display purchased names, quantities, sale units and amounts; ownership is enforced; detail does not invent a historical event timeline where SRS excludes it.
- **Tests:** Empty/paginated history, detail ownership, cancelled/completed order snapshots and unavailable data recovery.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Reorder remains limited to explicitly approved behavior and must revalidate current outlet catalogue.

### CUS-IMP-026 — Implement live order tracking and delivery handoff states
- **Module/objective:** Tracking; present authoritative order progress and assigned delivery information.
- **Scope:** Current lifecycle progress, delivery partner details when assigned, map/location if approved, polling and reconnect/foreground REST refresh.
- **Dependencies:** CUS-IMP-025.
- **Backend/API dependencies:** BE-PROV-ORDER-STATUS, BE-PROV-DELIVERY-ASSIGNMENT, delivery location/provider decision.
- **Screens:** CUS-TRACK-001, CUS-ORDER-003.
- **Acceptance:** Customer sees only valid server transitions; stale/live update loss recovers by REST; no timeline is added to Order Details contrary to SRS; unavailable partner/map data has honest fallback states.
- **Tests:** Status progression, duplicate/out-of-order event, polling stop conditions, reconnect and no-assignment state.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Delivery assignment, location cadence and map provider are shared operational dependencies.

### CUS-IMP-027 — Enforce cancellation and delivery OTP visibility rules
- **Module/objective:** Order actions; expose only permitted cancellation and secure handoff information.
- **Scope:** Customer cancellation request before merchant acceptance; action state, pending/success/conflict handling; delivery OTP display lifecycle.
- **Dependencies:** CUS-IMP-026.
- **Backend/API dependencies:** BE-PROV-ORDER-CANCEL, BE-PROV-DELIVERY-OTP.
- **Screens:** CUS-ORDER-002, CUS-TRACK-001.
- **Acceptance:** Cancellation is available only before merchant acceptance and is backend-authorized; OTP is generated at placement, hidden until pickup and hidden after delivery; format is contract-driven, not assumed.
- **Tests:** State boundary race, rejected cancellation, duplicate request, OTP hidden before pickup/after delivery and session protection.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Refund effect of cancellation follows approved financial policy; OTP length/format remains unresolved.

## Phase 7 — Returns, issues, support and account

### CUS-IMP-028 — Implement return and order-issue submission
- **Module/objective:** Post-order operations; collect valid customer return/issue requests and evidence.
- **Scope:** Eligibility explanation, request reason, evidence capture/upload, submission state, status/reason display and retry-safe upload handling.
- **Dependencies:** CUS-IMP-025, CUS-IMP-004.
- **Backend/API dependencies:** BE-PROV-RETURNS, BE-PROV-ISSUES, BE-PROV-MEDIA-UPLOAD.
- **Screens:** CUS-RETURN-001, CUS-RETURN-002, CUS-ISSUE-001.
- **Acceptance:** Clothing return window is one day from delivery completion with maximum two attempts; food/meat uses issue/evidence flow and no physical return; eligibility and evidence limits come from backend policy; upload access is private and expiring.
- **Tests:** Eligible/ineligible windows, attempt limit, food/meat issue path, upload size/type/failure and duplicate submission.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Reasons, evidence rules and category mapping require approved policy; P1 classification does not defer this confirmed operational workflow.

### CUS-IMP-029 — Implement refund status and customer support resolution
- **Module/objective:** Post-order operations; make financial and support outcomes visible and acknowledged.
- **Scope:** Refund status/amount/method display, support request and conversation/status views, response updates, customer confirmation of proposed resolution and escalation/reopen path.
- **Dependencies:** CUS-IMP-028.
- **Backend/API dependencies:** BE-PROV-REFUNDS, BE-PROV-SUPPORT, BE-PROV-CASE-ACK.
- **Screens:** CUS-REFUND-001, CUS-SUPPORT-001, CUS-SUPPORT-002.
- **Acceptance:** Refund is never represented as completed before backend confirmation; support resolution is not final until customer confirmation; customer can see unresolved/pending/failure states and recover or escalate under approved policy.
- **Tests:** Refund pending/success/failure, ownership, duplicate confirmation, customer disagreement/reopen and support retry.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Refund formulas, timing, payment reversals and support SLAs are launch operations decisions; essential refunds/support remain release-critical.

### CUS-IMP-030 — Implement notifications and account settings
- **Module/objective:** Account; provide customer control and reliable entry points for order/support updates.
- **Scope:** Notification permission and preferences, notification inbox/read state if approved, deep-link routing, account settings and sign-out/session cleanup.
- **Dependencies:** CUS-IMP-007, CUS-IMP-025.
- **Backend/API dependencies:** BE-PROV-NOTIFICATIONS; push provider decision.
- **Screens:** CUS-NOTIFY-001, CUS-ACCOUNT-001, CUS-SETTINGS-001.
- **Acceptance:** Denied push permission does not block core flows; notification links verify ownership and current state; logout clears private cache/session without deleting the server cart or account data.
- **Tests:** Permission denied/granted, stale/deep links, read state, logout cache isolation and provider failure.
- **Priority/effort/status:** P1 / 2 FS / Not Started.
- **Risks:** Proposed settings/inbox screens and notification retention semantics need approval; order status remains available in-app without push.

## Phase 8 — Production hardening and release

### CUS-IMP-031 — Complete cross-app order lifecycle integration
- **Module/objective:** Integration; verify Customer behavior against Merchant, Delivery Partner and Admin operational actions.
- **Scope:** End-to-end scenarios for catalogue publication, order acceptance/preparation, delivery assignment/handoff, cancellation, issue/return, support resolution and refund state propagation.
- **Dependencies:** CUS-IMP-013, CUS-IMP-023–029; MER-PROV-ORDER-OPS, DEL-PROV-FULFILMENT, ADM-PROV-SUPPORT-REFUND.
- **Backend/API dependencies:** Canonical shared backend tasks pending across order, delivery, support and refund domains.
- **Screens:** Customer order, tracking, return, issue, refund and support screens.
- **Acceptance:** Customer-visible state and amounts match backend records and other apps; permissions, idempotency and retry/concurrency behavior hold across lifecycle; no essential operational path is missing.
- **Tests:** Multi-role end-to-end scenarios with failure injection and reconciliation checks.
- **Priority/effort/status:** P0 / 3 FS / Not Started.
- **Risks:** This task tests integration; implementation of Merchant/Delivery/Admin functionality stays in their plans.

### CUS-IMP-032 — Complete security, accessibility, reliability and regression gates
- **Module/objective:** Quality; establish release evidence for Customer critical workflows.
- **Scope:** Auth/session and ownership review, secure media access, accessibility/usability, offline/error recovery, performance/crash monitoring and regression coverage.
- **Dependencies:** CUS-IMP-031.
- **Backend/API dependencies:** BE-PROV-SECURITY-OBSERVABILITY; production SLOs and retention policy.
- **Screens:** All P0 and launch-required P1 screens.
- **Acceptance:** No client-authoritative price/stock/eligibility/permissions; private data isolation passes; critical workflows meet approved performance/recovery targets; loading/empty/error/success states and accessibility checks pass.
- **Tests:** Automated regression suite, security/authorization checks, network interruption and supported-device review.
- **Priority/effort/status:** P0 / 3 FS / Not Started.
- **Risks:** SLOs, supported OS/device matrix and retention rules must be set before sign-off.

### CUS-IMP-033 — Prepare and verify production release
- **Module/objective:** Release; produce signed, monitored Customer builds with launch operations ready.
- **Scope:** Environment/build configuration, store metadata/assets, privacy disclosures, production credentials, crash/error monitoring, rollback/update procedure and operational support readiness.
- **Dependencies:** CUS-IMP-032; approved launch decisions in Customer master plan.
- **Backend/API dependencies:** Production service endpoints and provider credentials; BE-PROV-RELEASE-OPS.
- **Screens:** Whole application.
- **Acceptance:** Supported iOS/Android production builds install and pass smoke/regression checks; service zones, fees/taxes, refund/payment policies and support procedures are configured; no unresolved launch blocker is represented as live capability.
- **Tests:** Build/signing verification, install/smoke test, production-like end-to-end checkout and rollback/update rehearsal.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Store approval timing, provider readiness and open commercial/legal decisions can delay launch.
