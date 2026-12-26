# Lahm Merchant App — Dependency-Ordered Implementation Backlog

This backlog expands the existing Merchant App Master Plan into reviewable tasks. Implement one task at a time after inspecting source documents, repository state and dependencies. The Merchant Master Plan remains authoritative for existing architecture, phase order and phase effort estimates.

## Task conventions

- IDs use `MER-IMP-###` and are distinct from `MER-*` screen inventory IDs.
- Phases 0–9 match [Merchant App Master Plan](./merchant-master-plan.md). Dependencies list prerequisite task IDs and provisional external capability IDs.
- `BE-PROV-*`, `CUS-PROV-*`, `DEL-PROV-*` and `ADM-PROV-*` are pending canonical shared/cross-app task references, not completed work. Replace them when the corresponding plan is approved.
- Every status begins **Not Started**. Task estimates are focused engineering sessions (FS) and supplement, not replace, existing phase estimates. P1 does not defer a confirmed release-critical workflow.
- Acceptance criteria are observable. Tests cover the named criteria and applicable entry, in-flight, commit and failure/recovery behavior.
- Screen IDs refer to the Merchant screen inventory. Inventory/workflow status does not establish visual approval. API paths and shapes remain subject to final approved contracts.

## Phase 0 — Merchant foundation and contracts

### MER-IMP-001 — Reconcile Merchant requirements and task traceability
- **Module/objective:** Planning; trace confirmed requirements, decisions, screens and design references to implementation tasks.
- **Scope:** Review Merchant SRS/dated updates, decision and architecture/database/API docs, screen inventory, local Stitch HTML, Customer catalogue dependency and current repository state; record conflicts and unresolved gates.
- **Dependencies:** None.
- **Backend/API dependencies:** None.
- **Screens:** All Merchant inventory IDs (traceability only).
- **Acceptance:** Confirmed requirements map to phases/tasks; assumptions and proposals remain labelled; P1 operational requirements are not silently deferred; no unrelated Admin/Delivery implementation is pulled in.
- **Tests:** Traceability review, screen/task ID uniqueness and conflict list review.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Local source set lacks separate Activity Log and Validation Audit exports; no Notion source is assumed.

### MER-IMP-002 — Approve Merchant API contracts and role/action matrix
- **Module/objective:** Contracts/security; define data shapes, state transitions and Owner versus Incharge permissions before enabling writes.
- **Scope:** Review auth/onboarding, membership/outlet, catalogue/variant, inventory, order/fulfilment, returns, settlement/payout, notification and support contracts with database ownership/transactions.
- **Dependencies:** MER-IMP-001.
- **Backend/API dependencies:** BE-PROV-MERCHANT-CONTRACTS (canonical ID pending).
- **Screens:** None directly; contract consumers across phases.
- **Acceptance:** Role/action matrix and outlet scope are explicit; every write validates membership server-side; error/state/idempotency semantics and pending decisions are recorded.
- **Tests:** Contract examples and positive/negative authorization matrix review.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Do not trust client outlet IDs or treat draft API/database documents as final OpenAPI/schema.

### MER-IMP-003 — Establish Merchant app and shared API foundation
- **Module/objective:** Foundation; integrate the retained Expo scaffold with approved shared client, session and error handling.
- **Scope:** Verify environment config, app startup, API client, typed errors, TanStack Query, secure token/session handling, role-aware routing and shared tokens/packages.
- **Dependencies:** MER-IMP-002; shared platform foundation.
- **Backend/API dependencies:** BE-PROV-IDENTITY, BE-PROV-SESSION, BE-PROV-HEALTH.
- **Screens:** MER-AUTH-001; route shells for all Merchant screens.
- **Acceptance:** Retained Expo/workspace configuration builds; server-owned data uses queries; expired/suspended session cannot enter operations; API failures recover visibly; no mock production data.
- **Tests:** Build/type checks; session restore/expiry, unauthorized response, timeout and server failure checks.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Feature implementation was cleaned out; inspect current shared packages and verify Customer-phase catalogue work before extending it.

## Phase 1 — Authentication, onboarding and approval

