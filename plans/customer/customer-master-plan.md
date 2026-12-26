# Lahm — Customer App Master Plan

## 1. Executive Overview

The Customer App is Lahm’s customer-facing marketplace for discovering eligible outlets, browsing Food, Meat and Clothing, placing and tracking orders, and getting support. It serves guests as well as registered customers, with registration required at checkout rather than app launch.

The first launch is limited to selected service areas of Chennai. Grocery is excluded. The current payment-method baseline is COD and UPI; the UPI collection and verification arrangement is not yet approved for production.

The app is one client of the shared NestJS platform. The backend remains authoritative for serviceability, catalogue and inventory, prices, checkout quotes, orders, payment status, refunds and permissions. The app must integrate with the Merchant App, Delivery Partner App and Admin Web through stable backend contracts.

The repository’s Customer App has been cleaned back to its Expo scaffold, with app configuration retained. Development should rebuild the features incrementally on that baseline. The existing `context/plan.md` contains older scope and sequencing; reconcile it with this master plan before using it as the active Customer App roadmap.

## 2. Scope and Functional Architecture

| Module | Responsibilities and main workflows | Dependencies and screen coverage |
| --- | --- | --- |
| App shell and navigation | Bootstrap session and local preferences; provide Home, Orders and Account top-level navigation, with nested discovery, product, cart, checkout and order flows. Guest access remains available. | Expo Router, session APIs, local preferences; App Launch / Session Bootstrap. |
| Location and serviceability | Search or select a map location; manage saved addresses; check address and outlet eligibility; allow browsing when an address is unserviceable, while blocking order placement for it. | Address, geocoding and service-area APIs; Location Selector, Add/Edit Address, Saved Addresses. |
| Discovery and catalogue | Browse Food, Meat and Clothing; find eligible outlets and products; present outlet ordering status, current availability and backend-provided prices. | Categories, search, outlet and catalogue APIs; Home, Category Results, Search, Search Results & Filters, Outlet Listing, Outlet Storefront. |
| Product selection | Present product details, variants, attributes, customization groups and options according to the resolved catalogue contract. Preserve valid selections into the cart. The contract must distinguish sellable variants from choices applied to a variant and support category-specific quantity validation. | Merchant-authored catalogue, outlet variant pricing/availability and customization rules; Product Details & Choices. |
| Identity and account | Authenticate by SMS OTP at checkout; collect and manage customer name; restore sessions; handle logout and account data safely. | OTP, profile and session APIs; Phone Entry, OTP Verification, Required Customer Details, Account & Profile, Settings. |
| Cart | Keep guest-to-account reconciliation separate from authenticated account-cart synchronization. Enforce one outlet per cart; preserve cart selections through validation and recoverable failures; distinguish unavailable items, insufficient stock and closed outlets. | Catalogue, inventory, cart APIs and persistence; Cart, Guest / Account Cart Choice. |
| Checkout and order placement | Confirm address and serviceability; obtain a backend quote; show applicable charges, taxes and COD/UPI choice; acknowledge price changes; submit the order safely and recover from failures. | Quote, order, inventory-reservation and payment APIs; Checkout, Order Placement Result. |
| Orders and tracking | Display active and previous orders, current status, permitted actions, fulfilment proposals, delivery progress and authorized partner location. | Order lifecycle, merchant fulfilment, delivery assignment, status and location APIs; Order History, Order Details, Fulfilment Proposal Review, Live Delivery Tracking, Payment Details. |
| Returns, issues and support | Submit eligible Clothing returns; report Food/Meat issues with evidence; track refunds; manage support conversations and ticket resolution confirmation. | Return, refund, upload and support APIs; Return Request/Details, Issue & Refund Evidence, Refund Destinations, Support List/Details. |
| Notifications | Register push tokens, display notification history and refresh relevant server data after events. | Notification and push services; Notifications and relevant order screens. |

The app displays business state and gathers customer intent. It does not decide authoritative prices, stock, eligibility, payment success, order transitions or authorization.

## 3. Application Architecture

Use the existing Expo, React Native and TypeScript baseline with NativeWind, subject to compatibility verification against the retained Expo SDK and repository configuration. Keep the architecture aligned with the approved mobile design rather than introducing new frameworks.

