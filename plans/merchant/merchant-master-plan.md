# Lahm — Merchant App Master Plan

## 1. Executive Overview

The Merchant App is one mobile app with two role-based experiences: **Merchant Owner** for parent-merchant and authorized outlet operations, and **Outlet Incharge** (called Outlet Manager in some design documents) for permitted work at assigned outlets. Lahm launches with Food, Meat and Clothing; Grocery is excluded.

The app supports the merchant-choice marketplace by letting merchants publish catalogue data, manage outlet-specific availability and stock, and fulfill customer orders. The backend remains authoritative for permissions, prices, stock, order state, financial calculations and audit history.

**Development sequence:** Shared Platform Foundation → Customer App → Merchant App → Delivery Partner App → Admin Web completion → integrated release readiness. The user confirmed Customer follows the shared foundation. Minimum service-area, approval and outlet controls needed by those stages belong in that foundation; the full Admin Web remains later. The current [overall platform plan](../overall-master-plan.md) still lists an Admin operational baseline as a separate stage before Customer, so that roadmap needs a separate consistency update.

The Merchant app currently has its Expo scaffold and project configuration, but its feature implementation has been cleaned out. Rebuild feature work incrementally and verify which shared catalogue-authoring capability is delivered during the Customer phase before extending it; do not assume it already exists.

## 2. Scope and Functional Architecture

| Module | Responsibilities |
| --- | --- |
| Authentication and onboarding | Owner sign-in, registration, business/outlet information, applicable documents, application status, rejection reasons and permitted resubmission. Pending, rejected or suspended accounts cannot perform operational actions. |
| Owner and outlet operations | Merchant-wide overview, authorized outlet selection, outlet details and outlet ordering controls. Support single- and multi-outlet merchants; make the selected outlet context explicit. |
| Incharge membership | Owner manages memberships and outlet assignments. Incharges operate only within their assigned outlet and permitted actions. |
| Product catalogue | Owner maintains canonical parent-merchant products, categories, descriptions and media. Deactivate products or listings without breaking historical order references. |
| Variants and customization | Configure canonical variants and customization definitions; configure sellable variants, price, quantity rules, availability and permitted option overrides per outlet. |
| Inventory | View outlet-level on-hand, reserved and available quantities; record stock receipts and manual adjustments with reason, actor and history. Temporary unavailability is separate from stock adjustment. |
| Order management | View outlet orders; accept or reject with required information; provide preparation estimate; progress Accepted → Preparing → Ready for Pickup; review order history. |
| Fulfilment and cancellation | Propose unavailable item/quantity changes for customer approval. Support stage-aware merchant cancellation with reason, notification and applicable partner compensation/financial adjustments. |
| Clothing returns | Review eligible return requests, evidence and decisions; confirm receipt when a Delivery Partner returns an order to the outlet. Food/Meat do not use the Clothing physical-return flow. |
| Settlements and payout instruments | Show weekly settlement statements and permitted financial details; add a new payout-destination version for verification without overwriting historical instruments. Admin processes and records the actual payout. |
| Notifications, support and account | Show outlet-relevant alerts, support conversations and attachments, and account/session settings. A support ticket is not closed until the merchant confirms resolution. |

Discounts and promotions, including coupons, are deferred from the initial release. Low-stock alerts are also deferred; this does not defer manual stock control, reservation handling or stock history.

## 3. Owner and Incharge Responsibilities

The following table separates confirmed boundaries from permissions that still require a final matrix.

| Area | Merchant Owner | Outlet Incharge | Status |
| --- | --- | --- | --- |
| Merchant account and onboarding | Owns registration and parent account; can manage authorized outlets. | No parent-account or onboarding management. | Confirmed boundary. |
| Outlet context | Selects among authorized outlets and may perform permitted outlet operations. | Sees only assigned outlet context. | Confirmed boundary; assignment multiplicity needs confirmation. |
| Memberships | Views, creates/invites, reassigns and deactivates Incharge memberships. | Cannot manage memberships. | Confirmed in screen/API baseline. |
| Canonical catalogue | Creates and edits parent-merchant products, variants and customization definitions. | No canonical product editing. | Owner-only in the logical API baseline. |
| Outlet listings, pricing and availability | Manages authorized outlet configuration. | May perform only explicitly permitted operations for the assigned outlet. | API baseline permits scoped operations; exact action matrix remains open. |
| Inventory and orders | Can operate authorized outlets according to the final role matrix. | Outlet-scoped actions only. | Exact write permissions need resolution before enabling commands. |
| Settlements and payout destinations | Owner-level financial information and payout instrument management. | No access unless explicitly approved and recorded. | Recommended least-privilege boundary; confirm before release. |
| Support and account | Manages permitted owner account information and merchant support. | Limited to permitted account information and assigned-outlet context. | Detailed permissions remain open. |