### MER-IMP-004 — Implement Owner sign-in and registration entry
- **Module/objective:** Identity; establish an Owner-controlled merchant account using approved authentication.
- **Scope:** Sign-in, registration entry, session persistence/refresh/logout and role-specific access boundary.
- **Dependencies:** MER-IMP-003.
- **Backend/API dependencies:** BE-PROV-MERCHANT-AUTH, BE-PROV-SESSION.
- **Screens:** MER-AUTH-001.
- **Acceptance:** Authenticated identity is bound to the correct merchant membership; errors and expired sessions recover; Incharge cannot use Owner-only registration routes.
- **Tests:** Valid/invalid credentials, expired token, duplicate action, logout/cache isolation and role restriction.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Merchant login policy/provider remains open; follow approved shared identity contract.

### MER-IMP-005 — Build onboarding profile, outlet details and document submission
- **Module/objective:** Onboarding; collect merchant application details and applicable evidence for review.
- **Scope:** Business/outlet information forms, category-specific document checklist, authorized media upload, submission progress and retry handling.
- **Dependencies:** MER-IMP-004.
- **Backend/API dependencies:** BE-PROV-MERCHANT-ONBOARDING, BE-PROV-MEDIA-UPLOAD, Admin review capability.
- **Screens:** MER-ONB-001–005.
- **Acceptance:** Required fields/documents follow approved category/legal rules; files upload through authorized private flow; partial progress and upload failures recover without duplicate submissions.
- **Tests:** Field validation, file type/size/access, partial upload retry, duplicate submission and network interruption.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Exact legal checklist and document storage/provider remain unresolved; never log sensitive documents.

### MER-IMP-006 — Implement approval status, rejection and access gating
- **Module/objective:** Onboarding/security; make approval state visible and prevent unauthorized operations.
- **Scope:** Pending/approved/rejected/suspended status, rejection reasons, permitted resubmission and route/action gates.
- **Dependencies:** MER-IMP-005.
- **Backend/API dependencies:** BE-PROV-APPROVAL-STATUS; ADM-PROV-APPROVAL (operator implementation external).
- **Screens:** MER-ONB-001–005, MER-DASH-001 (Proposed; preserve status).
- **Acceptance:** Pending/rejected/suspended accounts cannot perform operational mutations; approved users receive only authorized scope; resubmission follows backend policy and preserves history.
- **Tests:** Each status access matrix, stale status refresh, rejected resubmission and direct-route/API denial.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Admin approval implementation is an external dependency; the dashboard remains Proposed unless approved.

## Phase 2 — Owner overview, outlets and memberships

### MER-IMP-007 — Implement authorized outlet context and selection
- **Module/objective:** Outlet operations; make the active business/outlet context explicit for each operation.
- **Scope:** Owner merchant/outlet selector, Incharge assigned-outlet entry, selected-context persistence and stale-context refresh.
- **Dependencies:** MER-IMP-006.
- **Backend/API dependencies:** BE-PROV-MERCHANT-OUTLETS, BE-PROV-MEMBERSHIP.
- **Screens:** MER-OUTLET-001.
- **Acceptance:** Owners see only authorized outlets; Incharges see assigned outlets only; backend revalidates every selected outlet; no selection silently broadens request scope.
- **Tests:** Single/multiple outlet, no assignment, revoked membership, stale context and direct-ID access denial.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Whether Incharges may have multiple assignments remains open; support only contract-approved cardinality.

### MER-IMP-008 — Build outlet details and ordering controls
- **Module/objective:** Outlet operations; manage permitted outlet details and customer-facing order status.
- **Scope:** Outlet read/edit, operational hours/details where permitted, independent ordering on/off control and status feedback.
- **Dependencies:** MER-IMP-007.
- **Backend/API dependencies:** BE-PROV-OUTLET-READ, BE-PROV-OUTLET-UPDATE, BE-PROV-ORDERING-STATUS.
- **Screens:** MER-OUTLET-002, MER-OUTLET-003.
- **Acceptance:** Account suspension and outlet ordering status remain distinct; changes are server-confirmed, scoped and audited; closed/paused state is reflected to Customer discovery and checkout.
- **Tests:** Owner/Incharge permissions, active outlet, closed state, duplicate mutation and lost-response reconciliation.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Incharge write permissions and exact outlet fields await final matrix.