- Keep Expo Router files as thin route bridges. Organize screens, hooks and domain behavior by feature.
- Use TanStack Query for backend-owned data: catalogue, outlet availability, addresses, authenticated cart, quotes, orders, support, refunds and notifications. Use targeted invalidation or refetch after mutations.
- Use Zustand for client-owned interaction state, including the device-local guest cart and transient UI state. The authenticated account cart is server-owned and queried/mutated through TanStack Query; synchronize it across authenticated devices without allowing stale local state to overwrite newer server-confirmed changes.
- Keep session credentials in the project’s secure storage path. Guest-cart persistence must survive ordinary app restarts, remain non-authoritative and be revalidated before checkout.
- Use the shared API package for a typed client, authentication, error mapping and query configuration. Final routes and request/response types must come from the reviewed OpenAPI contract, not be inferred from screens.
- Treat authenticated cart updates and inventory changes as distinct synchronization concerns. While an authenticated cart is open, reflect backend-confirmed cart changes from other devices; resolve concurrent updates to the latest accepted server state. Refresh cart and inventory data through REST when opening the cart, returning to the foreground, restarting after an interrupted operation, or reconnecting. Treat authorized WebSocket inventory events as prompts to refresh/reconcile, not as the source of truth; recover missed events through REST. Do not queue cart mutations made offline.
- Use push notifications for background events. WebSockets, Redis and BullMQ remain recommendations until infrastructure and operational needs are confirmed.
- On network loss, preserve customer input and cart selections where safe, show operation status, and retry only when the operation’s idempotency and final outcome are understood. Never display an unconfirmed mutation as successful.
- Add structured, privacy-conscious logging and crash/error monitoring without recording OTPs, credentials, unnecessary personal data or sensitive payment details.

## 4. Screen and Navigation Coverage

The inventory defines Home, Orders and Account as the customer’s top-level navigation, with nested stacks for discovery, product, cart/checkout and order/support journeys. Authentication is required at checkout.

**P0 — launch-critical customer journey:** App Launch / Session Bootstrap; Delivery Location Selector; Add/Edit Address; Home / Discovery; Category Results; Search; Outlet Listing; Outlet Storefront; Product Details & Choices; Cart; Guest / Account Cart Choice; Checkout; Phone Entry; OTP Verification; Required Customer Details; Order Placement Result; Order History; Order Details; Fulfilment Proposal Review; Live Delivery Tracking; Payment Details.

**P1 — operationally important or supporting:** Search Results & Filters; Clothing Return Request and Details; Food/Meat Issue & Refund Evidence; Refund Destinations; Support Ticket List and Details; Notifications; Account & Profile; Saved Addresses; App Settings. Priority describes workflow order, not post-launch status. Confirmed first-launch return, refund, issue-reporting, support and notification workflows required to operate launch capabilities must be complete for release; they cannot be deferred solely because they are P1. Proposed or unresolved screen details remain subject to requirements review.

Fifteen Customer Stitch HTML designs are present. They are visual references, not proof of approval, and do not cover every inventory entry. Notable gaps include dedicated Home, Outlet Listing, Product Details/customization, Guest/Account Cart Choice, Payment Details, Refund Destinations, Support Ticket List, Saved Addresses, Notifications and Settings designs.

A source conflict needs to be reflected in UX review: the confirmed SRS says Order Details will not show a historical status timeline, while the screen inventory and Stitch design suggest an “Order Details & Timeline” view. Keep current delivery progress in the active tracking experience, and validate/update the detail-screen design before implementation. Do not assume the Stitch HTML overrides a confirmed requirement.

Unavailable outlets, empty carts, quote changes, stock conflicts, no service area, network errors, session expiry and cancellation unavailability are states within relevant screens unless UX validation shows a separate flow is necessary.

## 5. Backend and Data Dependencies

The API and database documents are reviewed logical baselines pending user approval; they are not final OpenAPI schemas or physical migrations. Validate each contract and ownership rule before implementing a dependent feature.