Every outlet-scoped request must validate the authenticated membership and selected outlet on the backend. A client-provided `outletId` or hidden UI control is not authorization. Resolve the role/action matrix before enabling the affected write actions; read-only or independently authorized work need not wait.

## 4. Screen and Navigation Coverage

Preserve the existing Merchant screen IDs and names. The inventory includes:

- **P0:** MER-AUTH-001; MER-ONB-001–005; MER-OUTLET-001–003; MER-CAT-001–002; MER-OUTPROD-001–002; MER-STOCK-001; MER-ORDER-001–003.
- **P0 Proposed:** MER-DASH-001. Its visual or workflow status must not be silently upgraded from Proposed.
- **P1:** MER-MEMBER-001–002; MER-ORDER-004; MER-RETURN-001–002; MER-SETTLE-001–002; MER-PAYOUT-001; MER-NOTIFY-001; MER-SUPPORT-001–002; MER-ACCOUNT-001.

P1 is a workflow priority, not permission to move an essential capability post-launch. Membership management is needed if Incharge access is offered; returns, settlements, payout visibility, notifications and support must be release-ready wherever they are required to operate the confirmed service workflows. The Inventory marks screens and workflow coverage, not visual approval.

Eleven Merchant Stitch HTML designs are present for dashboard, outlet selection/details, product list/create/edit, orders/details, earnings, settlement history and account settings. They do not provide dedicated designs for the complete onboarding journey, membership management, inventory, fulfilment proposals, returns, payout instruments, notifications or support. Treat all HTML as visual reference; validate status, permissions, exception states and financial visibility before implementation. In particular, review the proposed dashboard and earnings/settlement prototypes against actual backend data and Owner/Incharge access.

Use role-aware sign-in followed by an explicit Owner merchant context or Incharge assigned-outlet context. Reuse screens only where permissions and data scoping remain clear; do not create separate apps for the roles.

## 5. Application Architecture

Use the current Expo, React Native, TypeScript, NativeWind, TanStack Query and Zustand context. Verify the retained Expo configuration and shared package boundaries before development; the app currently has no feature-specific implementation. Do not introduce a new navigation or state library without a concrete compatibility need.

- Keep Expo Router routes thin and organize features around onboarding, outlet operations, catalogue, inventory, orders, returns, settlements and support.
- Use TanStack Query for backend-owned data: account status, outlets, products, variants, inventory, orders, settlements, returns and support tickets.
- Use Zustand for transient UI state such as selected navigation context or form progression only where it is not a duplicate of server authority. The server revalidates outlet membership and permissions on every request.
- Use the shared API contract/client for typed calls, common error handling and query invalidation. Final request/response types come from the approved OpenAPI contract.
- Use REST for authoritative reads and mutations. Authenticated real-time events may refresh order/inventory queries; use REST to recover after reconnect and to reconcile missed events. WebSockets, Redis and BullMQ are recommendations, not mandatory infrastructure choices.
- Use backend-authorized media upload flows for merchant and return evidence. Keep secrets and sensitive documents out of logs and local plain-text storage.
- Handle network failures without presenting unconfirmed stock or order changes as saved. Mutations must be idempotent or safely reconciled before retry.

## 6. Backend and Data Dependencies

The local architecture, database and API documents are design baselines, not final implementation contracts: the mobile architecture is pending approval, the database is a logical model rather than a physical schema, and the API document is not the generated OpenAPI specification.

Required contract areas include:

- Merchant account, membership, onboarding status and Admin approval.
- Outlet ownership, serviceability, ordering status and explicit active-outlet context.
- Parent-owned products/media, variants/customization, outlet listings and outlet-specific prices.
- Variant-level stock balances, movements, reservations and adjustment history.
- Outlet-scoped order reads/commands, status history, preparation estimate and timeout cancellation.
- Fulfilment proposals, customer responses, stock release and amount revisions.
- Clothing return decisions, evidence and returned-order receipt.
- Weekly merchant settlement statements, line items, financial adjustments and payout instrument versions.
- Notifications, support messages/attachments, resolution confirmation and audit history.

The logical API design already separates parent catalogue ownership from outlet listings, scopes Incharge requests to assigned outlets, requires backend-computed stock adjustments, and preserves order snapshots. Review these contracts together with database ownership and transaction constraints before feature work; do not duplicate business rules in the app.

## 7. Development Phases