### MER-IMP-009 — Implement Owner membership management
- **Module/objective:** Access management; let Owners invite/assign/deactivate Incharges according to approved policy.
- **Scope:** Membership list, invitation/activation state, outlet assignments, role permissions and deactivation.
- **Dependencies:** MER-IMP-007.
- **Backend/API dependencies:** BE-PROV-MEMBERSHIP, BE-PROV-INVITATION.
- **Screens:** MER-MEMBER-001, MER-MEMBER-002.
- **Acceptance:** Only Owner manages membership; Incharge has no membership controls; assignment changes take effect on subsequent server authorization; revoked sessions cannot continue writes.
- **Tests:** Invite/accept/expire, assignment, deactivate, replay, cross-merchant access and role denial.
- **Priority/effort/status:** P0 if Incharge access launches / 2 FS / Not Started.
- **Risks:** Membership is required if the Incharge role is offered; invitation method and assignment multiplicity need approval.

### MER-IMP-010 — Implement the approved Owner operational overview
- **Module/objective:** Dashboard; summarize real merchant/outlet operations without fabricating metrics.
- **Scope:** Operational cards and navigation using approved counts/statuses for assigned outlets; no unapproved earnings or financial rollups.
- **Dependencies:** MER-IMP-007, MER-IMP-008, relevant order/catalogue tasks.
- **Backend/API dependencies:** BE-PROV-MERCHANT-SUMMARY.
- **Screens:** MER-DASH-001 (Proposed).
- **Acceptance:** Screen is implemented only after dashboard workflow/visual approval; values are backend-derived; absent metrics are omitted or shown as unavailable, never defaulted.
- **Tests:** Empty/loading/error states, scope by outlet and displayed metric reconciliation.
- **Priority/effort/status:** P1 / 1 FS / Not Started.
- **Risks:** The dashboard remains Proposed and is not a prerequisite for direct access to required operations.

## Phase 3 — Catalogue, variants and outlet listings

### MER-IMP-011 — Verify and extend canonical parent catalogue authoring
- **Module/objective:** Catalogue; deliver Owner-managed parent products/categories and media while reusing Customer-phase work.
- **Scope:** Inspect Customer-phase limited authoring capability first; retain valid code/contracts and extend only missing approved product/category fields, media and lifecycle operations.
- **Dependencies:** MER-IMP-002, MER-IMP-007; CUS-PROV-CATALOG-AUTHORING.
- **Backend/API dependencies:** BE-PROV-CATALOG-WRITE, BE-PROV-MEDIA-UPLOAD.
- **Screens:** MER-CAT-001, MER-CAT-002.
- **Acceptance:** Owner can manage canonical parent data; Incharge cannot edit canonical products; deactivation preserves historical order references; no duplicate Customer-stage backend work is recreated.
- **Tests:** CRUD/validation, media retry, role authorization, historical snapshot preservation and Customer read compatibility.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Customer-stage work may be absent or incomplete; inspect actual repository and canonical plan IDs before implementing extensions.

### MER-IMP-012 — Configure variants and category-aware customization
- **Module/objective:** Catalogue; author valid variant/customization definitions under approved category rules.
- **Scope:** Canonical variants, required/optional groups, fixed/variable/measured quantity mode where approved, sale units and bounds; preserve established Customer contract.
- **Dependencies:** MER-IMP-011.
- **Backend/API dependencies:** BE-PROV-CUSTOMIZATION-CONTRACT, BE-PROV-CATALOG-WRITE.
- **Screens:** MER-CAT-002.
- **Acceptance:** Only approved category rules can be published; prices/quantity modes/options are explicit; historical order snapshots remain stable; Customer consumes the same contract.
- **Tests:** Fixed/variable/measured modes by allowed category, invalid bounds, variant price, required option and backward compatibility.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Quantity, precision, sale-unit and category applicability are unresolved until contract approval; do not infer them from prototypes.

### MER-IMP-013 — Manage outlet product listings, prices and availability
- **Module/objective:** Outlet catalogue; decide which parent products each outlet sells and its permitted overrides.
- **Scope:** Link/unlink parent products to outlet, set approved price/availability/stock linkage and customization overrides, show customer-facing preview.
- **Dependencies:** MER-IMP-008, MER-IMP-011, MER-IMP-012.
- **Backend/API dependencies:** BE-PROV-OUTLET-LISTING, BE-PROV-PRICE, BE-PROV-INVENTORY.
- **Screens:** MER-OUTPROD-001, MER-OUTPROD-002.
- **Acceptance:** Parent product identity remains canonical; each listing is outlet-scoped; only authorized fields can be overridden; Customer reads the same resolved price and availability; order snapshots are immutable.
- **Tests:** Outlet isolation, duplicate link, price override, unavailable listing and Customer publish/read round trip.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Backend owns final price/availability and audit validation; never treat a local listing edit as saved before confirmation.