| Area | Backend capability and design status |
| --- | --- |
| Authentication and profile | OTP request/verification, sessions, profile and customer ownership are represented. OTP provider selection and some session/revocation details need validation. Confirmed OTP policy includes five-minute validity, 30-second resend cooldown, a maximum of five requests per rolling 15 minutes, five incorrect attempts per issued OTP, and invalidation of the prior OTP when a new one is issued. |
| Location and serviceability | Addresses, serviceability checks and service-area data are represented. Map/geocoding provider and exact initial Chennai service areas remain open; the latter blocks launch coverage decisions. |
| Catalogue and outlet discovery | Merchant-owned products, outlet listings, outlet-specific prices and availability are represented. Confirm final discovery/filter contract and data required for browse while unserviceable. |
| Variants and customization | The database has a preliminary normalized catalogue model and the API document a cross-app contract. The logical design includes outlet-specific sellable variants, prices, availability, sale units and quantity limits/steps. Exact category rules, fixed versus variable/measured quantity modes, precision, option rules, override limits and final schemas remain design decisions; do not treat examples as confirmed category policy. |
| Cart and checkout | One-outlet cart, explicit guest/account keep-choice, authenticated account-cart synchronization, validation, quote binding to customer/cart version/outlet/address/payment, and order-to-quote binding are represented. Final conflict, reconciliation and OpenAPI contracts need review. |
| Inventory and orders | Reservations, order snapshots, status history, cancellation and merchant fulfilment are represented. Confirm transaction boundaries, concurrency constraints, state transitions and timeout configuration before implementation. Cart behavior must distinguish zero-stock/unavailable items (excluded transparently), insufficient quantity (reduce before ordering that line), and a closed outlet (checkout blocked). |
| Payments and refunds | COD + UPI and payment/refund records are represented. Provider-neutral UPI collection/verification, refund formulas, taxes and commercial calculations remain open; do not activate an unapproved live UPI mechanism. |
| Delivery and tracking | Assignment, location updates, delivery OTP and REST recovery are represented. Confirm authorized location exposure, reconnection behavior and the delivery OTP format/length. |
| Returns, support and notifications | Return limits, Food/Meat issue reporting, uploads, customer-confirmed support closure and notification APIs are represented. Validate evidence constraints, retention, provider/retry behavior and final ownership rules. |

Required shared backend foundation includes authentication and authorization, auditability, typed/versioned API contracts, database ownership constraints, idempotency for critical commands, transactional order/inventory behavior, and a consistent error model. Use an outbox and background jobs where required by the validated workflow; avoid duplicating backend business rules in the app.

## 6. Development Phases

Complete phases incrementally, integrating each with its backend prerequisites. Do not build all four apps in parallel. Phase 2 needs only a limited Merchant catalogue-authoring dependency: the capability required to create real canonical products and outlet listings for Customer discovery. Phase 3 extends that slice only as needed for variants, quantity rules, outlet pricing/availability and customization. This does not require completing Merchant onboarding, dashboard, order operations, earnings, settings or the rest of the Merchant App.