Complete one phase at a time with its backend integration and acceptance checks. The current overall sequence remains Foundation → Customer → Merchant → Delivery → Admin completion. Verify rather than assume work from the Customer phase: its master plan includes a limited Merchant catalogue-authoring dependency, while the current repository has no feature implementation. Extend that capability if delivered; if incomplete, finish the same bounded capability once rather than rebuilding it.

| Phase | Objective and prerequisites | Deliverables, integration and exit criteria | Effort |
| --- | --- | --- | --- |
| 0. Merchant foundation and contracts | After Customer phase, inspect the current scaffold, shared API/client, design tokens and any Merchant catalogue work already completed. Resolve contract versions and define the Owner/Incharge permission gate. | Merchant app builds from retained configuration; role/outlet context is explicit; shared API and error conventions are reused; no Customer or shared foundation is duplicated. | Medium |
| 1. Authentication, onboarding and approval | Requires shared identity/session and Admin approval/status capabilities. | Owner can register, submit applicable information/documents, see pending/approved/rejected state and resubmit where permitted. Pending/rejected/suspended users cannot access operational actions. Test provider/network/upload failure and access gating. | Medium–High |
| 2. Owner overview, outlet management and memberships | Requires approved merchant/outlet APIs and server-side membership checks. | Owner can select/manage authorized outlets; Incharge sees only assigned outlet; ordering can be toggled independently of account suspension; memberships are managed by Owner. Test cross-outlet access denial and membership changes. | Medium–High |
| 3. Catalogue, variants, customization and outlet listings | Reuse the Customer-stage authoring slice. Requires approved catalogue and quantity/pricing contract. | Owner manages canonical data; selected outlet links its parent merchant’s products and configures only permitted outlet values. Validate category examples without hardcoding unconfirmed rules; preserve historical order snapshots. Test variant, option, price and outlet isolation cases. | High / critical path |
| 4. Inventory management | Requires outlet-variant identities, reservation model and transaction-safe adjustment API. | View on-hand/reserved/available stock; record receipts and corrections with reason and audit history; toggle outlet availability without changing stock; prevent adjustment below reserved stock. Test concurrent adjustments and order reservations. | High |
| 5. Order queue and fulfilment lifecycle | Requires customer order contracts, state machine, timeout configuration and delivery assignment integration. | Accept/reject with reason; provide preparation estimate at acceptance; mark Preparing and Ready for Pickup; review history; compose customer-approved partial fulfilment proposals; cancel only through permitted stage-aware commands. Test duplicate commands, timeout, stale state and reservation release. | High |
| 6. Clothing returns and operational handoffs | Requires return eligibility, evidence, Delivery Partner return workflow and Admin oversight. | Review/approve/reject return requests with reason; confirm returned-order receipt. Enforce the confirmed one-day request window from delivery completion and maximum of two attempts. Test expiration, duplicate decisions, evidence and delivery handoff. | Medium–High |
| 7. Settlements and payout instruments | Requires approved settlement ledger, weekly statement generation and Admin payment recording. | Show Owner-authorized settlement history/details and masked payout destinations; add a versioned destination for verification without overwriting the prior one; show unpaid/failed/payment-reference state from backend. Test weekly statements, adjustments and failed payout attempts. | High / release-critical |
| 8. Notifications, support and account completion | Requires notification recipient rules, upload authorization and ticket lifecycle contracts. | Show outlet-relevant alerts, support conversations, attachments and account settings; close a ticket only after merchant confirmation. Test missing events, reconnect, uploads and support resolution. | Medium |
| 9. Production hardening and progressive integration | Requires all in-scope modules and available Customer/Delivery/Admin checkpoints. | Complete cross-app regression, security/performance/accessibility review, production builds, monitoring and operational readiness. Release only when applicable financial/legal gates are cleared. | High |

## 8. Cross-Application Integration

Integrate each workflow when its phase is ready; do not wait for the final platform stage.

- **Customer:** Validate that published parent products, outlet listings, variants, prices, availability and inventory changes appear correctly. Customer order payloads must retain outlet and item snapshots. Merchant acceptance/rejection, preparation estimate, fulfilment proposal and cancellation reasons must be visible to the customer as specified.
- **Delivery Partner:** Ready for Pickup triggers assignment. Verify the merchant receives only the assigned partner’s permitted details and can see relevant arrival progress. If cancellation occurs after partner allocation and travel begins, use the backend’s responsibility and compensation rules. Confirm returned-order receipt when the Partner returns an order.
- **Admin Web:** Verify approval/rejection, suspension, outlet ordering controls, refund/return oversight, financial adjustment and settlement recording, support and audit. Until the full Admin Web arrives later, the shared foundation must provide the minimum operator capabilities needed for approved customer and merchant workflows.
- **Realtime:** Events notify clients to refresh authorized server data. Reconnect and REST-resync checks are part of each integration checkpoint.