## Phase 4 — Inventory management

### MER-IMP-014 — Implement outlet inventory balance view
- **Module/objective:** Inventory; show accurate stock for the selected outlet and sellable variant.
- **Scope:** Query on-hand, reserved and available values, movement history and filters; refresh on foreground/reconnect and inventory events.
- **Dependencies:** MER-IMP-013.
- **Backend/API dependencies:** BE-PROV-INVENTORY-READ, BE-PROV-INVENTORY-MOVEMENTS.
- **Screens:** MER-STOCK-001.
- **Acceptance:** Balances are outlet/variant-specific and server-derived; on-hand, reserved and available are distinct; missed events recover through REST refresh.
- **Tests:** Empty/loading/error, outlet isolation, reservation event, stale cache and movement history consistency.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Formula semantics and permitted visibility must be approved before presenting arithmetic as authoritative.

### MER-IMP-015 — Record stock receipts and audited adjustments
- **Module/objective:** Inventory; let authorized users change on-hand quantity with traceable reasons.
- **Scope:** Receipt/manual adjustment form, reason capture, confirmation, mutation lifecycle and immutable movement-history display.
- **Dependencies:** MER-IMP-014, MER-IMP-002.
- **Backend/API dependencies:** BE-PROV-INVENTORY-ADJUST, BE-PROV-INVENTORY-TRANSACTION.
- **Screens:** MER-STOCK-001.
- **Acceptance:** Backend computes adjustments transactionally; actor/outlet/variant/before/after/reason are audited; adjustment cannot reduce stock below reserved quantity; failed/uncertain mutations reconcile before retry.
- **Tests:** Receipt, increase/decrease, below-reserved rejection, concurrent adjustment, duplicate submit and network timeout.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Exact adjustment permissions and arithmetic remain contract gates; never queue an offline stock write.

### MER-IMP-016 — Manage temporary availability independently of stock
- **Module/objective:** Inventory; pause/resume a product listing without changing stock balances.
- **Scope:** Outlet listing availability toggle, reason if required, optimistic/in-flight policy and Customer-facing status refresh.
- **Dependencies:** MER-IMP-013, MER-IMP-014.
- **Backend/API dependencies:** BE-PROV-LISTING-AVAILABILITY, BE-PROV-INVENTORY-EVENT.
- **Screens:** MER-OUTPROD-001, MER-OUTPROD-002.
- **Acceptance:** Temporary unavailability is distinct from stock adjustment; stock and reservation figures remain unchanged; Customer sees the confirmed outlet state; failed mutation restores last confirmed state.
- **Tests:** Toggle on/off, stale competing update, event refresh, failed mutation and unchanged inventory history.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Backend must prevent checkout against unavailable listings and reconcile with reservations.

### MER-IMP-017 — Integrate inventory reservation and movement state
- **Module/objective:** Inventory/order boundary; consume backend-authoritative reservation state and movement history.
- **Scope:** Bind inventory queries to approved reservation/movement contracts; refresh after inventory events, foreground and reconnect; define the UI reconciliation hook later order commands will invoke.
- **Dependencies:** MER-IMP-014, MER-IMP-015, MER-IMP-016.
- **Backend/API dependencies:** BE-PROV-STOCK-RESERVATION, BE-PROV-STOCK-RELEASE.
- **Screens:** MER-STOCK-001, MER-ORDER-001–004.
- **Acceptance:** App never locally applies reservation arithmetic as authority; reservation and movement values are backend-derived; future order commands can trigger authoritative refresh; reserved stock cannot be adjusted below safe bounds.
- **Tests:** Reservation/movement query, concurrent adjustment, stale response, reconnect and lost/out-of-order inventory event. End-to-end order reserve/release is verified in MER-IMP-032 after Phase 5 is implemented.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Reservation rules and transaction ownership are shared backend responsibilities; defer live stock operations until contract tests pass. This task does not depend on later order UI tasks.

## Phase 5 — Order queue and fulfilment lifecycle