| Phase | Objective, modules and prerequisites | Deliverables, tests and completion criteria | Effort |
| --- | --- | --- | --- |
| 0. Contract and app foundation | Reconcile the active roadmap with the cleaned app scaffold. Review architecture/API/database approval status; establish the Customer app shell, navigation, design tokens, API/query foundation, error handling and build checks. Backend prerequisites: agreed API versioning, auth/serviceability/catalogue contracts and environment configuration. | Customer app boots from retained Expo configuration; routes and feature boundaries are established; API error/session behavior is testable; supported build and type checks pass. | Medium |
| 1. Guest access, identity and location | Implement bootstrap, guest browsing access, address selection/management, serviceability states, OTP checkout authentication, profile completion and session handling. Backend prerequisites: OTP policy, address/profile APIs, service-area checks and secure session lifecycle. | Guest can browse without registration; address can be selected and checked; unserviceable state does not block browsing but blocks checkout; OTP rate limits and interrupted session flows behave as specified. | Medium–High |
| 2. Real discovery and catalogue | Deliver category, search, outlet listing/storefront and product detail foundations. Provide only the limited Merchant catalogue-authoring capability needed to create real products and outlet listings; the full Merchant App is outside this dependency. Backend prerequisites: real category/outlet/product data, outlet availability and pricing APIs. | Customers browse backend data for the three launch categories; unavailability and ordering status are clear; no fake production catalogue is used; the limited authoring capability and Customer catalogue round-trip real data. | High |
| 3. Variants and customization vertical slice | Resolve and implement one shared product-selection contract across backend, database, the limited Merchant catalogue configuration and Customer selection. Cover variant and option rules before expanding category coverage. | Contract supports fixed-pack quantities and can represent variable/measured quantities where approved for a product/category; outlet-specific variant price, sale unit, availability and configured quantity limits/steps are validated. Food, Meat and Clothing cases preserve selections and price adjustments in cart; backend rejects invalid combinations; order snapshot design is validated. Exact category modes and precision remain open until confirmed. | High / critical path |
| 4. Cart and reconciliation | Build local guest cart, explicit guest-to-account keep-choice, and authenticated server-owned cross-device cart synchronization as separate flows. Cover one-outlet enforcement, persistence, backend validation, inventory refresh/events and recoverable updates. Backend prerequisites: cart versioning, ownership, reconciliation and validation APIs. | Guest and account carts are never merged; when both have items, preserve both until explicit choice, and resume the choice if interrupted; if only one has items, retain it without prompting. Authenticated changes synchronize only after backend confirmation; stale/concurrent updates converge to the latest accepted server state. Unavailable/zero-stock items stay visible with a reason, are excluded from totals/order lines, and do not block ordering remaining items. Quantity above current stock or merchant limit stays visible and blocks ordering until reduced; a closed outlet keeps its cart contents but blocks checkout. Price rises require item-specific acknowledgement; decreases apply automatically. Failed or offline mutations show an error and retain the last confirmed cart; offline changes are not queued. | High |
| 5. Checkout, payment selection and order placement | Build backend quote review, address/outlet revalidation, fees/taxes display, COD/UPI selection and idempotent order submission. Backend prerequisites: confirmed quote/order contracts, reservations, financial formulas and approved payment handling. | Quote is bound to current inputs and backend revalidates prices, stock, availability, quantity rules and outlet status atomically. Disable repeated submission while in flight. On confirmed success, navigate to confirmation and clear the entire cart, including excluded items. On failure preserve the cart unchanged; if outcome is uncertain, reconcile server state before retrying or clearing. Stock reservation and rollback are verified. UPI live collection remains gated until approval. | High / release-critical |
| 6. Order lifecycle, tracking and cross-app integration | Deliver order history/details, cancellation before merchant acceptance, fulfilment proposals, active tracking, delivery OTP visibility and notifications. Integrate Merchant acceptance/proposals, Delivery pickup/completion and Admin interventions as each becomes available. Backend prerequisites: state machine, assignment/location events, ownership checks and authorized OTP workflow. | Customers see backend-authoritative state; only pre-acceptance self-cancellation is offered; proposals require customer approval/rejection; OTP appears only after pickup and hides after delivery; reconnect/resync and each app-to-app checkpoint pass. | High |
| 7. Returns, issues, support and account completion | Deliver eligible Clothing return requests/status, Food/Meat issue evidence, refund destination/status, support messaging and customer resolution confirmation, notifications, account and settings completion. These confirmed operational workflows are release scope where applicable, not optional follow-up work due to P1 labels. Backend prerequisites: return/refund rules, uploads, ticket state/ownership and notification contracts. | Clothing returns enforce the one-day submission window and two-attempt limit; Food/Meat use issue reporting rather than physical returns; refunds remain traceable through the approved review/processing workflow; resolved tickets close only after customer confirmation; evidence and refund state are access-controlled. | Medium–High |
| 8. Production hardening and release readiness | Complete cross-device regression, performance/security/accessibility review, store builds and operational monitoring. Quantitative non-functional targets must be set during system design. | All completion criteria in section 14 are met; production UPI and financial launch gates are explicitly satisfied or the release scope is formally changed. | High |

## 7. Product Customization Development Strategy

Treat customization as a cross-app vertical slice and a critical dependency, not a presentation-only task.