## 9. Testing and Quality Assurance

Test real backend behavior; mock data may support isolated tests but cannot substitute for completed integrations or production data.

- **Unit/component:** Form validation, role-aware presentation, outlet selection, catalogue/variant rules, quantity display, stock feedback and order action states.
- **API/authorization:** Owner versus Incharge permissions, merchant and outlet ownership, pending/suspended account restrictions, support/return access and financial visibility.
- **Database/concurrency:** Concurrent inventory adjustments, reserved-stock protection, idempotent stock changes, immutable order snapshots and transactional order state transitions.
- **Workflow/E2E:** Owner registration through approval; single- and multi-outlet management; catalogue publication to Customer; new order through Ready for Pickup; rejection, cancellation and timeout; partial fulfilment acceptance/rejection/timeout; Clothing return approval and returned-item receipt; weekly settlement display and payout status.
- **Failure/recovery:** Expired session, offline mutation, failed upload, duplicate/delayed command, lost/out-of-order event, reconnect and stale outlet context.
- **Regression/release:** Confirm every inventory ID is covered; verify Android/iOS builds, supported device layouts, accessibility and production configuration.

## 10. Security, Reliability and Performance

- Enforce role and outlet authorization in NestJS guards/policies and resource queries. Never trust client-supplied owner, user or outlet identifiers as proof of access.
- Minimize exposure of financial details, business documents and customer data. Incharges see no owner-level financial information unless a permission is explicitly approved.
- Validate upload ownership, file metadata and access server-side.
- Use idempotency and database transactions for stock adjustments, order actions and financial commands. Preserve before/after inventory history and append-only order/audit records.
- Keep order, price, inventory, settlement and payment state backend-authoritative.
- Reconcile after lost connectivity and do not apply stale local state as a new authoritative update.
- Define quantitative performance, availability, concurrency, backup and recovery targets during system design; do not invent numeric targets in this master plan.

## 11. Dependencies, Critical Path and Open Decisions

| Decision or dependency | Current status | Effect and next action |
| --- | --- | --- |
| Owner/Incharge permission matrix | Owner manages parent account/catalogue and memberships; Incharge is assigned-outlet scoped. Exact write permissions for outlet pricing, stock, orders, returns and financial views remain incomplete. | Resolve before enabling each affected write action; other role-independent work can continue. |
| Merchant response deadline | Configurable deadline is confirmed. Five minutes appears as a proposed initial default in the SRS; the API design says the exact duration/default is unresolved. | Use the configured backend value; do not hardcode five minutes until confirmed. Resolve configuration scope and default before order operations. |
| Post-Ready cancellation | SRS confirms merchant cancellation can occur after Ready for Pickup, with partner compensation if the partner has accepted and begun travel. API design rejects unrestricted post-Ready cancellation. | Define allowed state transitions and compensation responsibility in the final state/command contract; do not provide an unrestricted cancel action. |
| Partial fulfilment | Customer approval is required; rejection or no response cancels the order and releases reservations. Response timeout and amount/fee/refund recalculation remain unresolved. | Block full partial-fulfilment release until these workflow values and transaction rules are approved. |
| Product variants and quantity rules | Normalized design is preliminary; sale-unit, measured-quantity and category-specific rules are not fully confirmed. | Confirm the allowed configuration by category before exposing corresponding product forms or quantities. |
| Inventory arithmetic and permissions | On-hand, reserved and available quantities must remain distinct; exact calculations and adjustment permissions remain in design. | Validate reservation/adjustment transactions and role matrix before live stock operations. |
| Settlement and payout rules | Weekly settlement and provisional calculation components are established. Weekly cutoff/day, commission rate, tax/refund/discount handling, failed-payment policies and payout verification remain open. | Display only backend-recorded statements; block financial calculations and payout actions that rely on unapproved values. |
| Onboarding documents and legal obligations | Approval/rejection/resubmission are confirmed; exact category checklist and legal/regulatory obligations require validation. | Confirm applicable documents and review responsibility before activating those merchant categories. |
| Providers and operational settings | Merchant login policy, document storage/upload, notifications and quantitative NFRs are not finalized. | Select or configure these at the shared foundation/integration boundary; block only dependent live workflows. |
| Source coverage | Local folder includes the SRS with dated updates, architecture, database, API, screen inventory, design system and Merchant HTMLs. Separate Activity Log and Validation Audit exports are not present locally. | This plan uses only local files; no Notion source is assumed. |