### MER-IMP-018 — Build outlet-scoped order queue and detail
- **Module/objective:** Orders; present incoming and active orders for the selected authorized outlet.
- **Scope:** Query queue/history, order item/customization snapshots, customer-approved changes, current status and relevant delivery handoff data.
- **Dependencies:** MER-IMP-008, MER-IMP-013.
- **Backend/API dependencies:** BE-PROV-MERCHANT-ORDERS, BE-PROV-ORDER-DETAIL.
- **Screens:** MER-ORDER-001, MER-ORDER-002, MER-ORDER-003, MER-ORDER-004.
- **Acceptance:** Backend scopes every order to authorized outlet/membership; line quantities, sale units, customizations, amounts and snapshots are immutable display data; realtime events trigger REST refresh and reconnect recovery.
- **Tests:** Outlet isolation, empty queue/history, item snapshot, duplicate/out-of-order event and revoked membership.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Do not use polling/event payload as authority or expose unrelated customer data.

### MER-IMP-019 — Implement accept/reject with preparation estimate
- **Module/objective:** Orders; allow authorized merchant action on a newly placed order.
- **Scope:** Accept with preparation estimate or reject with required reason; show in-flight/confirmed state and conflict recovery.
- **Dependencies:** MER-IMP-018.
- **Backend/API dependencies:** BE-PROV-ORDER-ACCEPT, BE-PROV-ORDER-REJECT, BE-PROV-ORDER-TIMEOUT.
- **Screens:** MER-ORDER-002, MER-ORDER-003.
- **Acceptance:** Commands are outlet-authorized and idempotent; preparation estimate is required at acceptance; configured backend response deadline is displayed; stale/expired commands cannot overwrite a newer state.
- **Tests:** Accept/reject, missing estimate/reason, duplicate command, competing timeout, stale state and lost response.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Five minutes is proposed, not confirmed; never hardcode a response deadline.

### MER-IMP-020 — Implement preparation and ready-for-pickup transitions
- **Module/objective:** Fulfilment; progress accepted orders through permitted preparation states.
- **Scope:** Accepted → Preparing → Ready for Pickup commands, status display and Delivery Partner handoff updates.
- **Dependencies:** MER-IMP-019.
- **Backend/API dependencies:** BE-PROV-ORDER-TRANSITIONS, BE-PROV-DELIVERY-ASSIGNMENT.
- **Screens:** MER-ORDER-002, MER-ORDER-003.
- **Acceptance:** Only allowed server transitions are offered; Ready for Pickup triggers configured assignment; duplicate/out-of-order commands reconcile; customer and delivery-facing status reflects backend state.
- **Tests:** Valid/invalid transitions, duplicate command, assignment delay, event loss/reconnect and outlet scope.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Assignment and delivery timing rules belong to shared backend/Delivery contracts.

### MER-IMP-021 — Propose partial fulfilment changes for Customer approval
- **Module/objective:** Fulfilment; handle unavailable items/quantities without silently changing the order.
- **Scope:** Select impacted lines/quantities, enter permitted reason, submit proposal, display pending Customer response and resulting decision.
- **Dependencies:** MER-IMP-018, MER-IMP-019.
- **Backend/API dependencies:** BE-PROV-FULFILMENT-PROPOSAL; CUS-PROV-PROPOSAL-RESPONSE.
- **Screens:** MER-ORDER-002, MER-ORDER-003.
- **Acceptance:** Merchant cannot alter committed order quantities/prices directly; Customer approval is required; rejection or no response cancels and releases reservations per confirmed requirement; approved amounts and stock reconcile from server.
- **Tests:** Partial quantity/item proposal, approve/reject/timeout, duplicate response, amount reconciliation and reservation release.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Response timeout, fee/refund recalculation and transaction rules remain open; gate full release until approved.

### MER-IMP-022 — Implement stage-aware cancellation and compensation visibility
- **Module/objective:** Fulfilment; permit cancellations only under approved state and responsibility rules.
- **Scope:** Cancellation command with required reason, eligibility display, pending/confirmed result and applicable partner compensation/financial adjustment state.
- **Dependencies:** MER-IMP-020.
- **Backend/API dependencies:** BE-PROV-MERCHANT-CANCEL, BE-PROV-COMPENSATION; DEL-PROV-PARTNER-TRAVEL-STATE.
- **Screens:** MER-ORDER-002, MER-ORDER-003, MER-ORDER-004.
- **Acceptance:** Post-Ready cancellation remains state-aware; if partner accepted and began travel, approved compensation/responsibility rules are applied; unrestricted cancel is not exposed; customer/partner states reconcile.
- **Tests:** State boundary, partner not assigned/assigned/traveling, duplicate request, compensation result and conflict.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Final state transitions and compensation responsibility are unresolved; do not approximate financial behavior in client.