1. Validate the logical database model and product API contract, including product/variant identity, outlet-specific price and availability, option selection constraints, sale units, quantity precision/steps/limits and immutable order snapshots.
2. Define only the Merchant catalogue-authoring capability required to create canonical products/variants and configure outlet-specific sellable variants, prices, availability and permitted customization settings. This is a dependency slice, not the complete Merchant App.
3. Ensure the contract can express fixed packs and variable/measured quantities where allowed, with category-appropriate units and quantity rules. Food portions/add-ons, Meat packs or configured measured quantities/preparation choices, and Clothing size/colour variants are design examples, not confirmed category-specific policy. Confirm which modes apply before treating them as release requirements.
4. Build Customer selection from backend-provided definitions. Cover products with no options, variants/attributes, required or optional groups, single/multiple selection, min/max constraints, priced options and unavailable variants/options.
5. Validate outlet ownership, variant/option availability, selection rules, quantity step/min/max and current prices on cart mutations and checkout. The client displays backend prices; it does not calculate authoritative totals.
6. Preserve valid selections into cart and immutable order snapshots. Test all three categories, fixed and permitted variable quantity cases, outlet-specific price/availability changes, boundaries, stale selections and post-purchase catalogue edits.

Status: CUS-F06 establishes the product-selection/customization area. The database/API documents propose a normalized contract with outlet-specific variant pricing/availability, sale units, quantity steps/limits, option rules and order snapshots; they remain logical designs pending approval. Exact category-to-mode mapping, whether measured quantities are enabled for any given product, units/precision, and permitted outlet overrides remain unresolved and must not be presented as confirmed policy.

## 8. Cross-Application Integration

Test integration continuously as the corresponding phases are delivered:

- **Customer places order → Merchant receives it:** verify order ownership, outlet scoping, item/variant/customization snapshots, quote totals and duplicate-submission protection.
- **Merchant accepts, rejects or proposes changes → Customer sees the result:** verify permitted state transitions, reason display, customer approval/rejection, timeout handling and stock reservation/release.
- **Merchant marks ready → delivery assignment begins:** verify the backend controls assignment and all relevant views refresh from authoritative state.
- **Delivery Partner accepts and picks up → Customer tracking updates:** verify current partner identity, authorized location, pickup state and OTP visibility timing.
- **Delivery Partner verifies customer OTP → order completes:** verify server-side OTP validation, one-time completion, OTP hiding, delivery timestamp and synchronized status.
- **Admin intervenes → Customer sees appropriate outcome:** verify cancellation/refund status, reason visibility and audit history without exposing internal-only data.

Use authenticated WebSocket events where selected for timely updates, with REST resynchronization on reconnect. Do not defer all end-to-end integration testing until the end.

## 9. Testing and Quality Assurance

Run phase-level tests alongside implementation and retain them in the release regression suite.

- **Unit and component:** validation, selection constraints, price-change presentation, cart controls, loading/error/empty states, accessibility labels and theme behavior.
- **API and contract:** generated/validated client types against OpenAPI; permissions, ownership, error contracts, idempotency and version conflicts.
- **Navigation and sessions:** guest browsing, checkout authentication, returning session, expiry, logout, interrupted cart choice and protected account screens.
- **Cart and checkout:** one-outlet rule; guest/account choice on authentication from any screen; no merge; authenticated cross-device add/update/remove/clear; simultaneous updates and stale responses; app restart/foreground refresh; inventory event refresh and reconnect reconciliation; offline mutation refusal; unavailable items excluded with inline reason and recalculated amounts; insufficient stock/limit versus zero stock; closed outlet; price increases/decreases; quote expiry; address change; repeated submission; successful full-cart clear; failed/uncertain placement preservation and reconciliation.
- **Catalogue/customization:** all three categories; no-option product; variant prices and outlet availability; fixed packs; variable/measured quantities only where configured and approved; sale units, precision, step/min/max boundaries; variant and option combinations; required/optional groups; single/multiple choice; permitted outlet overrides; stale or unavailable selections.
- **Order lifecycle:** cancellation before acceptance only; rejection and timeout; fulfilment proposal approval/rejection; reservation release; status ordering; ownership isolation; OTP visibility and verified delivery.
- **Payments/refunds:** COD and UPI status display; unapproved UPI collection disabled; duplicate collection/refund prevention; refund review and manually recorded outcome; no fictitious COD refund.
- **Returns/support:** Clothing eligibility window and attempt limit; Food/Meat evidence flow; upload failure; ticket messaging, customer-confirmed closure and reasoned reopening.
- **Integration and resilience:** Customer–Merchant–Delivery–Admin checkpoints; out-of-order or missed events; reconnect and REST resync; provider timeouts; push token invalidation; offline reads and mutation recovery.
- **Non-functional:** security/authorization, privacy, performance under agreed targets, concurrency, supported-device behavior, accessibility and usability review.