**Critical path:** Shared identity/approval/API foundation → Customer App completion and verification of the limited catalogue-authoring slice → Merchant role/outlet context → parent catalogue and outlet listings/customization → inventory concurrency → order and fulfilment lifecycle → progressive Delivery/Admin integration → returns, settlement and release hardening.

## 12. Effort Estimates and Milestones

Relative estimates for a small engineering team; no dates are promised.

- **Medium:** app foundation, onboarding flow, outlet context and basic membership management.
- **High:** catalogue variants/customization, inventory concurrency, order lifecycle, partial fulfilment and cancellation.
- **High / critical path:** approved role and product contracts, transactional inventory/order flows, cross-app fulfillment and settlement integrity.
- **Medium–High:** Clothing returns, support, notifications and evidence workflows.
- **High:** financial visibility, payout handling, release hardening and cross-device/realtime regression.

Each phase includes backend/API work, client UI, integration and testing; the work increases where contract gaps or external decisions remain. Milestones: **approved Merchant access; isolated outlet operations; real catalogue publication; inventory-safe order processing; cross-app fulfillment; return and settlement operations; production-ready Merchant App.**

## 13. Merchant App Completion Criteria

**Development complete** when all confirmed first-launch Owner and Incharge workflows are implemented; unresolved permission and category rules are gated rather than guessed; catalogue, inventory, order, return and settlement views use real backend contracts; and loading, empty, error and recovery states are covered.

**Integration ready** when Customer orders reach the correct outlet, merchant actions propagate to Customer and Delivery Partner, partial fulfilment and cancellation preserve approved state/amount rules, returned orders are confirmed, and settlement data agrees with backend records. Authorization, idempotency, concurrency and audit requirements pass their tests.

**Production release ready** when:

- Applicable merchant registration documents and legal checks are confirmed and Admin approval operations are available.
- Owner/Incharge permissions and outlet isolation are enforced server-side.
- Product, variant, outlet price/availability and stock rules are approved and validated.
- Merchant response timeout, post-Ready cancellation and partial-fulfilment behavior are configured and tested.
- Weekly settlement operations, payout destination verification and applicable financial formulas are approved for enabled workflows.
- Security, upload protection, observability, performance/recovery targets, production builds and regression coverage pass release review.

## 14. Development Order and Source Decisions

- **Order:** Shared Platform Foundation → Customer App → Merchant App, followed by Delivery Partner, Admin Web completion and final platform integration. This follows the user’s latest sequencing direction.
- **Important dependency:** Reuse the limited Merchant catalogue-authoring capability planned during Customer development. The current repository does not show it as implemented, so verify before extending.
- **Local source conflict:** The overall plan still lists an Admin operational baseline before Customer. Reconcile that document separately by treating the minimum required approval/service-area/outlet controls as foundation prerequisites; do not move the full Admin Web stage ahead of Customer.
- **Requirement conflict/gate:** Five minutes is a proposed merchant response-time default, not a confirmed fixed value. After-Ready cancellation is permitted by the SRS but must remain stage- and compensation-aware under the API design.
- **Before affected implementation:** Finalize role/action permissions, quantity/customization applicability, timeout configuration, partial-fulfilment calculations, settlement formulas and payout verification. These gates should block only the dependent module, not unrelated app work.

## Implementation Backlog and Codex Workflow

The complete dependency-ordered Merchant task definitions are maintained in [Merchant App Implementation Backlog](./merchant-implementation-backlog.md). They map to the existing phases 0–9 and preserve their scope, sequence, architecture and effort estimates. The backlog uses `MER-IMP-*` task IDs so identifiers do not collide with `MER-*` screen IDs.

Use the backlog as the task definition source and the separate [Merchant Progress Tracker](./implementation-progress-tracker.csv) for status. Work one task at a time. Before implementation, read the referenced Lahm source documents, inspect current repository/Git state, verify dependencies, and inspect the complete affected execution loop. Implement only the selected task and necessary dependencies, add/update relevant tests, run applicable checks, and report changed files, verification and blockers. Mark a task Completed only after its acceptance criteria pass.

`BE-PROV-*`, `CUS-PROV-*`, `DEL-PROV-*` and `ADM-PROV-*` references are provisional external dependencies, not completed work or permission to duplicate shared backend or other app tasks in the Merchant backlog. Resolve them to canonical IDs when the corresponding plans are approved. All Merchant task statuses start as **Not Started**. P1 is a workflow priority, not a reason to defer release-critical membership, return, settlement, payout visibility or support work when those workflows are part of launch.