### MER-IMP-023 — Handle configured order response timeout and stale commands
- **Module/objective:** Orders; present timeout outcomes and reconcile backend-driven order expiration.
- **Scope:** Display configured deadline, refresh near expiry, show timeout/cancellation result, and refresh released inventory/customer status.
- **Dependencies:** MER-IMP-019, MER-IMP-017.
- **Backend/API dependencies:** BE-PROV-ORDER-TIMEOUT, BE-PROV-STOCK-RELEASE.
- **Screens:** MER-ORDER-001, MER-ORDER-002.
- **Acceptance:** Backend owns timeout job and resulting state; client timer is informational; a late command cannot revive an expired order; reservation release is confirmed and visible.
- **Tests:** Timeout boundary, late accept/reject, delayed job/event, reconnect and release reconciliation.
- **Priority/effort/status:** P0 / 1 FS / Not Started.
- **Risks:** Deadline/default and exact timeout cancellation behavior require final configuration contract.

## Phase 6 — Clothing returns and operational handoffs

### MER-IMP-024 — Review eligible Clothing return requests
- **Module/objective:** Returns; present valid Clothing return cases, evidence and eligibility to authorized outlet staff.
- **Scope:** Return queue/detail, order snapshot, evidence access, eligibility window/attempt count and decision form.
- **Dependencies:** MER-IMP-018.
- **Backend/API dependencies:** BE-PROV-RETURNS, BE-PROV-RETURN-ELIGIBILITY, BE-PROV-MEDIA-READ.
- **Screens:** MER-RETURN-001, MER-RETURN-002.
- **Acceptance:** Only Clothing physical-return requests enter this flow; one-day window from delivery completion and maximum two attempts are enforced server-side; Food/Meat use issue workflows; evidence access is authorized and audited.
- **Tests:** Eligible/expired request, attempt limit, category restriction, missing/revoked evidence and outlet ownership.
- **Priority/effort/status:** P0 where Clothing returns launch / 2 FS / Not Started.
- **Risks:** Detailed eligibility evidence/decision reasons remain contract decisions; do not defer a confirmed live return operation solely as P1.

### MER-IMP-025 — Decide returns and confirm returned-order receipt
- **Module/objective:** Returns/handoff; record authorized return decisions and physical receipt from Delivery Partner.
- **Scope:** Approve/reject with reason, status updates/customer notice, return handoff state and outlet receipt confirmation.
- **Dependencies:** MER-IMP-024.
- **Backend/API dependencies:** BE-PROV-RETURN-DECISION, DEL-PROV-RETURN-HANDOFF, ADM-PROV-RETURN-OVERSIGHT.
- **Screens:** MER-RETURN-001, MER-RETURN-002.
- **Acceptance:** Decisions are idempotent, outlet-authorized and auditable; physical receipt is confirmed only after handoff; refund/stock disposition follows backend result; Customer and Admin views reconcile.
- **Tests:** Approve/reject, duplicate decision, not received/received handoff, evidence failure and refund/stock reconciliation.
- **Priority/effort/status:** P0 where Clothing returns launch / 1 FS / Not Started.
- **Risks:** Stock disposition and refund triggers require approved transaction rules.

## Phase 7 — Settlements and payout instruments

### MER-IMP-026 — Display weekly settlement statements and line items
- **Module/objective:** Finance; show Owner-authorized, backend-recorded settlement data accurately.
- **Scope:** Weekly statement list/detail, line items, adjustments, status, period and masked totals with refresh/recovery.
- **Dependencies:** MER-IMP-006, MER-IMP-018.
- **Backend/API dependencies:** BE-PROV-SETTLEMENT-READ, ADM-PROV-SETTLEMENT-RECORD.
- **Screens:** MER-SETTLE-001, MER-SETTLE-002.
- **Acceptance:** Only backend-calculated/recorded statements display; Owner access is enforced; Incharge is denied unless explicitly granted; status and amounts reconcile to ledger and Admin records.
- **Tests:** Weekly statement, adjustments/refund lines, missing period, role denial and stale/pending/failed status.
- **Priority/effort/status:** P0 where weekly settlement operations launch / 2 FS / Not Started.
- **Risks:** Week cutoff/day, commission, tax/discount/refund handling are unresolved; never calculate or fabricate payout totals in the app.