## 10. Security, Reliability and Performance

- Store session secrets securely; never log OTPs, tokens or sensitive payment data.
- Enforce authentication, customer/order ownership and role permissions on the backend. Hiding a button in the app is not an access control.
- Request location permission only when the customer uses location-based features. Limit partner access to customer details to the active operational need.
- Use authorized upload flows for evidence, validate file type/size server-side, and protect stored media with access controls and retention rules.
- Use server idempotency and transactional inventory/order controls for order placement and other critical mutations. The client must handle uncertain outcomes by checking server state before retrying.
- Invalidate or refresh cached data after mutations and on relevant realtime events. Never treat an event payload as a durable source of truth.
- On reconnect, refresh active cart/order data and show the latest server state. Avoid displaying stale location as live.
- Define quantitative latency, availability, concurrency, backup and recovery targets during system design; the requirements baseline intentionally leaves numeric targets open.

## 11. Development Dependencies and Critical Path

**Shared foundations:** stable API versioning/OpenAPI, authentication and ownership, serviceability, catalogue ownership, price/inventory authority, idempotency, audit and error contracts.

**Critical path:** real Merchant-authored product catalogue → approved variants/customization contract → Customer cart validation → checkout quote/reservation → order lifecycle and cross-app tracking.

**Launch-blocking decisions:** exact Chennai service areas; approved UPI collection and verification model; commercial/tax/fee formulas; refund and financial adjustment calculations; required legal/regulatory review.

**Can be completed behind a gate:** customer UPI presentation and payment details can be built against an abstract payment status contract, but live collection or provider-specific flows must remain inactive until approved. Search filters and some preferences may be deferred if they are only proposed and core discovery/order workflows remain complete. P1 is not a deferral authorization: confirmed first-launch return, refund, issue-reporting, support, notification and other operational workflows must be completed before release unless an explicitly approved operational alternative covers them.

## 12. Effort Estimates and Milestones

Effort is relative for a small engineering team; no calendar dates are assumed.

- **Medium:** app shell and shared client foundation; basic account, address and serviceability flows.
- **High:** catalogue/discovery integration, cart synchronization and checkout integrity.
- **High / highest risk:** product customization vertical slice, inventory reservation, payment and financial handling, realtime tracking and cross-app order transitions.
- **Medium–High:** returns, refunds, support, notification history and evidence workflows.
- **High:** production hardening across device/network conditions and approved providers.

Milestones are: **Customer foundation usable; real catalogue browsing; customization-to-cart vertical slice; quoted order placement; cross-app fulfillment and tracking; after-sales workflows; production-ready Customer App.** A milestone is complete only when its backend dependency and acceptance tests pass, not when its screens are merely present.

## 13. Risks and Open Decisions

| Issue | Status and impact | Recommended action / blocking effect |
| --- | --- | --- |
| UPI collection and verification | Payment method confirmed; operating model/provider validation unresolved. Affects payment instructions, delivery collection and refunds. | Keep provider-neutral and inactive until legal/accounting and bank/provider validation. **Launch blocker for UPI.** |
| Chennai service zones | Initial city and phased rollout are confirmed; exact zones are open. Affects serviceability and eligible discovery. | Approve initial service-area data and operational ownership. **Launch blocker.** |
| Commercial, tax and refund formulas | Required for accurate quote, order and financial records; not approved. | Confirm formulas and line-level snapshots before enabling affected production checkout/refund flows. **Launch blocker.** |
| Product customization contract | Preliminary normalized model and logical API exist; fixed/variable quantity modes, measured quantity by product/category, sale units, precision and category rules are not confirmed as business policy. | Review DB/API contract with the limited Merchant catalogue-authoring slice before building the vertical slice. Treat fixed-pack/measured examples as design proposals until category applicability is confirmed. **Blocks complete customization; critical path.** |
| Order detail timeline | SRS confirms no historical timeline on Order Details; inventory and Stitch naming imply one. | Keep live progress in tracking; reconcile the detail screen design before implementation. |
| Delivery OTP format | OTP is generated at placement, hidden until pickup and hidden after delivery; format/length is not established in the confirmed requirement reviewed. | Confirm code format and abuse controls in the API contract. Do not copy a prototype’s digit count as a business rule. |
| API/database approval | Logical designs are reviewed but pending user approval; neither is a final OpenAPI or physical schema. | Approve and trace contracts before feature implementation; validate migrations and constraints against actual workflows. |
| Map, SMS, push and upload providers | Provider selections and operational settings remain open. | Select providers and failure/retry policies during integration planning; block only dependent live capability. |
| Screen visual approval | Inventory status does not mean a screen’s visual design is approved; HTML coverage is partial. | Review and update missing or conflicting screens as their phases approach. |
| Legacy execution roadmap | Existing `context/plan.md` contains older sequencing/scope. | Reconcile it to this plan before treating checkboxes as current Customer App requirements. |