### MER-IMP-027 — Add versioned payout destination and verification state
- **Module/objective:** Finance/security; let Owner submit a new payout instrument without overwriting historical details.
- **Scope:** Masked destination list, add/update as a new version, verification status and secure confirmation flow.
- **Dependencies:** MER-IMP-006.
- **Backend/API dependencies:** BE-PROV-PAYOUT-INSTRUMENT, verification provider/policy.
- **Screens:** MER-PAYOUT-001.
- **Acceptance:** Owner-only access; prior instrument versions remain auditable; sensitive values are masked and never logged/plain-text persisted; unverified destinations cannot be treated as active for payouts.
- **Tests:** Owner/Incharge access, validation, version preservation, verification success/failure and interrupted submission.
- **Priority/effort/status:** P0 where payout destination management launches / 2 FS / Not Started.
- **Risks:** Verification method, legal review and supported instrument types need approval.

### MER-IMP-028 — Show payout processing, failure and payment reference
- **Module/objective:** Finance; expose Admin-recorded payout outcomes and operational recovery information.
- **Scope:** Payout status, masked destination, payment reference/date, failure reason and support entry point.
- **Dependencies:** MER-IMP-026, MER-IMP-027.
- **Backend/API dependencies:** BE-PROV-PAYOUT-STATUS, ADM-PROV-PAYOUT-PROCESSING.
- **Screens:** MER-SETTLE-001, MER-SETTLE-002, MER-PAYOUT-001.
- **Acceptance:** Merchant cannot mark itself paid or initiate Admin-only payout processing; pending/failed/paid state comes from backend record; retry/escalation follows approved policy and preserves audit history.
- **Tests:** Pending/success/failure, duplicate Admin update, missing reference, role restriction and statement reconciliation.
- **Priority/effort/status:** P0 where payout visibility launches / 1 FS / Not Started.
- **Risks:** Failed-payment policy and payout timing are unresolved; financial visibility is release-critical wherever settlements are offered.

## Phase 8 — Notifications, support and account completion

### MER-IMP-029 — Implement outlet-relevant notifications
- **Module/objective:** Notifications; surface operational events and route users to current authorized records.
- **Scope:** In-app inbox/read state if approved, push permission/preferences, order/stock/support deep links and refresh behavior.
- **Dependencies:** MER-IMP-007, MER-IMP-018.
- **Backend/API dependencies:** BE-PROV-MERCHANT-NOTIFICATIONS; push provider decision.
- **Screens:** MER-NOTIFY-001.
- **Acceptance:** Recipients are role/outlet-scoped; denied push permission does not block operations; deep links revalidate authorization and current state; REST recovers missed events.
- **Tests:** Permission denied/granted, wrong outlet recipient, stale/deep link, duplicate event and provider failure.
- **Priority/effort/status:** P1 / 1 FS / Not Started.
- **Risks:** Retention, delivery guarantees and notification preferences need approval; queue remains accessible without push.

### MER-IMP-030 — Implement Merchant support and resolution confirmation
- **Module/objective:** Support; let authorized users review cases and exchange permitted messages/evidence.
- **Scope:** Ticket list/detail, secure attachments, response updates, resolution proposal, merchant confirmation and reopen/escalation state.
- **Dependencies:** MER-IMP-006.
- **Backend/API dependencies:** BE-PROV-MERCHANT-SUPPORT, BE-PROV-MEDIA-UPLOAD, ADM-PROV-SUPPORT-OPS.
- **Screens:** MER-SUPPORT-001, MER-SUPPORT-002.
- **Acceptance:** Ticket is not closed until merchant confirms resolution; role/outlet access is enforced; attachment access is private; failed upload/message retries do not duplicate content.
- **Tests:** Open/respond/confirm/reopen, Owner/Incharge permissions, upload failure, duplicate message and reconnect.
- **Priority/effort/status:** P0 where support is part of launch operations / 2 FS / Not Started.
- **Risks:** Support SLA, role matrix and evidence retention remain open; essential support is not deferred by a P1 label.

### MER-IMP-031 — Complete account settings and session controls
- **Module/objective:** Account; provide permitted account details and secure session lifecycle controls.
- **Scope:** Owner/Incharge account settings, editable field policy, session/logout, cache cleanup and account status display.
- **Dependencies:** MER-IMP-004, MER-IMP-006.
- **Backend/API dependencies:** BE-PROV-MERCHANT-PROFILE, BE-PROV-SESSION.
- **Screens:** MER-ACCOUNT-001.
- **Acceptance:** Editable fields follow policy; logout removes private cached data and credentials; account suspension takes effect after refresh; merchant financial data is not exposed through general profile APIs.
- **Tests:** Profile validation, role-scope access, logout, revoked session and suspended account.
- **Priority/effort/status:** P1 / 1 FS / Not Started.
- **Risks:** Account/profile editing policy and session revocation behavior require final contract.

## Phase 9 — Production hardening and progressive integration

### MER-IMP-032 — Verify cross-app Merchant workflows progressively
- **Module/objective:** Integration; validate Merchant actions with Customer, Delivery Partner and Admin at each available checkpoint.
- **Scope:** Catalogue publication, Customer price/availability and cart refresh, order accept/preparation/proposal/cancel, delivery handoff/return, support, approval and settlement visibility.
- **Dependencies:** MER-IMP-011–030 as applicable; CUS-PROV-CUSTOMER-FLOWS, DEL-PROV-FULFILMENT, ADM-PROV-OPERATIONS.
- **Backend/API dependencies:** Canonical shared backend order, inventory, approval, return and settlement tasks pending.
- **Screens:** Merchant operational screen inventory, plus cross-app consumers.
- **Acceptance:** Outlet/product/order identities and amounts agree across systems; authorization, idempotency, concurrency and event/REST reconciliation hold; this task verifies integration without implementing other apps.
- **Tests:** Cross-role end-to-end flows, failure injection, duplicate commands and stale event recovery.
- **Priority/effort/status:** P0 / 3 FS / Not Started.
- **Risks:** Admin operational baseline is a shared-foundation prerequisite; full Admin Web remains later.

### MER-IMP-033 — Complete security, reliability, accessibility and regression gates
- **Module/objective:** Quality; establish release evidence for Merchant operational workflows.
- **Scope:** Role/outlet authorization review, document/media protection, financial privacy, accessible native interaction, concurrency/recovery, performance and regression.
- **Dependencies:** MER-IMP-032.
- **Backend/API dependencies:** BE-PROV-SECURITY, BE-PROV-OBSERVABILITY; approved SLO/device targets.
- **Screens:** All P0 and launch-required P1 Merchant screens.
- **Acceptance:** No client-authoritative price/stock/order/permission/settlement state; outlet isolation passes; transaction failures recover cleanly; status, loading, empty and error states are reviewed; performance/recovery targets are met.
- **Tests:** Automated regression, authorization/IDOR checks, concurrent stock/order actions, network interruption and supported-device review.
- **Priority/effort/status:** P0 / 3 FS / Not Started.
- **Risks:** Quantitative targets and supported device matrix must be approved before sign-off.

### MER-IMP-034 — Prepare and verify Merchant production release
- **Module/objective:** Release; produce signed Merchant builds and confirm operational readiness.
- **Scope:** Production app config, store listing/privacy disclosures, signing, monitoring, support/incident runbooks, rollback/update procedure and final integration smoke checks.
- **Dependencies:** MER-IMP-033; approved phase gates in Merchant Master Plan.
- **Backend/API dependencies:** Production API, upload, notification and finance endpoints; BE-PROV-RELEASE-OPS.
- **Screens:** Whole Merchant App.
- **Acceptance:** Supported iOS/Android builds install; approval, catalogue, inventory, order, return, settlement and support workflows pass production-like checks; unresolved legal/financial gates are not enabled as live operations.
- **Tests:** Signed build/install smoke, production-like end-to-end regression, notification/upload smoke and rollback/update rehearsal.
- **Priority/effort/status:** P0 / 2 FS / Not Started.
- **Risks:** Provider readiness, legal checklist, timeout/fulfilment rules and settlement formulas can block dependent launch capabilities.