**Superseded:** COD-only is historical. The current baseline is COD + UPI. Grocery is outside initial launch scope.

## 14. Customer App Completion Criteria

**Development complete** when all confirmed first-launch P0 and P1 customer workflows are implemented; P1 status alone has not been used to defer an essential return, refund, issue, support or operational flow. Proposed or unresolved capabilities are included only after their status is decided. All screen states have loading, empty, error and recovery behavior; backend contracts are typed and integrated; catalogue selections, cart, quote and order snapshots preserve valid data; and required automated tests pass.

**Integration ready** when the Customer App passes end-to-end order scenarios with Merchant, Delivery Partner and Admin; status and amounts agree with backend records; idempotency, ownership and reservation rules hold under retries/concurrency; live updates recover through REST; and cancellation, fulfilment proposals, delivery OTP, support and refund states are consistent across apps.

**Production release ready** when:

- Launch service zones, fees/taxes, refund rules and legally validated payment operations are approved and configured.
- No production flow depends on fake data or client-authoritative pricing, stock, eligibility or permissions.
- Security, privacy, upload access, session protection and customer data isolation pass review.
- Performance, availability, backup and recovery targets set during system design are met.
- Supported iOS/Android builds, accessibility/usability review, crash/error monitoring and operational support procedures are ready.
- Store/release configuration and production provider credentials are verified, and the release regression suite passes.

## Assumptions and Defaults

- The local `design_phase_outputs` Markdown exports and Stitch HTML files are the referenced source set; no Notion access is required for this plan.
- Confirmed requirements outrank draft architecture, database/API designs and visual prototypes. Mark designs and recommendations as such until approved.
- The Customer App is developed first, with only the Merchant catalogue-authoring slice and other shared backend capabilities needed to unblock real customer workflows.
- No final database schema, complete API specification, provider choice, payment mechanism or unresolved business rule is invented in this master plan.

## Implementation Backlog and Codex Workflow

The complete dependency-ordered Customer task definitions are maintained in [Customer App Implementation Backlog](./customer-implementation-backlog.md). They map to the existing phases 0–8 and preserve their scope, sequence, effort levels and acceptance gates. The backlog uses `CUS-IMP-*` task IDs so task identifiers do not collide with existing `CUS-*` screen IDs.

Use the backlog as the task definition source and the separate [Implementation Progress Tracker](./implementation-progress-tracker.csv) for live task status. Choose one task per work session. Before implementation, Codex must read the referenced Lahm source documents, inspect current repository/Git state and verify dependencies. Implement only that task and necessary dependencies, add/update relevant tests, run applicable checks, and report changed files, verification and remaining blockers. Mark a task Completed only after its acceptance criteria pass.

`BE-PROV-*` references in the backlog are provisional Shared Backend/Platform dependencies because canonical backend task IDs do not yet exist in the local plans. They identify required capabilities, not completed work or permission to implement backend tasks inside the Customer backlog. Resolve them to canonical IDs when the Shared Backend and Platform Master Plan is prepared. `MER-PROV-*`, `DEL-PROV-*` and `ADM-PROV-*` similarly identify future cross-application dependencies.

All task statuses start as **Not Started** in the progress tracker. P1 is a workflow priority, not a deferral decision; confirmed launch-required returns, refunds, support and operational workflows remain release requirements. P2 or explicitly deferred features are excluded from the initial backlog unless their scope changes.
