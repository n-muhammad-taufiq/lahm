# BISMILLAHIR RAHMANIR RAHEEM

Lahm Requirement Document

# Lahm Requirements & SRS Workspace

## Purpose

This workspace is the working source of truth for gathering, validating, and documenting requirements for the Lahm platform across all four first-launch applications: Customer App, Merchant App, Delivery App, and Admin Web.

## First-launch scope principle

Document the core capabilities genuinely required to launch and operate Lahm. Do not add later-phase features unless they are necessary dependencies for a first-launch workflow. Do not remove essential functionality merely to make the scope smaller. Each application's core workflows must be understandable, usable, and complete end to end.

## Requirements-gathering process

1. Project foundation — establish the business model, launch geography, operating model, stakeholders, first-launch boundaries, and exclusions.
2. Platform-wide requirements — establish shared accounts, authentication, roles, merchant/outlet structure, catalogue, availability, order lifecycle, delivery, payments, refunds, settlements, notifications, and shared rules.
3. Customer App — define user journeys, screens, actions, validations, order and payment flows, tracking, account handling, and failure states.
4. Merchant App — define onboarding, approval, outlet operations, catalogue and stock, order handling, availability, and settlement workflows.
5. Delivery App — define onboarding, availability, delivery requests, pickup, navigation, delivery completion, earnings, and exception handling.
6. Admin Web — define approvals, monitoring, operational intervention, complaints, cancellations, refunds, settlements, configuration, and audit needs required for launch.
7. Cross-application workflows — trace each important business operation across all relevant apps and backend handoffs.
8. Business rules and exceptions — record permissions, conditions, calculations, deadlines, timeouts, cancellation/refund rules, and responsibility for failures.
9. Non-functional requirements — define usability, accessibility, performance, security, privacy, reliability, consistency, monitoring, and recovery expectations.
10. Validation — review completeness, ambiguity, conflicts, dependencies, edge cases, and acceptance criteria with the user.
11. SRS preparation — generate the formal SRS only from reviewed and confirmed requirements, with traceability to their source records.

## Refined initial requirements-gathering approach — 1-hour timebox

**Status:** Confirmed working-method decision
**Adopted:** 2026-11-29, 14:30:59 IST

### Objective

Complete a fast, structured initial discovery pass for Lahm before beginning or planning development of the relevant scope. The target is **one focused hour**. This pass creates an initial requirements baseline; it is not intended to resolve every detailed UI behaviour, edge case, acceptance criterion, or low-level technical design decision.

### Interview method

1. Ask grouped, related questions rather than one question per conversation turn. Normally ask 3–5 concise questions in a batch.
2. Let the user explain workflows naturally. Accept brief, incomplete answers and use AI to organise them.
3. After each batch, summarise the captured requirements, identify important gaps or contradictions, and ask only the follow-up questions that materially affect business operations, scope, architecture, security, data, or development.
4. Do not repeatedly ask for information already present in the current requirements or discussion history. Reuse it, while clearly distinguishing previously confirmed decisions from assumptions that still need revalidation.
5. Mark AI suggestions as Proposed. Never silently convert an assumption into a Confirmed requirement.
6. Defer minor UI details and non-critical operational preferences. Record them as Deferred or Unresolved where appropriate, without blocking the initial baseline.
7. Maintain the requirements document during the process, but update it after meaningful batches rather than interrupting the interview after every answer.

### One-hour agenda

| Timebox | Activity | Expected output |
| --- | --- | --- |
| 0–5 min | Business, goals, users, launch scope and constraints | Project context and boundaries |
| 5–33 min | Core capabilities and main workflows across Customer, Merchant, Delivery and Admin | App-level module and workflow inventory |
| 33–43 min | Shared workflows, handoffs, key business rules and exceptions | Cross-application workflow outline |
| 43–50 min | Integrations, important data, security and high-level NFRs | Initial technical and quality constraints |
| 50–60 min | AI consolidation, critical gap/contradiction check and stakeholder review | Initial requirements baseline and open-question register |

The timeboxes are targets. If a critical business decision needs more time, record it as Unresolved and continue where possible rather than sacrificing coverage of the other applications.

### Required outputs at the end of the hour

- Business overview, objectives, stakeholders and first-launch scope.
- Core modules/capabilities for all four applications.
- Main business workflows and important cross-application handoffs.
- Critical business rules, constraints and known exceptions.
- High-level integration, data, security and non-functional requirements.
- Proposed assumptions clearly separated from confirmed requirements.
- Prioritised unresolved questions, dependencies and risks.
- An initial SRS/requirements baseline suitable for review and development planning.

### Boundary between initial discovery and detailed requirements

The one-hour pass does **not** mean that every feature is fully specified or ready to implement. Before implementing a feature or workflow, elaborate its detailed requirements as needed: actors, preconditions, triggers, main and alternate flows, validations, permissions, business rules, error/recovery behaviour, data, dependencies and acceptance criteria. Resolve critical questions before the affected functionality is developed.

### Working principle

**Breadth first, then depth where it matters.** Understand the whole product and all four applications during the initial hour. Spend additional time only on requirements whose uncertainty could materially change the product, business operation, architecture, security, or implementation.

## Working method for each topic

1. Introduce one focused subject at a time.
2. Ask concise questions and capture the user's exact intent.
3. Separate confirmed requirements from proposals, assumptions, and unresolved questions.
4. Identify missing details, dependencies, edge cases, and conflicts.
5. Clarify material gaps before moving on.
6. Present the captured requirements for review.
7. Mark the topic complete only after explicit confirmation and a completeness check.

## Documentation records

- Project Scope and Overview
- Requirements Register
- Business Rules Register
- Decision and Change Log
- Open Questions and Assumptions Register
- Cross-Application Workflow Catalogue
- Requirements Validation Checklist
- Software Requirements Specification (SRS)

## Requirement identification and status

Use unique identifiers: PLT-### for platform-wide requirements, CUS-### for Customer App, MER-### for Merchant App, DEL-### for Delivery App, ADM-### for Admin Web, INT-### for integrations/workflows, and NFR-### for non-functional requirements.

Every requirement should include, where applicable: description, source, actor, preconditions, trigger, main flow, alternate flows, failure/exception handling, business rules, data and validation, permissions, dependencies, acceptance criteria, priority, first-launch classification, and status.

Allowed statuses: Proposed, Confirmed, Unresolved, Rejected, and Superseded. Never silently promote an assumption or proposal to Confirmed.

## First-launch classification

Classify each capability as First-launch required, Later phase, or Out of scope. Record the reason and dependencies. A capability that is necessary for a core first-launch workflow cannot be deferred without explicitly documenting the resulting limitation and obtaining approval.

## Workflow completion standard

A core workflow is not complete when only its happy path is documented. Check valid and invalid inputs, loading and empty states, unavailable services, network interruptions, timeouts, duplicate actions, rejected actions, permission failures, partial failures, recovery, user feedback, and cross-app status consistency where relevant.

## Historical information

Earlier Lahm discussions may be used as reference material, but previous decisions must be revalidated during this requirements-gathering cycle. Do not treat historical notes as newly confirmed requirements unless the user confirms them.

## SRS preparation gate

Prepare the SRS after the relevant requirements have been reviewed and confirmed. Include scope, stakeholders, system context, application boundaries, functional requirements, cross-application workflows, business rules, interfaces, data requirements, non-functional requirements, security, error handling, assumptions, dependencies, acceptance criteria, and a traceability matrix.

## Change control

When a confirmed requirement changes, retain its identifier where it remains the same requirement, record the change and reason in the Decision and Change Log, identify affected requirements/workflows/apps, and update the SRS traceability. Do not overwrite the history of important decisions.

## Confirmed decisions

### PLT-001 — Merchant-choice marketplace

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Lahm shall operate as a merchant-choice halal marketplace. Customers can discover and purchase products from independent merchants of their choice. Lahm provides the marketplace platform and coordinates order fulfilment and delivery.
**Not yet decided:** Commission structure, delivery-fee model, merchant settlement rules, and the exact fulfilment responsibilities. These must be gathered separately.

### PLT-002 — Initial merchant categories

**Status:** Confirmed for the current first-launch plan; subject to revision if the launch scope changes.
**First-launch classification:** First-launch required
**Decision:** The initial merchant categories are Food, Meat, and Clothing. Grocery is excluded from the current first-launch scope.
**Change note:** The user confirmed this selection with the qualification “for now”; revisit if the launch strategy or scope changes.

### PLT-003 — Initial launch geography

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Lahm's initial launch state is Tamil Nadu, India. Expansion to other Indian states and international markets, including previously discussed possibilities such as Japan and China, is future scope and is not part of the initial launch geography.
**Still to define:** The specific cities, towns, neighbourhoods, or serviceable zones within Tamil Nadu for the first operational launch.

### PLT-004 — Phased service-area rollout

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Lahm will initially operate in selected neighbourhoods or service zones within a city, then expand gradually to additional zones. It will not attempt to serve all of Tamil Nadu from day one.
**Still to define:** The first launch city and the initial serviceable neighbourhoods/zones.

### PLT-005 — First launch city

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Chennai, Tamil Nadu, India, is Lahm's first launch city. The initial operational coverage will be limited to selected service zones within Chennai, as defined under PLT-004.
**Still to define:** The exact neighbourhoods/service zones and rollout sequence.

### PLT-006 — On-demand delivery model

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Lahm will provide on-demand delivery from the customer's chosen merchant to the customer's delivery location. Delivery time depends on factors including distance, merchant preparation time, delivery-partner availability, and operating conditions. Lahm does not guarantee delivery within 10 minutes; delivery may take minutes or, in some circumstances, longer (potentially hours).
**Still to define:** Delivery-fee calculation, delivery-partner earnings, serviceability rules, and customer-facing ETA calculation.

### PLT-007 — Revenue model (decision deferred)

**Status:** Unresolved — revisit before finalising financial requirements.
**First-launch classification:** Financial model required for launch; exact structure not yet confirmed.
**Current position:** Do not treat any commission rate, delivery charge, partner earning rate, or settlement formula as approved. Retain the previously discussed options and questions for a later focused decision.
**Previously discussed — not approved:**

- Merchant commission as a possible revenue source; rate and structure undecided.
- Customer delivery fee and delivery-partner earnings should be modelled as separate amounts.
- A pass-through arrangement (customer delivery fee passed through to the delivery partner, with no Lahm margin) was previously suggested for consideration, but not approved.
- A separate merchant delivery charge was discussed but not approved.
- Previously mentioned illustrative amounts (for example, ₹40 delivery fee/₹40 partner earning/₹0 margin and ₹50/₹40/₹10) were examples only, not agreed rates.
**Next step:** Compare feasible revenue and delivery-fee models, including commission, customer charges, partner compensation, settlement effects, and operating costs, then obtain an explicit decision.

### PLT-008 — First-launch customer payment method

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Cash on Delivery (COD) will be the only customer payment method for the first launch. Online payments are excluded from the current first-launch scope and may be evaluated for a later phase.
**Still to define:** COD collection process, cash handling responsibilities, order payment status transitions, proof/confirmation of collection, reconciliation, and handling of cash discrepancies.

### PLT-009 — Four primary user groups and applications

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Lahm's first-launch platform structure includes four primary user groups and their respective applications:

1. Customers — Customer App: discover merchants, purchase products, and receive orders.
2. Merchants — Merchant App: manage stores/outlets, products, availability, and orders.
3. Delivery partners — Delivery App: accept and fulfil delivery assignments.
4. Lahm operations team — Admin Web: manage platform operations, approvals, and exceptions.
**Important merchant structure note:** The Merchant App must support branch/outlet in-charge users. Previously discussed, each outlet can have its own in-charge/manager account with operational access scoped to that outlet, while the owner account can manage the parent store and its outlets. This is retained as a prior decision to revalidate in the Merchant App requirements; it must not be overlooked or replaced with an owner-only model.

### PLT-010 — Initial platform operations team

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Initially, the Lahm founders/owners themselves will manage day-to-day platform operations. A separate hired operations team is not required at the start. They will use the Admin Web to carry out the operational responsibilities required for launch.
**Still to define:** Number of Admin accounts, internal roles and permissions, responsibility allocation, and whether multiple founders need different access levels.

### PLT-011 — Merchant onboarding approach

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Merchants will self-register through the Merchant App. After submitting registration and required information/documents, the merchant account will remain pending until Lahm Admin reviews and approves it. Only approved merchants can begin operating on Lahm.
**Still to define:** Exact registration fields and documents by merchant category, review steps, approval/rejection reasons, resubmission process, and whether partially completed applications can be saved.

### PLT-012 — Delivery partner onboarding approach

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Delivery partners will self-register through the Delivery App and submit required personal information and documents, including driving licence and bank details. Their applications remain pending until Lahm Admin reviews and approves them. Only approved delivery partners can receive delivery assignments.
**Still to define:** Complete registration fields and document requirements, verification steps, approval/rejection reasons, resubmission process, and bank-detail verification.

### PLT-013 — Customer access when services are unavailable

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Customers must still be able to open and use the Customer App when no registered merchants are available in their area, or when relevant merchants are closed or otherwise unavailable. Customers may browse the content that is available, but must not be able to place an order when no eligible merchant/serviceable option is available. The app must clearly communicate why ordering is unavailable.
**Still to define:** Exact unavailable-state messages, whether customers can browse outside service zones, and how serviceability is checked for an address.

### CUS-001 — Guest browsing and registration at checkout

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Customers may use the Customer App as guests without registering or logging in. Guests can explore merchants and products and add products to their cart. Registration is requested when the customer proceeds to checkout. Registration requires a mobile number, OTP verification and full name. The guest cart must be preserved after successful registration. Returning customers should remain logged in between app sessions.
**Still to define:** Guest cart persistence/expiry, OTP delivery and retry rules, session expiry, logout behaviour, and handling of registration or network failures.

### CUS-002 — Customer account identity and mobile number

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** A customer account is associated with one verified mobile number. A new mobile number can be used to register a separate customer account. Customers cannot change the mobile number associated with an existing account in the first launch.
**Still to define:** Duplicate-account handling, account recovery, and what happens if a customer loses access to their registered mobile number.

### CUS-003 — Customer logout behaviour

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Logging out securely ends the customer's authenticated session and returns the app to guest mode. The customer's cart and account data are preserved so they can access them again after logging in.
**Still to define:** Whether the cart is retained locally or server-side, cart ownership and merge rules across guest/customer sessions, and how logout behaves when the device is offline.

### CUS-004 — Multiple saved delivery addresses

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Customers can save multiple delivery addresses (for example, Home, Office and Other), select an address during checkout, and add or edit addresses from their profile.
**Still to define:** Required address fields, map pin/location selection, address validation, default address behaviour, deletion rules, and serviceability checks for selected addresses.

### CUS-005 — Unserviceable delivery address handling

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Customers with an unserviceable selected delivery address may continue to the checkout page. The final order-placement button must be disabled while the selected address is unserviceable, preventing order submission. The Customer App must also display a clear indication near the top of the app that the currently selected delivery address is unserviceable, so customers are informed early and are less likely to be frustrated at checkout. Customers may continue browsing.
**Still to define:** Exact banner/message wording and placement, when/how serviceability is recalculated, and whether customers can switch to another saved address directly from the notice.

### CUS-006 — Changing an unserviceable selected address

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Customers change their selected delivery address through the app's usual address field/control. The unserviceable-address notice must not contain a separate Change Address button.

### Requirements-gathering method — App-by-app functional decomposition

**Status:** Confirmed process decision
**Decision:** Requirements gathering must be organised separately within each application to avoid gaps caused by asking disconnected or random questions. For each app, first identify and agree its core functionalities/modules. Then gather detailed requirements systematically under each functionality, including workflows, inputs, outputs, validations, permissions, business rules, alternate paths, and failure/exception handling. After the functional requirements for the apps have been covered, gather cross-cutting/general platform requirements and non-functional requirements separately. Review completeness and cross-app dependencies before preparing the SRS. Do not treat a list of screens as a substitute for defining core functionalities and their complete workflows.

### Customer App — Core Functionality Inventory

**Status:** Confirmed
**Decision:** The following list is accepted as the Customer App's core functionality structure for detailed requirements gathering:

- CUS-F01 — Customer onboarding and authentication
- CUS-F02 — Customer profile and account management
- CUS-F03 — Delivery address management
- CUS-F04 — Merchant discovery and browsing
- CUS-F05 — Merchant storefront and product browsing
- CUS-F06 — Product selection and customisation
- CUS-F07 — Shopping cart management
- CUS-F08 — Checkout and order placement
- CUS-F09 — COD payment handling
- CUS-F10 — Order tracking and delivery
- CUS-F11 — Order history and order details
- CUS-F12 — Customer complaints and support
**Gathering rule:** Treat these as the agreed functional areas and gather detailed requirements systematically within each one. Add or revise a functional area if a genuine gap is identified during detailed analysis.

### CUS-F01 — Customer onboarding and authentication

**Status:** Existing decisions reconfirmed
**First-launch classification:** First-launch required
**Confirmed requirements:**

- Customers may access and browse the app as guests without registering or logging in.
- Guests may manage a shopping cart.
- Registration is required when proceeding to checkout.
- Registration requires a mobile number, OTP verification and full name.
- Each customer account is associated with one verified mobile number.
- A new mobile number may be used to register a separate account.
- Changing the mobile number on an existing account is not supported in the first launch.
- Logout securely ends the authenticated session and returns the app to guest mode.
- Returning customers remain logged in between app sessions.
- Customer cart and account data are preserved through logout and can be accessed again after login.
**Open details to define:** OTP provider/delivery, expiry, resend and attempt limits; duplicate registration and account recovery; session expiry and revocation; guest-to-authenticated cart transfer/merge; logout and authentication behaviour during network failure; and any additional authentication/security edge cases.

### CUS-F01 / OTP-001 — SMS OTP delivery

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Customer registration and login use an OTP sent to the customer's registered mobile number by SMS.
**Still to define:** OTP validity period, resend cooldown and limits, verification attempt limits, SMS provider, delivery failure handling, and any fallback process.

### CUS-F01 / OTP-002 — OTP validity period

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** An SMS OTP remains valid for 5 minutes from the time it is issued. After expiry, it cannot be used for verification.
**Still to define:** Resend cooldown and limits, verification attempt limits, invalidation of previous OTPs when a new OTP is issued, and SMS delivery failure handling.

### CUS-F01 / OTP-003 — OTP resend cooldown

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** After an OTP is sent, the customer must wait 30 seconds before the Resend OTP option becomes available.
**Still to define:** Maximum resend count within a time window, verification attempt limits, whether issuing a new OTP invalidates the previous OTP, and SMS delivery failure handling.

### CUS-F01 / OTP-004 — OTP resend request limit

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** A customer may request a maximum of 5 OTPs within a 15-minute window for the same mobile number. After reaching the limit, further OTP requests are blocked until the restriction period ends.
**Still to define:** Whether the 15-minute window is fixed or rolling, verification attempt limits, whether a newly issued OTP invalidates previous OTPs, and SMS delivery failure handling.

### CUS-F01 / OTP-005 — Incorrect OTP attempt limit

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** A customer may enter an incorrect OTP up to 5 times for a given OTP. After the fifth incorrect attempt, that OTP becomes unusable. The customer must request a new OTP, subject to the resend limit and cooldown rules.
**Still to define:** Whether a new OTP invalidates the previous OTP immediately, how attempt counters are enforced across multiple OTPs, and SMS delivery failure handling.

### CUS-F01 / OTP-006 — Invalidate previous OTP when resending

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** When a new OTP is issued for a mobile number, the previously issued OTP becomes invalid immediately, even if its original validity period has not ended. Only the most recently issued OTP is valid for verification.

### CUS-F01 / OTP-007 — SMS delivery failure or delay

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** If OTP delivery fails or is delayed, the app must communicate that the OTP may not have been delivered yet and provide a retry path after the 30-second resend cooldown, subject to the 5-requests-per-15-minute limit. A customer must not be registered or authenticated until a valid OTP is successfully verified. Do not represent an OTP as delivered unless delivery status is confirmed by the SMS provider.

### Requirements-gathering quality rule — Developer-level completeness

**Status:** Confirmed process decision
**Decision:** Ask requirements questions from a developer/implementation perspective. For every functionality or module, actively identify ambiguities, missing decisions, edge cases, validation rules, state transitions, permissions, data requirements, integration behaviour, failure modes, retry/idempotency concerns, concurrency/security risks, and acceptance conditions that would otherwise force developers to guess. Do not avoid necessary clarification questions. Ask one focused question at a time, but continue until the functionality is sufficiently unambiguous to implement and test. Distinguish confirmed requirements from proposals and unresolved decisions.

### CUS-F01 / OTP-008 — Rolling OTP resend limit window

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Enforce the maximum of 5 OTP requests per mobile number within a rolling 15-minute window. Each OTP request stops counting 15 minutes after that individual request was made. When one request ages out, one further request becomes available, provided the 30-second resend cooldown is also satisfied.

### CUS-F01 / OTP-009 — OTP rate limiting across devices

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Enforce OTP resend cooldown and rolling-window request limits centrally on the backend for each mobile number, across all devices and app sessions. Using another device must not reset or bypass the mobile-number-based limits.

### CUS-F01 / OTP-010 — OTP verification attempts across devices

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** The maximum of 5 incorrect verification attempts applies to each issued OTP across all devices and app sessions. The backend maintains the attempt counter. Switching devices must not reset or bypass the remaining attempt count. After the fifth incorrect attempt, that OTP becomes unusable on every device.

### CUS-F01 / OTP-011 — IP-address-based OTP rate limiting

**Status:** Deferred / Not required for first launch
**Decision:** A separate IP-address-based OTP request limit is not required for the current first-launch scope. The confirmed backend-enforced mobile-number-based resend and verification limits remain required. Reassess IP/device/network-level abuse controls during security review before launch if risk assessment indicates they are necessary.

### CUS-F01 — Unified mobile-number registration and login workflow

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Use one mobile-number authentication flow rather than separate Register and Login entry points. The customer enters a mobile number and verifies the SMS OTP. After successful verification, the backend determines whether an account exists for that number. Existing customers are authenticated and continue to their intended destination. New customers are asked to provide their full name, then their account is created and they continue the original flow (including checkout when that was the entry point).

### CUS-F01 — Customer full-name field validation

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** New customer registration uses one Full Name field rather than separate First Name and Last Name fields. Trim leading and trailing whitespace and reject values containing only whitespace. Require a minimum of 2 characters. Do not impose overly restrictive character rules; legitimate names may contain spaces, hyphens and characters from different writing systems.
**Still to define:** Maximum length, treatment of repeated internal spaces, allowed punctuation/control characters, and whether the name can be edited after registration.

### CUS-F01 — Customer full-name maximum length

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** The Full Name field has a maximum length of 100 characters, measured after trimming leading and trailing whitespace. Enforce the same limit in the client and backend.

### CUS-F01 / CUS-F02 — Customer full-name editing

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Customers may edit their Full Name from the Profile section after registration. Apply the same validation rules: trim leading/trailing whitespace, reject empty or whitespace-only values, minimum 2 characters and maximum 100 characters. The registered mobile number remains non-editable in the first launch.

### CUS-F01 / CUS-F07 — Cart selection when a guest logs into an existing account

**Status:** Confirmed at policy level; detailed handling remains open
**First-launch classification:** First-launch required
**Decision:** When a guest customer logs into an existing account and both the current guest session and the account have carts, the app must ask the customer which cart they want to continue with: the current guest cart or the cart already associated with their account. Do not automatically merge the carts.
**Still to define:** Exact prompt wording and presentation; what happens to the unselected cart; whether the choice is made before or after authentication completes; and how product availability, price and stock are revalidated for the selected cart.

### CUS-F01 / CUS-F07 — Handling the unselected cart

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** When the customer chooses one cart during guest-to-account cart selection, that cart becomes the active cart. The unselected cart is discarded/cleared. Before the customer confirms the choice, the app must clearly inform them that the other cart will be cleared. Do not silently discard either cart.

### CUS-F01 / CUS-F07 — Timing of guest/account cart choice

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Immediately after a guest successfully authenticates into an existing customer account, if both a guest-session cart and an account-associated cart exist, the app must ask the customer which cart to continue with. This choice must be presented as part of the post-login flow, before the customer continues using the authenticated app. The customer selects one cart; the other is cleared only after the customer has been informed and confirms the choice.

### CUS-F01 / CUS-F07 — Interrupted cart selection

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** If the customer logs in but does not complete the guest/account cart choice because they close the app, lose connectivity or otherwise leave the flow, preserve both carts. Do not delete either cart until the customer selects one and confirms the choice. Present the unresolved cart-selection prompt again when the customer next opens/uses the authenticated app. The choice must be safely resumable without duplicating or losing cart data.

### CUS-F07 — Guest cart persistence duration

**Status:** Confirmed at product-policy level; technical behaviour to validate
**First-launch classification:** First-launch required
**Decision:** A guest cart does not have a time-based expiry. It should remain available until the customer deletes/uninstalls the app. Do not automatically clear a guest cart merely because a period of inactivity has passed.
**Technical clarification required:** Confirm behaviour when app data/storage is cleared, the app is reinstalled, the device is changed, or the operating system removes app data. Do not promise recovery across these events unless the cart is stored/recoverable through an identified backend mechanism.

### CUS-F07 — Guest cart storage location

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Store the guest cart persistently on the customer's device. It must survive normal app closure and device restarts without requiring login. The cart is retained on the same app installation until the customer deletes/uninstalls the app or clears its app data. The app must use this local guest cart in the post-login cart-selection workflow. Recovery after uninstall, app-data clearing or changing devices is not promised by this decision.

### CUS-F07 — Guest cart item data

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Each guest cart item stores the Product ID, Merchant ID, Outlet ID, selected quantity, and selected product variants/customisations when applicable. A per-item added/updated timestamp is not required as a customer-facing or functional cart requirement. Technical audit timestamps may be used internally if justified, but they must not create an inactivity-based cart expiry. Product price, stock and availability are not authoritative merely because they are stored locally; these must be validated against the backend when needed, especially before checkout.

### CUS-F07 — One outlet per cart

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** A cart may contain products from only one outlet at a time. Products from another outlet or merchant cannot be added to the same active cart. This keeps each checkout/order associated with one outlet.
**Still to define:** Customer experience when attempting to add an item from a different outlet, including whether to replace/clear the existing cart or cancel the add-item action.

### CUS-F07 — Adding an item from a different outlet

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** If a customer has items from one outlet in the cart and attempts to add an item from another outlet, show a confirmation dialog explaining that the current cart must be cleared to add the new item. Provide two actions: (1) Clear current cart and add the new item; (2) Keep current cart and cancel the add-item action. If the customer confirms, clear the old cart and add the new item. If they cancel, retain the old cart unchanged.

### Requirements ID convention clarification

**Status:** Process convention
**Decision:** CUS-F01, CUS-F02, etc. identify Customer App functional areas/modules. Detailed requirements belong under their relevant functional area. Sub-identifiers such as OTP-001 identify a specific topic/sequence of requirements within that area. Keep each recorded requirement traceable to its parent functional area and do not change previously assigned IDs silently. In future records, make the parent functional area and individual requirement identifier explicit and consistent.

### CUS-F07 — Cart item and cart removal controls

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Customers can increase and decrease the quantity of an individual cart item, remove an individual item, and clear the entire cart. Clearing the entire cart requires a confirmation before the cart is emptied. Removing an individual item does not require a separate confirmation. If quantity is decreased to zero, treat the action as removal of that item.
**Still to define:** Quantity limits, minimum/maximum values, stock-related quantity restrictions, and whether quantity changes are allowed when the device is offline.

### CUS-F07 — Cart and inventory synchronization strategy

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** Use REST API validation/persistence, WebSocket inventory-change notifications, and mandatory transactional backend validation at order placement. Frontend behaviour by situation:

- Add product: API request validates product and outlet availability before accepting the addition.
- Increase quantity: API validation with immediate frontend feedback.
- Decrease quantity: immediate UI update and API persistence.
- Remove product: immediate UI update and API persistence.
- Open cart: fetch latest inventory and prices through API.
- Cart remains open: receive relevant stock-change notifications through WebSockets.
- App returns to foreground: refresh through API.
- WebSocket disconnects: reconnect and fetch latest inventory to reconcile missed updates.
- Place order: mandatory atomic backend validation of all order items and inventory before successful order creation.
**Reliability principle:** WebSocket notifications are signals to refresh/reconcile data, not the source of truth. Backend/database inventory remains authoritative. Frontend must handle stale data, reconnects, out-of-order responses, and failed requests without showing unconfirmed changes as confirmed.

### CUS-F07 — Unavailable products in cart

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** If a product in the customer's cart becomes unavailable, keep it visible in the cart and clearly mark it as unavailable. Do not automatically remove it. Block checkout/order placement while the cart contains an unavailable item. The customer must remove the unavailable item or wait until it becomes available again before proceeding. If availability changes back to available, the cart should reflect the latest backend-confirmed state.

### CUS-F07 — Product price changes while in cart

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** If a product's price increases after it has been added to the cart, keep the item in the cart, show the previous and current prices and the increase, recalculate the cart total, and require the customer to acknowledge the updated price before placing the order. If the customer does not agree, they can remove the item. Acknowledgement is tied to the specific updated price; if the price increases again, new acknowledgement is required. If the price decreases, apply the lower price automatically, recalculate the total, and do not require acknowledgement. Backend must revalidate prices at order placement; frontend acknowledgement does not override backend validation.

### CUS-F07 — Maximum purchase quantity per product

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** The available stock quantity sets the absolute maximum quantity a customer can purchase. A merchant may configure a lower maximum purchase quantity for an individual product. The customer's permitted quantity must not exceed the lower of the available stock quantity and the merchant-configured maximum. If the merchant has not configured a maximum purchase quantity, the available stock quantity is the limit. The backend must enforce this rule; frontend limits are for customer feedback and must not be treated as authoritative.

**Implementation considerations to validate:** The backend must re-check both current stock and the applicable merchant limit when quantity changes are submitted and during atomic order placement. Concurrent orders must not allow the stock limit to be exceeded. The behaviour when stock falls below the quantity already in a cart, or when a merchant lowers the maximum below an existing cart quantity, remains to be defined.

### CUS-F07 — Stock decreases below the quantity already in a cart

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** If the quantity of a product already in a customer's cart exceeds the latest available stock, retain the customer's selected cart quantity; do not automatically reduce it. Clearly inform the customer of the currently available quantity and prevent checkout/order placement until the customer reduces the cart quantity to the available stock or below. Revalidate the quantity against authoritative backend inventory when the customer changes it and again during atomic order placement.

### CUS-F07 — Customer comfort and convenience on the cart page

**Status:** Confirmed
**First-launch classification:** First-launch required
**Decision:** The cart page must provide a comfortable, clear and low-friction experience. Cart-related issues such as stock reductions, purchase-limit changes, price changes and unavailable products should be communicated clearly and handled with the least possible inconvenience to the customer. Preserve the customer's cart and selections wherever possible; do not silently remove or change items or force the customer to rebuild the cart. Require customer action only when necessary to maintain accurate pricing, availability or valid order rules.
**Design principle:** Protect business rules while minimizing customer effort and frustration. The cart should make it easy to understand what needs attention and resolve it without restarting the shopping process.

### Development and first-release quality principles — Confirmed

- Lahm's applications must be developed to a high, production-quality standard comparable to established platforms. Customers and end users must not feel that they are using an MVP or a limited-quality first release.
- Do not reduce or omit necessary features merely to label the first release as an MVP. Preserve the functionality required for a complete, reliable user experience.
- At the same time, prioritize completing and releasing the first version as quickly as reasonably possible, without compromising necessary features or quality.
- During requirements gathering and planning, proactively identify and clearly tell the user whenever a requirement or feature is likely to require substantial additional development, integration, or testing time. Explain the likely impact so scope, sequencing, and implementation approach can be considered early.
- Prefer efficient implementation, sensible sequencing, reuse, and focused testing over cutting necessary functionality or accepting lower quality.
- Do not treat the previously discussed merchant-side stock-reduction warning as a confirmed requirement; the user said it is not needed.

### Merchant reduces a product's maximum purchase quantity while it is in customer carts — Confirmed

- If a merchant reduces a product's configured maximum purchase quantity below a quantity already selected by a customer, Lahm must not silently reduce or remove the customer's selected quantity.
- Keep the selected quantity visible and clearly inform the customer of the new maximum allowed quantity.
- Prevent checkout until the customer reduces the quantity to the new maximum or below.
- Preserve all other cart items and selections; do not require the customer to rebuild the cart.
- The backend must enforce the latest merchant-configured maximum during quantity updates and order placement.

### Cart quantity update fails because of a network/API error — Confirmed

- Do not show a separate error message or force a retry prompt for an ordinary failed quantity update.
- Keep the cart displaying the last successfully saved quantity; do not leave an unsaved quantity displayed as though it were saved.
- The customer can notice that the quantity did not change and retry the action themselves.
- Do not lose or alter the previously saved cart state because an update request failed.

### Cart quantity update API/network failure — Confirmed

- If a customer increases or decreases a cart item's quantity but the API request fails, show a clear error notification/toast.
- Do not present the failed quantity change as successfully saved. The cart must continue to reflect the last successfully saved quantity.
- No separate retry button or forced retry flow is required. The customer can notice that the quantity did not change and manually try the quantity action again.
- Preserve the rest of the cart; do not clear or rebuild it because one update failed.

### Cart item removal API/network failure — Confirmed

- If a customer removes a cart item but the API request fails, show a clear error notification/toast.
- Keep or restore the item in the cart because the removal was not successfully saved.
- Do not present the item as permanently removed when the backend has not confirmed the removal.
- The customer may manually try removing the item again.

### Clear Cart confirmation and failure handling — Confirmed

- When a customer selects Clear Cart, show a confirmation dialog before proceeding. Do not clear the cart immediately.
- Only clear the cart after the customer confirms.
- If the clear-cart API request fails, retain the cart contents and show a clear error notification/toast.
- If the request succeeds, show the empty-cart state.

### Cart persistence across app restarts and lifecycle events — Confirmed

- Preserve the customer's cart when the app is closed, backgrounded, or the device is restarted. Reopening Lahm must allow the customer to continue with the saved cart rather than rebuild it.
- Keep the cart until the customer clears it, successfully places an order, or logs out.
- Apply this alongside the previously confirmed guest-cart persistence rule: a guest cart is stored locally and remains available until the app is uninstalled or its data is cleared. Guest users have no logout action unless they authenticate.

### Cart synchronisation across devices — Confirmed

- For authenticated customers, maintain one account-level cart that is synchronised across devices.
- Cart changes made on one device must be reflected when the same customer uses Lahm on another device.
- The backend is the authoritative source for the authenticated customer's cart. Device-local UI must reconcile with the latest server cart and handle stale or concurrent updates safely; do not silently overwrite newer changes with stale device state.
- This cross-device synchronisation applies to authenticated customers. Guest carts remain local to the device until the guest authenticates and follows the previously confirmed cart-selection flow when an account cart also exists.

### Concurrent cart changes across devices — Confirmed

- If the same authenticated customer's cart is open on multiple devices and changes are made concurrently, Lahm must reconcile the devices with the latest server-confirmed cart state.
- An older or delayed update from one device must not overwrite a newer successful change from another device.
- When concurrent changes conflict, refresh/reconcile the affected device with the latest authoritative cart state so both devices converge on the same cart.
- Keep the customer informed when necessary, but do not silently lose a successfully saved newer change.

### Cart after order placement — Confirmed

- After an order is successfully placed, clear the items included in that order from the customer's active cart.
- The customer starts with an empty cart when shopping again after placing the order.
- If order placement fails or is not confirmed as successful, do not clear the cart; preserve its contents so the customer can retry or review them.
- Cart clearing must be tied to confirmed order success, not merely to the customer tapping Place Order or a request being initiated.

### Merchant/outlet closes while its products are in the cart — Confirmed

- Keep the affected products visible in the cart; do not automatically remove them when the merchant/outlet closes.
- Clearly communicate that the outlet is currently closed/unavailable.
- Prevent checkout/order placement while the outlet is closed.
- Allow the customer to continue with the same cart if the outlet becomes available again, subject to fresh server-side availability, stock, price, and purchase-limit validation.
- Preserve the customer's other cart contents and selections.

### Unavailable products in cart — Updated decision; supersedes earlier checkout-blocking rule for unavailable items

- This behaviour applies both when a merchant temporarily pauses/disables a product and when the product's available stock reaches zero.
- Keep the unavailable product visible in the cart and clearly tell the customer that it is unavailable and will not be included in the order.
- Allow the customer to continue checkout with the remaining available products; an unavailable product alone must not block checkout.
- Exclude unavailable products from the order items and order total. Do not silently include them or charge for them.
- Do not automatically remove the unavailable product from the displayed cart; preserve it visibly so the customer understands what happened.
- This decision supersedes the earlier rule that any unavailable product remaining in the cart blocks checkout. The separate rule for a product whose stock has decreased below the customer's selected quantity remains: the customer must reduce the quantity to the currently available amount before ordering that product.
- Backend checkout/order validation must recheck availability and ensure unavailable items are excluded safely and transparently.

### Delivery fee changes before order confirmation — Confirmed

- If the applicable delivery fee changes while the customer is shopping or before order confirmation, show the latest applicable fee clearly at checkout before the customer confirms the order.
- Recalculate and display the updated order total using the latest delivery fee.
- Do not silently charge a different delivery fee from the amount shown to the customer at the final confirmation step.
- The backend must calculate and validate the authoritative delivery fee at order placement.

### Cart price breakdown and estimated order total — Confirmed

- Clearly separate the product subtotal from other applicable charges in the cart/checkout price summary.
- Show the delivery fee when it is available/calculated.
- Show applicable taxes and discounts when they apply.
- Display the resulting estimated/final order total clearly so the customer can understand the components of the amount payable.
- Do not display inapplicable charges as if they were being applied. The backend remains authoritative for price, tax, discount, delivery-fee calculations and final order validation.

### Displaying product price changes in the cart — Confirmed

- When a product's price changes after it has been added to the cart, show the previous price alongside the updated price so the customer can clearly understand the change.
- Apply the previously confirmed handling: price increases require customer acknowledgement before ordering; price decreases apply automatically and recalculate the cart total.
- If the price increases again after the customer has acknowledged a previous increase, obtain fresh acknowledgement for the new price.
- The backend must revalidate the current authoritative price at order placement.

### Cart item information and controls — Confirmed

- Each cart item must display its product image, product name, selected variant/customisations where applicable, current unit price, quantity controls (increase/decrease), item subtotal, and a remove action.
- Display price changes using the previously confirmed previous-price/current-price treatment and acknowledgement rules.
- Keep item information and controls clear and easy to review before checkout.

### Cart outlet identification — Confirmed

- Clearly display the merchant/outlet name and relevant store information prominently above the cart items.
- Since one cart can contain products from only one outlet, the cart should make the selected outlet clear throughout cart review and checkout.

### Delivery address visibility and selection from cart — Confirmed

- Display the customer's currently selected delivery address in the cart.
- Provide an option to change the delivery address before checkout.
- When the address changes, revalidate outlet serviceability and recalculate any address-dependent delivery fee and order information using authoritative backend data.
- If the newly selected address is not serviceable, clearly communicate this and prevent placing an order for that address while allowing the customer to change to a serviceable address.

### Empty cart experience — Confirmed

- When a customer opens the cart with no products, show a clear empty-cart illustration and a friendly message such as “Your cart is empty”.
- Provide a clear action for the customer to explore merchants and products.
- Do not show irrelevant checkout controls or a price summary when the cart is empty.
- Keep the empty state visually clear, polished, and consistent with the overall production-quality customer experience.

### Cart loading experience — Confirmed

- When the cart is opened and Lahm is fetching the latest cart data, prices, and product availability from the backend, show a polished loading state.
- Avoid showing a blank screen or presenting stale information as if it were current while the refresh is in progress.
- The loading experience must be clear, responsive, and consistent with the production-quality customer experience.

### Cart loading failure — Confirmed

- If the cart cannot be loaded/refreshed because of a network or server failure, show a clear error message and a Retry option.
- Preserve the previously saved cart; do not clear it or replace it with an empty cart because loading failed.
- Do not present stale cart, price, or availability information as freshly verified. Clearly distinguish previously saved information from data that could not be refreshed, and require authoritative validation before order placement.

### Guest-to-account cart selection on authentication from any screen — Confirmed

- The previously agreed guest-cart/account-cart selection flow applies whenever a guest authenticates, not only when authentication happens during checkout.
- If both the guest cart and the authenticated account cart contain items, ask the customer which cart they want to continue with. Do not merge the carts automatically.
- Preserve both carts while the customer is deciding. Clear the unselected cart only after clearly informing the customer and receiving their confirmation.
- If the selection flow is interrupted, preserve both carts and ask the customer to choose again when appropriate.
- If only one of the two carts contains items, retain that cart without asking the customer to choose between two populated carts.

### Authenticated customer logout and cart retention — Confirmed; clarifies earlier persistence wording

- When an authenticated customer logs out, securely clear the authenticated session and any account-specific cart data cached locally on that device so it is not exposed to the next person using the device.
- Retain the customer's cart against their account on the backend; logging out must not delete the account cart.
- When the same customer logs in again, restore/synchronise their account cart from the backend.
- This clarifies the earlier statement that the cart remains until logout: logout ends the local authenticated session and removes locally accessible account data, but does not delete the server-side account cart.
- Guest cart behaviour remains separate and follows the previously confirmed guest-cart persistence and guest-to-account selection rules.

### Cart item ordering — Confirmed

- Customers must not be able to manually reorder cart items (for example, by dragging and dropping).
- The application automatically determines and displays the order of cart items.
- The exact automatic ordering rule is an implementation detail to be selected during design; do not assume that newly added items must appear at the bottom.
- Avoid adding manual sorting/reordering controls because they are not required and would add unnecessary development complexity.

### Customer-added notes/special instructions on cart items — Deferred; not required for the first release

- Do not provide a general customer-added notes or special-instructions field on cart items in the first release.
- Continue to support product-specific variants/customisations that are part of the product's defined selection options, as previously agreed.
- Do not add a free-text notes feature now; it may be reconsidered later if a validated business need arises.

### Maximum number of distinct products in a cart — Rejected; no customer-facing limit

- Do not impose an arbitrary business/product-count limit on how many different products a customer can add to the cart.
- Do not add a customer-facing cart item-count restriction or related UI.
- Continue enforcing the already agreed per-product stock and merchant-configured purchase limits, and any necessary technical/security safeguards must not be presented as an arbitrary shopping restriction.

### Direct quantity entry in cart — Rejected; use quantity controls only

- Customers must not be able to tap the displayed quantity and type a number directly.
- Customers change cart quantities using the existing increase (+) and decrease (−) controls only.
- Apply the previously confirmed backend stock and merchant-configured maximum purchase quantity validations to every quantity change.

### Cart icon item-count badge — Confirmed

- Display a small badge on the cart icon showing the number of products currently in the cart while the customer browses the app.
- Keep the displayed count synchronised with the latest cart state, including successful additions, removals, quantity changes, and cross-device updates for authenticated customers.
- The badge represents the number of distinct cart products/items, not the sum of their quantities. If a different counting convention is needed, clarify it during UI specification rather than silently changing the meaning.

### Cart badge count for unavailable products — Confirmed

- Include unavailable products in the cart icon's distinct-product count while they remain in the cart.
- The badge reflects products present in the cart, not only products currently eligible to be ordered.

### Cart badge count when product quantity changes — Confirmed

- The cart badge counts distinct products, not total units.
- Increasing or decreasing the quantity of an existing product does not change the badge count.
- Example: one product with quantity five is still counted as one in the cart badge.

### Cart badge when cart becomes empty — Confirmed

- When the cart contains zero products, hide the cart count badge rather than displaying a zero badge.
- After successful order placement clears the cart, the badge must disappear. The same applies whenever the customer removes the final product or clears the cart successfully.

### Cart navigation accessibility — Confirmed

- Provide a consistently accessible cart entry point in the Customer App so customers can open their cart from the app's relevant browsing/navigation screens without having to return to the home screen.
- Keep the cart icon and its distinct-product count badge synchronised with the current cart state.
- Exact placement and visibility on individual screens will be defined in the UI/navigation specification; do not force the icon onto screens where it would conflict with a focused task or established navigation pattern.

### Cart security and account isolation — Confirmed

- A customer must never be able to view or access another customer's authenticated cart on a shared device.
- On logout, securely clear the previous customer's authenticated session and locally cached account-specific cart data.
- On login, load only the authenticated customer's cart from the backend, after verifying the account identity and authorization.
- Backend cart access and all cart mutations must be scoped to the authenticated customer; never trust a customer/account identifier supplied by the client without server-side authorization.
- Keep guest cart data separate from authenticated account cart data and follow the previously confirmed guest-to-account cart selection flow.

### CUS-F07 consistency review — In progress

**Status:** Review finding; one business-rule clarification required before CUS-F07 can be marked fully reviewed.
**Consistent decisions confirmed by review:**

- An outlet being closed remains a separate condition that blocks the order for that outlet.
    - Unavailable individual products can be excluded from an order while the rest of the cart proceeds; this supersedes the earlier unavailable-item checkout block.
- A product with positive stock but less stock than the selected quantity requires the customer to reduce the quantity to the available amount. A product with zero stock is treated as unavailable and excluded from the order under the later decision.
- Authenticated cart data is account-scoped on the backend; guest cart data remains device-local until authentication.
- Cart updates and order placement require authoritative backend validation; client/WebSocket state is not authoritative.
**Open consistency question:** The confirmed rules say that unavailable products remain visible in the cart and are excluded from the order, while the successful-order rule says the customer starts with an empty cart after placing an order. It is not yet explicit whether unavailable products excluded from the successful order should also be cleared at that point or remain in the cart. Do not assume either behaviour until the customer confirms.

### CUS-F07 — Cart cleanup after successful order placement

**Status: Confirmed**

When an order is successfully placed, the application must clear the entire cart, including products that were marked unavailable and excluded from that order. The customer starts the next shopping session with an empty cart. Unavailable products must remain visible in the cart until the order is successfully placed; they must not be silently removed beforehand. If order placement fails, the cart must remain unchanged.

### CUS-F07 — Cart modifications require an active internet connection

**Status: Confirmed**

The customer must have an active internet connection to add products to the cart or change cart quantities. The app must not accept offline cart modifications for later synchronisation. If connectivity is lost, keep the existing cart visible, disable cart modification controls, and show a clear connection message. When connectivity returns, refresh the cart from the backend and re-enable controls after the latest cart state is available. This avoids offline-sync conflicts involving stock, prices, outlet status, and duplicate updates.

### CUS-F07 — Offline cart interaction behaviour (revised decision)

**Status: Confirmed; supersedes the earlier control-disabling approach**

Cart controls must remain enabled and must not be visually disabled solely because the device is offline. If the customer attempts any cart modification while there is no internet connection—including adding a product, increasing or decreasing quantity, removing an item, or clearing the cart—the app must show a clear error notification explaining that the internet connection is unavailable. The attempted change must not be applied or saved locally, and the existing cart must remain unchanged. No offline cart changes are queued for later synchronisation. Once connectivity returns, customers can retry their actions.

### CUS-F07 — Cart update interrupted before server confirmation

**Status: Confirmed**

If a cart modification request is interrupted by a network disconnection before the backend confirms it, the app must show an error notification and retain the last successfully saved cart state and quantity. It must not present the unconfirmed change as saved. The customer can retry after connectivity returns. The app should refresh or reconcile with the backend before retrying when the outcome of the interrupted request is uncertain, to avoid duplicate or conflicting updates.

### CUS-F07 — Prevent conflicting rapid cart quantity updates

**Status: Confirmed**

When a customer changes an item's quantity, the app must prevent another quantity update for that same cart item from being submitted until the previous update has been confirmed by the backend. This avoids overlapping requests and conflicting quantity results. After confirmation, the customer can make the next change. The app must continue to show the last successfully saved quantity and handle failures using the confirmed cart-update error behaviour.

### CUS-F07 — Independent updates for different cart items

**Status: Confirmed**

The customer may update a different cart item while another item's quantity update is still pending. Updates must be coordinated independently per cart item: prevent overlapping quantity updates for the same item, but do not block updates to other items. The backend must safely handle concurrent cart-item updates and preserve a consistent cart state.

### CUS-F07 — Removing an item while its quantity update is pending

**Status: Confirmed**

If a quantity update is pending for a cart item and the customer requests removal of that same item, the app must wait for the pending quantity update to finish before processing the removal. The removal must then be applied in order, without overlapping conflicting operations for that item. If the quantity update fails, handle that failure first and then process the customer's removal request if it is still valid. Do not lose the customer's removal intent merely because the preceding update failed.

### CUS-F07 — Clear Cart while item updates are pending

**Status: Confirmed**

If the customer selects Clear Cart while one or more cart-item updates are pending, the app must wait until all pending cart operations have finished before submitting the clear-cart operation. Clear Cart must execute after those operations, not overlap with them. If a preceding operation fails, handle its failure and reconcile the cart state before proceeding with the customer's still-valid Clear Cart request. The app must not lose the customer's clear-cart intent.

### CUS-F07 — Cart operations continue when the customer leaves the cart screen

**Status: Confirmed**

A cart operation already submitted must continue independently of the cart screen's visibility. Navigating to another screen must not cancel a pending quantity update, item removal, or Clear Cart operation. The app must handle the backend result and keep the cart state consistent when the customer returns. The customer must not be shown an unconfirmed operation as successful.

### CUS-F07 — Refresh cart after app restart

**Status: Confirmed**

When the customer reopens the app after it was closed during a pending cart operation, the app must fetch the latest cart state from the backend before presenting the cart as current. It must display the backend-confirmed quantity and cart contents, not assume that an interrupted request succeeded or failed based only on its previous local state. If the refresh fails, show an appropriate error and do not present stale cart data as verified.

### CUS-F07 — Synchronise cart changes across devices

**Status: Confirmed**

When the same authenticated customer account is active on multiple devices, a cart change made on one device must be reflected on the other device(s) while their cart screens are open. The app must refresh or receive a timely update from the backend and show the latest confirmed cart state. Backend data remains authoritative; synchronisation must safely handle concurrent changes and must not overwrite a newer cart state with an older update. This real-time or near-real-time cross-device synchronisation adds implementation and testing complexity, but it is a confirmed requirement and must not be silently dropped.

### CUS-F07 — Resolve simultaneous quantity updates across devices

**Status: Confirmed**

If the same cart item is updated from multiple devices at nearly the same time, the backend must determine the order in which updates are accepted. The latest successfully accepted update becomes the authoritative quantity and must be synchronised to all active devices. A device must not continue presenting an older quantity as current after receiving the newer confirmed cart state. The backend must handle concurrent requests safely so that the final quantity is deterministic and consistent across devices.

### CUS-F07 — Reflect item removal across devices

**Status: Confirmed**

When a customer removes a cart item on one device, that item must automatically disappear from the cart displayed on the customer's other active devices, without requiring a manual refresh. The change must be reflected only after it is confirmed by the backend, and all devices must converge on the latest authoritative cart state.

### CUS-F07 — Clear Cart synchronisation across devices

**Status: Confirmed**

When the customer successfully clears the cart on one device, the entire cart must automatically become empty on the customer's other active devices without requiring manual refresh. The change must be propagated after backend confirmation, and all devices must reflect the same authoritative empty-cart state.

### CUS-F07 — Cart and session isolation when logging out from one device

**Status: Confirmed**

Logging out from one device must not remove or modify the customer's cart on the backend, and must not log the customer out from other devices. Other devices where the customer remains authenticated must retain access to the same account cart and continue receiving cart synchronisation updates. The logged-out device must clear its account-specific local session and cart data so another person using that device cannot access the previous customer's information. The customer's backend cart remains available when they log in again.

### CUS-F07 — Logout while cart operations are pending

**Status: Confirmed**

If the customer requests logout while cart operations are pending, the app must wait for those already-submitted operations to finish before completing logout. It must not silently discard the customer's submitted cart changes. If an operation fails or its outcome is uncertain, handle the failure and reconcile the backend cart state before completing logout. Logout must still handle network failure safely and must not leave the customer's account data accessible on the device.

### CUS-F07 — Logout when a pending cart update loses connectivity

**Status: Confirmed**

If the customer requests logout while a cart update is pending and the internet connection is lost, the app must wait for the pending cart update to be resolved rather than completing logout immediately. Once connectivity returns, reconcile the request with the backend and complete the pending operation or establish its final outcome before completing logout. Do not silently discard the submitted update. The app must clearly communicate that logout is waiting for the pending cart update and handle prolonged connection loss without falsely reporting that the update or logout succeeded.

### CUS-F07 — Resume a pending logout after app closure

**Status: Confirmed**

If the customer force-closes the app while logout is waiting for a pending cart update, the app must remember the pending logout intent securely. When the customer next opens the app, it must resume resolving the pending cart operation with the backend and complete logout once the operation's final outcome has been established. The app must not treat the interrupted update as successful without backend confirmation, and it must not expose the customer's account data to another person using the device while logout is pending. If connectivity is unavailable, clearly communicate that the pending logout cannot yet be completed.

### CUS-F07 — Explain when logout is waiting for a cart update

**Status: Confirmed**

When logout is waiting for a pending cart update to be resolved, the app must show a clear waiting message, for example: “Please wait. We're saving your cart changes before logging you out.” The message must explain why logout has not completed. The app must not imply that the cart update or logout has succeeded until the relevant backend outcome is confirmed.

### CUS-F07 — Cart update timeout and safe retry

**Status: Confirmed**

If a cart update takes unusually long and reaches the request timeout, the app must show a clear timeout notification. Before allowing the customer to retry, the app must reconcile with the backend to determine whether the original request was applied. If it was applied, display the confirmed cart state and do not submit a duplicate update. If it was not applied, allow the customer to retry. If the outcome remains uncertain, do not blindly resend the operation; continue reconciliation and communicate the pending state. Backend operations must be designed to safely handle retries and prevent duplicate or conflicting changes.

### CUS-F07 — Per-item loading feedback for quantity updates

**Status: Confirmed**

When the customer taps the increase or decrease quantity control, show a small loading indicator on that specific cart item while the backend update is pending. Keep other cart items interactive so the customer can work with them independently. Prevent another quantity update to the same item until its pending update is resolved. Show the confirmed quantity after success; on failure, retain the last successfully saved quantity and show the agreed error notification.

### CUS-F07 — Add-to-cart loading feedback

**Status: Confirmed**

When the customer adds a product from a merchant storefront, the Add control must show a loading indicator while the backend processes the request. The app must wait for backend confirmation before presenting the product as successfully added. Prevent duplicate submissions for the same in-progress add action. On success, update the cart and its badge using the confirmed cart state. On failure, show a clear error notification and do not present the product as added.

### CUS-F07 — Successful add-to-cart notification

**Status: Confirmed**

After the backend successfully confirms that a product has been added to the cart, show a brief success notification such as “Added to cart”. The notification must appear only after confirmed success and must not interrupt the customer's browsing flow.

### CUS-F07 — Adding a product that is already in the cart

**Status: Confirmed**

If the customer adds a product that is already present in the cart, the app must increase the quantity of the existing cart entry rather than create a duplicate entry for the same product and configuration. The backend must validate the requested quantity against current stock and the merchant-configured maximum. The app must show the agreed per-item loading feedback and success or error notification, and must display only the backend-confirmed quantity.

### TEST NOTE

This is a test entry to verify that new content is appended to the end of the existing Lahm requirements document. It is not a product requirement or an approved system behaviour.

[Lahm Daily Discussion & Requirement Activity Log](https://app.notion.com/p/Lahm-Daily-Discussion-Requirement-Activity-Log-42449482fe748192bb8ccf8222becbd0?pvs=21)

### CUS-F08 — Combined Cart and Checkout screen

**Status:** Confirmed

**Timestamp:** 2026-11-26 20:24:17 IST (UTC+05:30)

**Decision:** The Customer App shall use a combined Cart and Checkout screen. Customers can review their cart and continue through checkout within the same screen, rather than being taken to a separate checkout page.

**Delivery address:** Customers shall be able to change the selected delivery address directly from this same Cart and Checkout screen.

**Scope note:** The exact screen layout, all displayed price details, validation sequence, and order-placement behaviour remain to be defined during the CUS-F08 discussion.

### CUS-F08 — Revalidate delivery address and recalculate delivery fee

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:25:10 IST (UTC+05:30)

**Decision:** Whenever the customer changes the delivery address on the combined Cart and Checkout screen, the app shall recheck whether the new address is serviceable and recalculate the delivery charge for that address. The checkout must use the serviceability result and delivery charge applicable to the newly selected address.

**Scope note:** The exact loading feedback, handling while the check is pending, and behaviour when the new address is unserviceable remain to be defined.

### CUS-F08 — Prevent order placement while address validation is pending

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:26:02 IST (UTC+05:30)

**Decision:** When the customer changes the delivery address and Lahm is checking serviceability or recalculating the delivery charge, the customer must not be able to place the order until both checks have completed. Order placement may proceed only after the app has received and applied the results for the currently selected address.

**Scope note:** The behaviour when either check fails, times out, or returns an unserviceable result remains to be defined.

### CUS-F08 — Cart behaviour when the selected address is unserviceable

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:26:30 IST (UTC+05:30)

**Decision:** If the selected delivery address is not serviceable, the customer may continue viewing and reviewing the cart on the combined Cart and Checkout screen. The Place Order action must remain disabled, and the app must clearly explain that delivery is unavailable for the selected address.

**Scope note:** Exact message wording and the detailed recovery flow remain open.

### CUS-F08 — Address-change option for an unserviceable address

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:27:33 IST (UTC+05:30)

**Decision:** When the selected delivery address is unserviceable, the combined Cart and Checkout screen must provide the customer with an option to change the delivery address from that same screen.

### CUS-F08 — Enable Place Order after successful address checks

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:28:48 IST (UTC+05:30)

**Decision:** When the customer selects a new delivery address and the serviceability check confirms that the address is serviceable, and the delivery-charge recalculation completes successfully, the Place Order action must become enabled automatically. This applies to the currently selected address and its completed checks.

### CUS-F08 — Loading feedback during address checks

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:29:19 IST (UTC+05:30)

**Decision:** While the app checks serviceability and recalculates the delivery charge after the customer changes the delivery address, it must show a loading indicator or message so the customer knows these checks are in progress.

### CUS-F08 — Error feedback when address checks fail

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:31:27 IST (UTC+05:30)

**Decision:** If the serviceability check or delivery-charge recalculation fails because of a network or server error, the app must show a notification to inform the customer. It does not need to provide a dedicated Retry button; the customer will decide when to retry.

**Related behaviour:** Place Order must not become enabled based on incomplete or failed checks. A successful check and recalculation for the currently selected address are required before order placement can be enabled.

### CUS-F08 — Automatic dismissal of address-check error notification

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:32:11 IST (UTC+05:30)

**Decision:** An error notification shown when serviceability checking or delivery-charge recalculation fails must disappear automatically after a few seconds. The customer does not need to dismiss it manually.

### CUS-F08 — Retain cart items when changing delivery address

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:32:42 IST (UTC+05:30)

**Decision:** When the customer changes the delivery address, the app must retain the existing cart items rather than automatically removing items that are unavailable at the newly selected address.

**Related existing cart rule:** Items that are unavailable remain visible in the cart but are excluded from the order and payable total, in accordance with the previously confirmed CUS-F07 requirement. This rule also applies when unavailability is identified after an address change.

### CUS-F08 — Identify cart items unavailable at the selected address

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:33:36 IST (UTC+05:30)

**Decision:** If any cart items are unavailable for delivery to the newly selected address, the app must clearly identify those specific items as unavailable in the cart. The items remain visible and are excluded from the order and payable total, as already confirmed.

### CUS-F08 — Place an order with the available cart items

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:34:15 IST (UTC+05:30)

**Decision:** The customer may place an order using the remaining available cart items even when other cart items are unavailable at the selected delivery address. The customer is not required to manually remove unavailable items before placing the order.

**Relationship to existing requirement:** This confirms the previously recorded CUS-F07 rule that unavailable items remain visible in the cart, are excluded from the order and payable total, and do not prevent checkout with available items.

### CUS-F08 — Recalculate checkout amounts when unavailable items are excluded

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:34:46 IST (UTC+05:30)

**Decision:** When cart items are unavailable and excluded from the order, the cart and checkout amounts must automatically update to reflect only the items that can actually be ordered. This includes recalculating the item subtotal, applicable taxes, and delivery charge.

### CUS-F08 — Inform the customer about excluded cart items before order placement

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:36:15 IST (UTC+05:30)

**Decision:** Before the customer taps Place Order, the combined Cart and Checkout screen must clearly indicate that some cart items are unavailable and have been excluded from the order.

### CUS-F08 — Show the exclusion reason directly on each unavailable cart item

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:36:55 IST (UTC+05:30)

**Clarification:** The app must show the reason an item is excluded directly on that item in the cart. The customer should not need to tap a separate notice or indication to view the reason.

### CUS-F08 — Clear the entire cart after successful order placement

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:38:01 IST (UTC+05:30)

**Decision:** After an order is placed successfully, clear the entire cart, including items that were unavailable and excluded from that order. This clearing must happen only after successful order placement.

### CUS-F08 — Prevent repeated order submission

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:38:25 IST (UTC+05:30)

**Decision:** When the customer taps Place Order, the button must become temporarily disabled while the order submission is in progress. This prevents repeated taps from initiating duplicate order submissions. The button's enabled state after the submission attempt must reflect the actual order result and current checkout validity.

### CUS-F08 — Preserve cart when order submission fails

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:38:58 IST (UTC+05:30)

**Decision:** If order placement fails because of a network or server error, the cart must remain unchanged so the customer can try placing the order again. The cart must only be cleared after successful order placement.

### CUS-F08 — Navigate to Order Confirmation after successful placement

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:39:58 IST (UTC+05:30)

**Decision:** After successful order placement, the app must immediately navigate the customer to an Order Confirmation screen showing the order ID and order summary.

### CUS-F08 — Display payment method on Order Confirmation

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:40:27 IST (UTC+05:30)

**Decision:** The Order Confirmation screen must clearly display the payment method as Cash on Delivery (COD).

### CUS-F08 — In-app notification after successful order placement

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:40:55 IST (UTC+05:30)

**Decision:** After an order is placed successfully, the app must provide the customer with an in-app notification confirming that the order was placed successfully.

**Scope distinction:** This confirms an in-app notification. It does not by itself confirm push notifications.

### CUS-F08 — Display estimated delivery time after order placement

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:41:41 IST (UTC+05:30)

**Decision:** The Order Confirmation screen must display an estimated delivery time based on the delivery details available at the time of order confirmation.

**Qualification:** This is an estimate, not a guaranteed delivery time. The estimate should reflect the available delivery information and must not imply a fixed delivery promise.

### CUS-F08 — Display delivery address on Order Confirmation

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:42:07 IST (UTC+05:30)

**Decision:** The Order Confirmation screen must display the delivery address selected for the placed order.

### CUS-F08 — Open full order details from Order Confirmation

**Status:** Confirmed

**Timestamp:** 2026-11-26, 20:43:15 IST (UTC+05:30)

**Decision:** The Order Confirmation screen must provide a “View Order Details” action. When the customer selects it, the app must open a screen or view showing the details of the placed order.

**Clarification:** The customer should access the detailed order information through this action; this answer does not require the full itemised order details to be displayed directly on the initial Order Confirmation screen. The exact fields to display in the order-details view remain to be specified.

**CUS-F08 — Discussion Entry 026: Order Details accessible from My Orders / Order History**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:05:57 IST
- **Decision:** Customers must also be able to access the Order Details view later from the My Orders / Order History section, in addition to reaching it through the “View Order Details” action on the Order Confirmation screen.
- **Scope note:** This confirms a second access path to the same placed-order details view. The exact fields displayed in that view remain open.

**CUS-F08 — Discussion Entry 027: Itemised financial breakdown in Order Details**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:06:29 IST
- **Decision:** The Order Details view must show a complete itemised breakdown, including each item's price and quantity, taxes, delivery charge, and total amount.

**CUS-F08 — Discussion Entry 028: Order Status Timeline in Order Details**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:07:12 IST
- **Decision:** The Order Details screen will not display a historical timeline of order status changes. This does not change the separately established order tracking functionality.

**CUS-F08 — Discussion Entry 029: Downloading or Sharing Order Receipt**

- **Status:** Deferred / Not required for now
- **Timestamp:** 2026-11-27, 11:07:37 IST
- **Decision:** Customers will not have a download or share invoice/receipt action in the Order Details screen for the current release. This is deferred and may be reconsidered later.

**CUS-F08 — Discussion Entry 030: Reordering from Order Details**

- **Status:** Deferred / Not required for now
- **Timestamp:** 2026-11-27, 11:08:18 IST
- **Decision:** Customers will not have a Reorder action in Order Details for the current release. This is deferred and may be reconsidered later.

**CUS-F08 — Discussion Entry 031: Order Placement Date and Time**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:08:55 IST
- **Decision:** The Order Details screen must display the exact date and time when the order was placed.

**CUS-F08 — Discussion Entry 032: Contacting the Delivery Partner**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:09:53 IST
- **Decision:** Customers can contact the assigned delivery partner from the Order Tracking screen only. Do not add a separate contact-delivery-partner action to the Order Details screen for now.

**CUS-F08 — Discussion Entry 033: Customer Contact Details in Order Details**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:10:23 IST
- **Decision:** The Order Details screen must display the customer's name and phone number used for the order.

**CUS-F08 — Discussion Entry 034: Merchant and Outlet Details**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:11:32 IST
- **Decision:** The Order Details screen must display the merchant/store name and the outlet address from which the order was placed.

**CUS-F08 — Discussion Entry 035: Preserve the Order's Original Delivery Address**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:13:10 IST
- **Decision:** Order Details must display the delivery address captured when that order was placed. Later changes to the customer's saved address must not alter the delivery address shown for an existing order.

**CUS-F08 — Discussion Entry 036: Contacting the Merchant from Order Details**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:13:47 IST
- **Decision:** Customers must be able to contact the merchant/store directly from the Order Details screen.

**CUS-F08 — Discussion Entry 037: Cancelling an Order from Order Details**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:15:23 IST
- **Decision:** Do not provide an order-cancellation action on the Order Details screen. This decision is limited to the Order Details screen and does not establish whether cancellation is available elsewhere.

**CUS-F08 — Discussion Entry 038: Delivery Partner Name in Order Details**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:16:15 IST
- **Decision:** The Order Details screen must display the assigned delivery partner's name once a delivery partner has been assigned.

**CUS-F08 — Discussion Entry 039: Delivery Partner Phone Number in Order Details**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:19:03 IST
- **Decision:** The Order Details screen must display the assigned delivery partner's phone number once a delivery partner has been assigned.

**CUS-F08 — Discussion Entry 040: Delivery Partner Details After Reassignment**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:19:48 IST
- **Decision:** If the delivery partner is changed or reassigned, Order Details must no longer display the previous delivery partner's name and phone number. It must display the currently assigned delivery partner's details once the new assignment is made.

**CUS-F08 — Discussion Entry 041: Delivery OTP in Order Details**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:20:35 IST
- **Decision:** The Order Details screen must display the delivery OTP that the customer shares with the delivery partner to confirm delivery.

**CUS-F08 — Discussion Entry 042: When the Delivery OTP Becomes Visible**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:21:57 IST
- **Decision:** Generate the delivery OTP when the order is placed, but keep it hidden from the customer until the assigned delivery partner picks up the order. Once pickup is recorded, make the OTP visible in Order Details so the customer can share it with the delivery partner at delivery. The delivery partner must successfully verify the OTP before the order is marked as delivered.

**CUS-F08 — Discussion Entry 043: No Copy OTP Action**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:23:16 IST
- **Decision:** Do not provide a Copy OTP button. The customer can read the OTP displayed in Order Details and tell it directly to the delivery partner.

**CUS-F08 — Discussion Entry 044: Hide Delivery OTP After Successful Delivery**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:23:52 IST
- **Decision:** Automatically hide the delivery OTP from Order Details once the order has been successfully marked as delivered.

**CUS-F08 — Discussion Entry 045: Actual Delivery Date and Time**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:24:28 IST
- **Decision:** The Order Details screen must display the exact date and time when the order was successfully marked as delivered.

**CUS-F08 — Discussion Entry 046: Reporting a Problem with a Delivered Order**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:25:23 IST
- **Decision:** Customers must have an option to report a problem with a delivered order directly from the Order Details screen. The specific issue categories and reporting workflow remain to be defined.

**CUS-F08 — Discussion Entry 047: Photo Attachments for Order Problem Reports**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:26:06 IST
- **Decision:** Customers must be able to attach photos when reporting a problem with an order. The number and file-size limits, supported image formats, and whether other attachment types are allowed remain to be defined.

**CUS-F08 — Discussion Entry 048: Text Description for Order Problem Reports**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:26:56 IST
- **Decision:** Customers must be able to describe the problem in their own words using a text field when reporting an order problem.

**CUS-F08 — Discussion Entry 049: Problem Category Selection**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:27:29 IST
- **Decision:** Customers must select a problem category when submitting an order problem report. The final category list is not yet confirmed; examples discussed include damaged item, incorrect item, missing item, poor quality, and delivery issue.

**CUS-F08 — Discussion Entry 050: Order-Level Problem Reports**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:28:24 IST
- **Decision:** Customers can submit a problem report for the entire order only. They cannot create separate problem reports against individual order items.

**CUS-F08 — Discussion Entry 051: Multiple Problem Reports for One Order**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:29:26 IST
- **Decision:** Customers may submit more than one problem report for the same order.

**CUS-F08 — Discussion Entry 052: View Problem Report Status**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:30:09 IST
- **Decision:** Customers must be able to view the status of each problem report they have submitted. Example statuses discussed are Submitted, Under Review, and Resolved; the final status workflow remains to be defined.

**CUS-F08 — Discussion Entry 053: Notifications for Problem Report Status Changes**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:30:46 IST
- **Decision:** Do not send in-app notifications when a problem report's status changes. Customers can check the status by viewing their submitted problem reports.

**CUS-F08 — Discussion Entry 054: Problem reports as the current support method**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:33:13 IST
- **Decision:** For the current release, use the existing order-level problem report system as the customer support method. Do not introduce live support chat in this release. Live support chat is deferred for possible consideration later, when Lahm has the support-team capacity and operational readiness to handle real-time conversations.
- **Clarification:** This confirms the current release scope; it does not permanently reject live support chat.

**CUS-F08 — Discussion Entry 055: Submitted problem reports are read-only for customers**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:34:29 IST
- **Decision:** After submitting a problem report, customers can view its status but cannot edit or delete the submitted report.
- **Scope note:** This decision concerns customer-side actions after submission. It does not define internal support/admin handling of reports.

**CUS-F08 — Discussion Entry 056: Contacting support about a submitted report**

- **Status:** Confirmed (contact option); channel unresolved
- **Timestamp:** 2026-11-27, 11:35:09 IST
- **Decision:** Customers may contact Lahm support if they need further clarification about a submitted problem report.
- **Open question:** The contact method/channel (for example, phone or email) has not yet been decided. This does not reinstate live support chat, which remains deferred for the current release.

**CUS-F08 — Discussion Entry 057: Support contact methods**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:35:42 IST
- **Decision:** Customers may contact Lahm support by phone call or email for clarification about a submitted problem report.
- **Scope note:** Live support chat remains deferred for the current release.

**CUS-F08 — Discussion Entry 058: Display support contact details on report details**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:36:23 IST
- **Decision:** Display Lahm support's phone number and email address directly on the Problem Report Details screen so customers can contact support about their submitted report.
- **Open implementation detail:** The actual support phone number and email address must be configured/provided; no contact details have been specified yet.

**CUS-F08 — Discussion Entry 059: Email confirmation for problem reports**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:37:01 IST
- **Decision:** Do not send an email confirmation when a customer successfully submits a problem report. Customers can check the submitted report and its status in the app.

**CUS-F08 — Discussion Entry 059: Email confirmation for problem report submission**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 11:37:14 IST
- **Decision:** Send the customer an email confirmation after a problem report is successfully submitted.
- **Open details:** The email's exact content and whether it includes the report reference/ID remain to be specified.

# Phase 1 revised execution approach and Customer App gap review

**Review date:** 2026-11-27, 11:46:13 IST
**Status:** Working approach agreed; gap review in progress
**Target:** Complete Phase 1 for the whole Lahm platform within 10 working days, subject to resolving critical requirements and validating completeness. Quality takes priority over the target if material gaps remain.

## Agreed Phase 1 execution approach

1. Preserve all previously confirmed requirements and decisions.
2. Conduct a structured gap review of the Customer App; do not restart its requirements gathering.
3. Resolve critical business rules, architectural decisions, and cross-application dependencies.
4. Record non-critical unresolved details in the Open Questions Register without blocking progress.
5. Move to Merchant App, Delivery App, and Admin Web once each application has sufficient requirements.
6. Review end-to-end workflows across all four applications.
7. Gather cross-platform and non-functional requirements.
8. Conduct comprehensive gap analysis and requirements validation.
9. Prepare the Project Charter, Feasibility Report, Scope Document, and final SRS.

**Working method:** Ask focused questions about material business behaviour, data ownership, permissions, calculations, state transitions, failure handling, and inter-app handoffs. Do not block progress on minor UI wording or presentation choices. Mark an application ready to move on when its core workflows and critical dependencies are sufficiently understood; carry remaining details as tracked open questions.

## Status vocabulary clarification

Use these statuses consistently for requirements, decisions, and questions: **Confirmed, Proposed, Unresolved, Rejected, Superseded, Deferred**. This extends the earlier status list by explicitly including **Deferred**. Deferred means intentionally not required in the current release or phase; it is not the same as Rejected.

## Customer App structured gap review

### Sufficiently covered or substantially established

- **Guest access and authentication:** guest browsing/cart, checkout-triggered phone OTP registration, unified login/registration, account identity by verified mobile number, SMS OTP expiry/resend/attempt limits, backend enforcement across devices, full-name validation/editing, logout to guest mode.
- **Guest/account cart continuity:** preserve guest cart after registration; when guest and account carts both exist, ask which to keep, do not merge automatically, warn before clearing the unselected cart, and preserve both if the choice is interrupted.
- **Cart fundamentals:** device-persistent guest cart, one outlet per cart, add/remove/quantity/clear controls, inventory and price revalidation, handling stock reductions and price changes, network-dependent mutations, safe retry/concurrency behaviour, cross-device synchronization, and user feedback.
- **Checkout and order placement:** combined Cart and Checkout screen, address serviceability and fee rechecks, handling unavailable items while retaining cart visibility, recalculating payable amounts, duplicate-submission protection, preserving cart on failure, clearing only after successful placement, and order confirmation with COD, address, order ID and estimated delivery information.
- **Order Details:** access from confirmation and order history; itemised amounts, taxes, delivery charge, total, placement/delivery timestamps, customer and merchant/outlet details, original delivery address, current delivery partner details, delivery OTP visibility rules, and merchant contact.
- **Order problem reporting (partially covered):** order-level reports, category selection, free-text description, photo attachments, multiple reports per order, read-only customer view after submission, manual status checking, phone/email support contact, and live chat deferred.

### Critical gaps to resolve before Customer App requirements can be considered ready

1. **Customer order cancellation policy and lifecycle:** whether/when a customer can request cancellation, who can approve or trigger it, state-dependent restrictions, and customer-facing outcomes. This has direct Merchant, Delivery and Admin dependencies.
2. **COD payment experience and ownership:** who collects cash, when payment is recorded, which actor confirms collection, how failed/short/excess collection is handled, and what the customer sees. The platform decision that COD is the only first-launch payment method is confirmed, but the operating workflow is not.
3. **Order tracking and delivery experience:** customer-visible statuses, when tracking begins, delivery-partner assignment/reassignment, live location expectations, ETA updates, contact actions, and handling delays or failed delivery. Delivery OTP policy is partly established, but the end-to-end workflow needs validation.
4. **Discovery, storefront and product purchase journey:** search/browse/category navigation, merchant/outlet selection, product detail, variants/customisations, product availability and merchant operating states need a structured completeness check.
5. **Delivery address capture and serviceability:** required address data, map pin/location handling, validation, default/edit/delete rules, service-zone decision source, and behaviour when location or serviceability cannot be determined.
6. **Order history and account access:** list contents, status filters, pagination/retention expectations, and access to past order details need a completeness check.
7. **Problem-report operational outcome:** report eligibility/time window, final categories and status lifecycle, who reviews/resolves reports, whether resolution can include refund/replacement/other remedy, and how these outcomes are communicated. The customer-side intake is partly covered; Admin handling is not yet defined.

### Details that can remain open without blocking the app-by-app review

- Exact UI wording, labels, visual placement, and confirmation-dialog copy.
- Exact content/layout of the problem-report confirmation email (the requirement to send it is confirmed in the latest discussion; see reconciliation note below).
- Final support phone number and email address, to be configured before release.
- Fine-grained problem-report category labels and attachment limits/formats, provided they are resolved before implementation/release of that feature.
- Non-critical profile presentation and minor convenience behaviour.
- OTP/SMS provider selection and operational configuration, to be resolved during feasibility/technical planning; OTP security limits and backend enforcement are already confirmed.

## Reconciliation notes — preserve history

- **CUS-F07 unavailable-item rule:** an earlier rule says an unavailable cart item blocks checkout until removed or restocked. The later, more specific CUS-F08 decision allows unavailable items to remain visible but be excluded from the order and payable total, with the customer able to place the order using the remaining available items. Treat the earlier blocking rule as **Superseded** by the later confirmed checkout behaviour; retain the historical record.
- **Problem-report email confirmation:** the existing document contains conflicting duplicate records numbered Discussion Entry 059 (one says no email; a later one says send email). The latest user-confirmed decision is to **send an email confirmation after successful problem-report submission**. Treat the earlier contradictory “do not send” record as superseded/incorrect history; do not erase it. Renumbering/cleanup should preserve traceability.
- **Problem-report entries currently captured under CUS-F08:** retain the discussion history, but map the problem-report capability to the agreed CUS-F12 — Customer complaints and support area when the functional requirements are consolidated. Do not lose any decisions during reclassification.

## First critical gap to resolve

Customer order cancellation policy and its handoffs to Merchant, Delivery and Admin. Detailed tracking, COD and other gaps remain in the review queue.

**Customer App Gap Review — Order cancellation policy**

- **Status:** Confirmed for current release; cancellation workflow outside customer self-service remains unresolved
- **Timestamp:** 2026-11-27, 11:48:46 IST
- **Decision:** Customers will not have a self-service option to cancel an order through the Customer App in the current release.
- **Important scope boundary:** This decision does not establish whether Lahm Admin/support or another operational role may cancel an order, nor does it define cancellation due to merchant rejection, delivery failure, payment/cash issues, or other operational exceptions. Those rules must be defined in the cross-app order lifecycle review.
- **Future consideration:** Customer-initiated cancellation may be reconsidered in a later release; it is not permanently rejected.

**Phase 1 schedule tracking — agreed**

- **Status:** Confirmed working rule
- **Timestamp:** 2026-11-27, 11:48:46 IST
- **Decision:** Track progress against the 10-working-day Phase 1 target and explicitly notify the user when each day's planned objectives are complete.
- **Quality safeguard:** Do not rush, skip validation, or mark a day's objectives complete merely to meet the calendar target. If work remains, report the incomplete items and carry them forward transparently. The 10-day target is a planning target, not a reason to compromise completeness or quality.

**Phase 1 Schedule — Revised Target**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 12:03:53 IST
- **Decision:** Replace the previous 10-working-day planning target with a target of 5 focused working days for Lahm platform Phase 1 requirements and SRS preparation.
- **Rationale:** AI can accelerate requirements organisation, documentation, gap identification and consistency reviews. The existing Customer App work is already substantial, so restarting or allowing unnecessary time would be inefficient.
- **Working plan:**
    1. Finish Customer App gaps and validate its workflows.
    2. Gather Merchant App requirements.
    3. Gather Delivery App requirements.
    4. Gather Admin Web requirements and validate cross-app workflows.
    5. Complete non-functional requirements, feasibility, scope, gap analysis and SRS preparation.
- **Quality constraint:** Five days is a target, not a reason to skip material requirements or business decisions. Extend the schedule if critical gaps genuinely require more discussion. Continue from the existing work; do not restart requirements gathering.
- **Daily completion rule:** Mark each day's target complete only when its objectives are actually complete. Carry unfinished work forward and clearly report the remaining work.

**Customer Orders & Support — Discussion Entry: Support Contact and Cancellation Requests**

- **Status:** Confirmed, with operational policy unresolved
- **Timestamp:** 2026-11-27, 21:38:29 IST
- **Decision:** Customers may contact Lahm's support team about an order, including to raise a cancellation request. The app must communicate that a support team is available and provide the approved support contact method/details where relevant.
- **Customer-facing communication constraint:** Do not explicitly advertise or imply that contacting support will allow the customer to cancel an order. Do not promise that a cancellation request will be accepted or fulfilled.
- **Unresolved:** Whether support/Admin has authority to cancel an order, the conditions under which a request may be approved, and the operational handling of such requests. These must be decided separately; do not assume cancellation is guaranteed.
- **Relationship to existing decision:** Customer self-service order cancellation remains unavailable in the current release.

**Customer Orders & Notifications — Merchant Rejection**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 21:44:58 IST
- **Requirement:** If a merchant rejects an order after the customer places it, the customer must receive an in-app notification explaining that the order was rejected.
- **Scope note:** The wording/content details and any additional notification channels are not decided here.

**Customer Orders & Order History — Rejected Order Visibility**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 21:45:36 IST
- **Requirement:** When a merchant rejects an order, the order must remain visible in the customer's Order History and Order Details with the status **Rejected**.
- **Related requirement:** The customer also receives an in-app notification explaining the rejection.

**Customer Orders — Merchant Rejection Reason**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 21:46:18 IST
- **Requirement:** If the merchant provides a reason when rejecting an order, show that reason to the customer.
- **Condition:** Showing a reason is conditional on the merchant having supplied one; do not invent or substitute a reason when none is provided.

**Customer Orders & Notifications — Merchant Cancels After Accepting**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 21:49:03 IST
- **Requirement:** If a merchant accepts an order and later cancels it because it cannot be fulfilled, the in-app notification should simply communicate that the merchant cancelled the order. Do not include the cancellation reason in the notification.
- **In-app order information:** The merchant-provided reason may be displayed within the app (for example, in the order details), rather than in the notification. If no reason is supplied, do not invent one.
- **Distinction:** This is a merchant cancellation after acceptance, distinct from a merchant rejecting an order before acceptance. Preserve the previously confirmed rejection behaviour separately.

**Customer Orders & Order History — Merchant Cancellation After Acceptance**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 21:49:47 IST
- **Requirement:** If a merchant cancels an order after accepting it, the order must remain visible in the customer's Order History and Order Details with the status **Cancelled by Merchant**.
- **Related requirements:** The customer receives an in-app notification stating only that the merchant cancelled the order; any merchant-provided cancellation reason may be shown in the app/order details, not in the notification.

**Customer Ordering — Reorder After Merchant Cancellation**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 21:50:34 IST
- **Requirement:** After a merchant cancels an accepted order, the customer may place a new order from the same merchant using the normal ordering process.
- **Scope clarification:** This does not mean the cancelled order itself can be reactivated or resubmitted. The customer starts a new order, subject to the merchant's current availability, product availability, serviceability and standard checkout validations.

**Customer Support & Problem Reports — Eligibility**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 21:51:52 IST
- **Requirement:** The Problem Report feature is limited to delivered orders. Customers cannot submit a Problem Report for an order that was cancelled by the merchant.
- **Related scope:** The existing ability to report a problem with a delivered order remains unchanged.

**COD Payment Handling — Cash Collection**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 21:53:25 IST
- **Requirement:** For Cash on Delivery orders, the delivery partner collects the payable order amount directly from the customer at delivery.
- **Open details:** Cash collection confirmation, short/excess cash handling, failed collection, cash custody and settlement/reconciliation procedures remain to be defined in the cross-app COD workflow.

**COD Payment Handling — Delivery Partner Collection Confirmation**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 21:54:00 IST
- **Requirement:** After collecting the COD amount from the customer, the delivery partner must record/confirm the cash collection in the Delivery App.
- **Open details:** The confirmation mechanism, whether the partner records the exact amount collected, discrepancy handling, and settlement/reconciliation procedures remain unresolved.

**COD Payment Handling — Actual Amount Collected**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 21:55:07 IST
- **Requirement:** When recording COD collection in the Delivery App, the delivery partner must enter the actual amount collected from the customer, rather than only tapping a generic collection-confirmation button.
- **Purpose:** This allows Lahm to identify differences between the payable amount and the amount actually collected.
- **Open details:** Rules for short payment, excess payment, inability to collect, proof/evidence and settlement/reconciliation remain unresolved.

**COD Payment Handling — Short Collection Control**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 21:56:07 IST
- **Requirement:** If the delivery partner records an amount collected that is lower than the COD payable amount, the Delivery App must prevent the delivery from being marked completed until the discrepancy is resolved or an authorised person approves an exception.
- **Open details:** Who may authorise an exception, what resolution options are permitted, and how the reason/evidence and approval are recorded remain unresolved.

**COD Payment Handling — No Short-Collection Exception**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 21:56:39 IST
- **Decision:** No exception or override is permitted when the delivery partner has collected less than the COD payable amount.
- **Requirement:** The delivery must not be marked completed unless the full payable amount has been collected. An authorised person cannot approve completion with a short collection.
- **Operational implication:** The process for resolving a short collection must ensure the outstanding amount is collected before completion. The detailed recovery/escalation procedure remains to be defined.

**COD Payment Handling — Excess Collection Control**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 21:57:35 IST
- **Requirement:** If the delivery partner records cash collected that exceeds the COD payable amount, the Delivery App must prevent delivery completion until the excess amount is returned to the customer.
- **Completion condition:** The actual amount ultimately retained as payment must equal the payable amount. Short collection and excess collection both block completion until corrected; no exception/override has been approved for short collection.

**COD Payment Handling — Excess Cash and Voluntary Tip**

- **Status:** Confirmed for now; subject to review
- **Timestamp:** 2026-11-27, 22:00:21 IST
- **Decision:** Do not add a separate tip-entry field to the Delivery App.
- **Requirement:** The delivery partner records the cash received. If the amount exceeds the COD payable amount, the app asks the partner to confirm whether the customer voluntarily allowed the excess to be kept as a tip or whether the excess was returned to the customer as change.
- **Control:** Do not automatically classify excess cash as a tip. Only treat it as a tip when the partner confirms that the customer voluntarily allowed the partner to keep it.
- **Existing short-collection rule:** If the amount retained for the order is below the payable amount, delivery completion remains blocked; no exception or override is permitted.
- **Review note:** This is the agreed approach for now and may be revisited after the COD workflow is reviewed end to end.

**Customer Orders & Notifications — Delivery Completion**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 22:01:12 IST
- **Decision:** Do not send a separate in-app notification to the customer solely to confirm successful delivery.
- **Scope note:** This does not remove the delivered status from the order's tracking/details views or change the existing delivery OTP verification and completion workflow.

**Customer Order Details — COD Amount Display**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 22:01:55 IST
- **Requirement:** Order Details should display the order amount payable. Do not display the actual cash amount collected by the delivery partner to the customer.
- **Scope:** Internal COD collection records and any tip/change reconciliation are separate from the customer-facing order amount display.

**Admin COD Monitoring & Reconciliation**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 22:02:38 IST
- **Requirement:** Admin must be able to view delivery partners' COD collection details in the Admin Web for monitoring and reconciliation.
- **Related data:** The COD workflow already requires the delivery partner to record the actual cash received, with excess cash distinguished as voluntary tip versus change returned, and short collection blocked from completion.
- **Open details:** Exact Admin roles/permissions, report fields, filters, reconciliation workflow, settlement process and audit history remain to be defined.

**Admin COD Monitoring — Outstanding Discrepancies**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 22:03:17 IST
- **Requirement:** Admin must be able to identify orders with outstanding COD collection discrepancies in the Admin Web, so the team can follow up with the responsible delivery partner.
- **Related rule:** Short collection blocks delivery completion and has no exception/override. The operational process for resolving and recording discrepancies remains to be defined.

**Admin COD Monitoring — Delivery Partner Collection History**

- **Status:** Confirmed
- **Timestamp:** 2026-11-27, 22:03:43 IST
- **Requirement:** Admin must be able to view each delivery partner's complete COD collection history, including previous collections and recorded discrepancies.
- **Related requirements:** Admin can monitor COD collection details and identify outstanding discrepancies for follow-up.
- **Open details:** Exact history fields, filters, retention period, access permissions and audit requirements remain to be defined.

**Admin COD Monitoring — Outstanding Cash per Delivery Partner**

- **Status:** Confirmed
- **Timestamp:** 2026-11-28, 22:17:56 IST
- **Requirement:** Admin must be able to view the total COD cash currently outstanding with each delivery partner, representing cash the partner still needs to hand over to Lahm.
- **Open details:** Cash handover recording, reconciliation, adjustment rules, and how outstanding balances are calculated remain to be defined.

**Admin COD Settlement — Recording Cash Handovers**

- **Status:** Confirmed
- **Timestamp:** 2026-11-28, 22:19:20 IST
- **Requirement:** Admin must be able to record each cash handover received from a delivery partner, including the amount received and the date/time of receipt.
- **Open details:** Whether handovers require reference/receipt numbers, notes, proof or confirmation by the delivery partner remains to be defined.

**Admin COD Settlement — Automatic Balance Update After Handover**

- **Status:** Confirmed
- **Timestamp:** 2026-11-28, 22:20:07 IST
- **Requirement:** When Admin records a cash handover from a delivery partner, the partner's outstanding COD balance must automatically decrease by the amount received.
- **Open details:** Handling overpayments, corrections/reversals and audit history for handover records remains to be defined.

**Admin COD Settlement — Handover Amount Validation**

- **Status:** Confirmed
- **Timestamp:** 2026-11-28, 22:20:44 IST
- **Requirement:** The system must prevent Admin from recording a cash handover amount greater than the delivery partner's current outstanding COD balance.
- **Open details:** Handling exceptional corrections, mistaken entries and any legitimate excess cash handover remains to be defined.

**Admin COD Settlement — Correcting Cash Handover Records**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 13:48:47 IST
- **Requirement:** Admin must be able to correct a mistaken cash handover entry. The system must retain the original entry and record the correction so the change history remains traceable; the original entry must not be silently overwritten or erased.
- **Open details:** Which Admin roles can make corrections, whether a reason is mandatory, and how the balance is recalculated and audited remain to be defined.

**Admin COD Settlement — Mandatory Reason for Corrections**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 13:49:25 IST
- **Requirement:** Admin must provide a reason whenever correcting a cash handover entry. The reason must be retained with the correction history alongside the original and corrected amounts.

**Admin COD Settlement — Correction Audit Details**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 13:49:54 IST
- **Requirement:** For every cash handover correction, the system must record the Admin user who made the correction and the exact date and time of the correction, alongside the original entry, corrected amount and mandatory reason.

**Admin COD Settlement — Complete Audit History**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 13:51:16 IST
- **Requirement:** Admin must be able to view a complete audit history of all COD cash handovers and their corrections. The history must identify who recorded each handover and when, and preserve correction details including original and corrected amounts, reason, correcting Admin user, and correction date/time.

**Admin COD Settlement — History Filters**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 13:51:46 IST
- **Requirement:** Admin must be able to filter COD cash handover and correction history by delivery partner and date range.

**Admin COD Settlement — Exporting Handover History**

- **Status:** Deferred
- **Timestamp:** 2026-11-29, 13:52:27 IST
- **Decision:** Exporting COD handover and correction history as an Excel file is not required for the current release. This is deferred for now, not permanently rejected.

**Admin COD Settlement — Cash Handover Verification**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 13:53:08 IST
- **Requirement:** Admin must be able to mark a delivery partner's COD cash handover as pending verification until the physical cash amount has been counted and confirmed.
- **Open details:** Whether the outstanding balance is reduced at initial receipt or only after verification, and how a mismatch between the declared and counted amount is handled, remain to be defined.

**Admin COD Settlement — Order-Level Settlement Confirmation**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 13:58:56 IST
- **Requirement:** Admin must confirm in the Admin Web application that the delivery partner has completed the COD settlement for each relevant order. The settlement must not be treated as completed merely because the partner has handed over or declared the cash; Admin confirmation is required.
- **Platform clarification:** The Admin application is a web application, not a mobile application.
- **Related workflow:** Cash handover may remain pending verification until Admin counts and confirms the physical cash. Exact relationship between order-level settlement confirmation and cash handover/balance calculations should be validated in the end-to-end settlement workflow.

**Admin COD Settlement — Individual Order Confirmation**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 13:59:55 IST
- **Requirement:** Admin Web must list COD orders separately for settlement review. Admin must be able to confirm settlement for each order individually; a combined total must not replace order-level confirmation.
- **Example:** If a delivery partner completes five COD orders, Admin can review and confirm the settlement status of each of the five orders separately.

**Admin COD Settlement — Order-Level Details**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 14:01:00 IST
- **Requirement:** For each COD order, Admin Web must display the Order ID, customer name, payable order amount, actual amount collected by the delivery partner, delivery partner name, delivery partner user ID, delivery date/time, and settlement status (Pending / Settled).
- **Related requirement:** Admin confirms settlement separately for each order.

**Admin COD Settlement — Block Settlement Until Full Amount Is Accounted For**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 14:02:06 IST
- **Requirement:** Admin Web must prevent Admin from confirming an order's COD settlement until the full payable order amount has been accounted for. If the amount collected is short, settlement confirmation remains blocked until the discrepancy is resolved and the full amount is accounted for.

**COD Bulk Settlement — Automatic Allocation to Oldest Outstanding Orders**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 14:05:50 IST
- **Requirement:** When a delivery partner makes a bulk COD settlement, the system must allocate the received amount automatically to that partner's oldest outstanding COD orders first, proceeding in chronological order until the amount is fully allocated or exhausted.
- **Workflow clarification:** COD collections remain tracked per order, while cash handovers or bank deposits can settle multiple orders in one bulk transaction. Admin records/reviews the bulk settlement; the system reconciles it against order-level outstanding amounts.
- **Supersedes:** The earlier proposed workflow requiring Admin to confirm each order's settlement individually. Individual order records and balances remain visible, but settlement allocation is performed automatically in oldest-first order.
- **Open details:** Handling partial allocation of an order, short-collected orders, excess deposits, payment references, and reconciliation corrections remains to be defined.

**COD Settlement — Running Outstanding Balance per Delivery Partner**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 14:07:48 IST
- **Decision:** Use a simple running COD balance for each delivery partner rather than requiring Admin to settle or allocate cash against individual orders.
- **Balance increase:** When a COD order is successfully delivered after the required full collection, add that order's payable COD amount to the delivery partner's outstanding COD balance.
- **Balance decrease:** When the delivery partner hands over cash or makes a bank deposit, Admin records and verifies the amount in Admin Web. Reduce the partner's outstanding balance by the amount actually received and confirmed by Admin.
- **Monitoring:** Admin Web shows each delivery partner's current outstanding COD balance and retains the individual order records and bulk handover/deposit history for review and audit.
- **Supersedes:** The proposed requirement to allocate each bulk settlement automatically to the oldest outstanding orders is no longer needed for balance calculation. The running balance is updated directly.
- **Important existing rule:** A COD delivery cannot be completed if the delivery partner collected less than the full payable amount; no override is allowed.
- **Open details:** Bank deposit verification evidence/reference, mismatches between declared and received amounts, correction handling and audit details remain to be defined.

**COD Settlement — Optional Bank Transaction Reference**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 14:09:18 IST
- **Requirement:** When Admin records a bank deposit in Admin Web, the bank transaction/reference number is optional. Admin may record and verify the deposit even when a reference number is unavailable, using other available evidence. Cash handovers do not require a bank reference.

**COD Settlement — Deposit Proof Attachments**

- **Status:** Deferred
- **Timestamp:** 2026-11-29, 14:10:06 IST
- **Requirement:** Uploading or attaching bank deposit proof (such as a screenshot or receipt) is not required for the current release. This may be reconsidered later.

**COD Settlement — Settlement Amount Mismatch**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 14:11:34 IST
- **Requirement:** If a delivery partner declares a cash handover/deposit amount that differs from the amount Admin actually verifies as received, Admin records only the verified amount as received. The outstanding COD balance is reduced only by that verified amount; the difference remains outstanding. Preserve the partner-declared amount and the verified amount in the settlement record for audit.

**COD Settlement — Reason for Amount Mismatch**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 14:12:28 IST
- **Requirement:** Admin is not required to enter a reason when the verified settlement amount differs from the delivery partner's declared amount. Retain both declared and verified amounts in the settlement record.

**COD Settlement — Multiple Partial Settlements**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 14:13:18 IST
- **Requirement:** Admin can record multiple partial cash handovers or bank deposits for the same delivery partner over different dates. Each verified receipt reduces the partner's running outstanding COD balance by the verified amount. The partner may continue making partial settlements until the outstanding balance reaches zero. Retain each settlement as a separate history record.

**COD Settlement — Per-Partner Balance and History**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 14:14:48 IST
- **Requirement:** Admin Web must allow Admin to view each delivery partner's current outstanding COD balance and that partner's complete COD settlement history separately. The history includes each recorded cash handover or bank deposit and its declared and verified amounts where they differ.

**COD Settlement — Filter History by Date Range**

- **Status:** Confirmed
- **Timestamp:** 2026-11-29, 14:16:04 IST
- **Requirement:** In Admin Web, Admin can filter an individual delivery partner's COD settlement history by a selected date range.

## Merchant App — Initial Capability Inventory

**Status:** Confirmed at high level; detailed permissions and workflows remain to be validated
**Timestamp:** 2026-11-29, 14:54:14 IST

### Merchant account and outlet management

- Merchant Admin can manage outlets and outlet Incharges.
- Merchant account setup must support both single-outlet and multi-outlet account types.
- An Incharge-level view/account is required, with access to the relevant operational capabilities described below.
- Exact Incharge permissions, outlet assignment rules and whether an Incharge can access one or multiple outlets remain to be clarified.

### Order management

- View current and active orders.
- Accept orders.
- Change order statuses.
- Cancel orders, subject to the platform's applicable cancellation rules and workflow.

### Product management

- Add new products.
- Edit existing products.
- Delete existing products.

## Delivery App — Initial Capability Inventory

**Status:** Confirmed at high level; detailed workflows and payment implications remain to be validated
**Timestamp:** 2026-11-29, 14:54:14 IST

- View current deliveries and past deliveries.
- View earned amounts.
- Accept or reject delivery offers.
- Complete delivery by entering the delivery OTP.
- View live map navigation for both merchant pickup and customer delivery.
- Display a Lahm-provided QR code for the delivery partner to show the customer for payment collection.
- View merchant and customer contact details.

**Important unresolved point:** The QR payment collection flow needs clarification because the current first-launch payment method is recorded as COD. It is not yet confirmed whether the QR is intended for UPI/digital payment or another collection flow.

## Admin Web — Initial Capability Inventory

**Status:** Confirmed at high level; module boundaries and detailed capabilities remain to be validated
**Timestamp:** 2026-11-29, 14:54:14 IST

Admin must be able to manage:

- Orders
- Delivery partners
- Merchants
- Customers
- Settlements

The exact administration functions, approval workflows, permissions, reporting and other operational responsibilities remain to be elaborated.

## Delivery App — QR-Based UPI Collection

**Status:** Confirmed at high level; payment verification and reconciliation details remain unresolved
**Timestamp:** 2026-11-29, 14:56:13 IST

- Delivery partner displays a Lahm-provided QR code to the customer.
- Customer scans the QR code using their UPI app and makes the payment.
- This establishes QR-based UPI collection as a required delivery payment capability.
- **Scope clarification required:** The existing first-launch payment-method decision records COD only. The relationship between COD and QR-based UPI payment must be reconciled before the payment scope is finalised (for example, whether UPI is an additional payment option or is used only as an alternative way to pay the delivery partner at handover).

## Merchant App — Merchant Admin and Outlet Incharge Access

**Status:** Confirmed at high level; detailed permission matrix remains to be defined
**Timestamp:** 2026-11-29, 14:56:13 IST

- Merchant Admin can manage multiple outlets and their Incharges where the merchant account is configured for multiple outlets.
- An Outlet Incharge has access only to the outlet assigned to them for the relevant operational functions.
- Merchant Admin has access across the merchant's outlets.
- Single-outlet and multi-outlet account types are supported.

## Delivery App — Delivery Offer Rejection and Reassignment

**Status:** Confirmed at high level; selection and retry rules remain to be defined
**Timestamp:** 2026-11-29, 14:56:13 IST

- A delivery partner can accept or reject a delivery offer.
- When a delivery partner rejects an offer, the system automatically offers the delivery to another eligible delivery partner.
- Eligibility, offer timeout, retry limits and fallback when no eligible partner accepts remain unresolved.

## First-Launch Customer Payment Methods — COD and UPI QR

**Status:** Confirmed
**Timestamp:** 2026-11-29, 14:56:59 IST

- Lahm supports both cash and UPI QR payment at launch.
- **Cash:** Customer pays cash to the delivery partner at handover.
- **UPI QR:** Delivery partner displays a Lahm-provided QR code; customer scans it using their UPI app and makes payment.
- The earlier COD-only decision is superseded by this confirmed two-method decision.
- Payment verification, transaction confirmation, failed/pending payment handling, duplicate payment prevention, refunds and reconciliation workflows still require detailed specification.

## Admin Web — Merchant and Order Management

**Status:** Confirmed
**Timestamp:** 2026-11-29, 15:01:50 IST

### Merchant management

- Admin can review and approve merchant registrations.
- Admin can reject merchant registrations.
- Admin can suspend merchant accounts that are already live.

### Order management

- Admin can handle order-related issues reported by customers.
- Admin can provide refunds when appropriate.

### Scope note

- The user expects the essential/core Admin Web functions to be available in the initial launch.
- The complete initial Admin function list, detailed permissions, issue-handling workflow, refund rules, and suspension/rejection reasons and procedures remain to be identified.
- Do not treat additional examples or inferred capabilities as confirmed until the user validates them.

## Admin Web — Manual Delivery Partner Assignment

**Status:** Confirmed
**Timestamp:** 2026-11-29, 15:06:09 IST

- Admin can manually assign a delivery partner to an order when automatic delivery assignment fails.
- Admin can manually reassign a delivery partner when necessary in that failure/intervention scenario.
- Detailed eligibility checks, reassignment restrictions, notification behaviour, and audit requirements remain to be specified during detailed workflow design.

## Delivery Partner Availability Control

**Status:** Confirmed
**Timestamp:** 2026-11-29, 15:06:55 IST

- Admin will not manually control a delivery partner's online/offline availability status.
- Availability status is controlled by the delivery partner.
- This does not remove Admin's separate ability to approve, reject, suspend or reactivate delivery partner accounts, or to manually assign/reassign delivery partners to orders when automatic assignment fails.

## Admin Web — Customer Management

**Status:** Confirmed
**Timestamp:** 2026-11-29, 15:07:59 IST

- Admin can view customer profiles.
- Admin can view customer order history.
- Admin can suspend customer accounts when necessary.
- Admin can handle customer complaints and reported issues.
- Customer-detail editing is limited to essential corrections; the exact editable fields and controls remain to be specified.

## Admin Web — Merchant Settlements

**Status:** Confirmed
**Timestamp:** 2026-11-29, 15:08:49 IST

- Admin can view the amount payable to each merchant.
- Admin can record payments made to merchants.
- Admin can view merchant payment history.
- Admin can deduct applicable cancellations, refunds or other charges from merchant settlements.
- Detailed settlement calculations, payout schedule, payment methods, adjustment rules and audit requirements remain to be specified.

## Admin Web — Initial Platform Settings and Business Controls

**Status:** Confirmed at capability level
**Timestamp:** 2026-11-29, 15:09:27 IST
Admin can manage the following platform-level settings:

- Serviceable delivery areas and delivery radius.
- Platform commission rates.
- Delivery charges and other customer fees.
- Order cancellation rules.
- Product/business categories, initially including Food, Meat and Clothing.

**Detailed requirements still open:** Who can change each setting, whether changes apply immediately or prospectively, validation limits, effective dates, audit history, and how existing orders/merchants are affected by changes. Do not assume grocery is included in the initial launch; it remains excluded from the current launch scope unless explicitly changed.

## Admin Web — Notification and Alert Centre

**Status:** Confirmed
**Timestamp:** 2026-11-29, 15:10:07 IST

- Admin Web will include a basic notification/alert centre for important operational events.
- Initial event examples include new merchant registrations, new delivery partner registrations, failed delivery assignments, customer complaints and payment problems.
- The examples identify the intended alert scope; exact event triggers, recipients/roles, priority levels, read/unread behaviour, retention and delivery channels remain to be specified.

## Cross-Application Order Workflow — Placement and Merchant Acceptance

**Status:** Confirmed at rule level
**Timestamp:** 2026-11-29, 15:14:04 IST

### Merchant response timeout

- If a merchant does not accept or reject an incoming order within the configured response period, the system automatically cancels the order.
- The exact response timeout duration remains unresolved and must be configurable/defined during detailed requirements.

### Merchant rejection

- When a merchant rejects an order, the customer receives an immediate cancellation notification.
- The customer is shown the merchant's rejection reason.

### Customer cancellation before merchant acceptance

- Customers can cancel an order themselves before the merchant accepts it.
- Cancellation permissions and financial effects after merchant acceptance are not covered by this confirmed rule and require separate specification.

## Cross-Application Order Workflow — Merchant Preparation and Post-Acceptance Cancellation

**Status:** Confirmed at rule level
**Timestamp:** 2026-11-29, 15:17:18 IST

### Merchant order statuses

After accepting an order, the merchant updates it through these statuses:

1. Accepted
2. Preparing
3. Ready for Pickup

The delivery assignment process begins when the order reaches Ready for Pickup, consistent with the previously captured delivery assignment trigger.

### Merchant cancellation after acceptance

- Merchant is allowed to cancel an order after accepting it if it later discovers an item is unavailable or cannot fulfil the order.
- Exact cancellation reasons, customer notification, refund/financial effects, delivery partner implications, and whether Admin intervention is required depend on the order's current stage and remain for detailed workflow specification.

## Cross-Application Delivery Workflow — Assigned Partner Details for Merchant

**Status:** Confirmed at capability level
**Timestamp:** 2026-11-29, 15:20:06 IST

- Once a delivery partner accepts an order, the merchant can see the assigned delivery partner's details: name, phone number and arrival status.
- Exact meaning and update rules for arrival status, contact visibility timing, and privacy/permission constraints remain to be specified during detailed requirements.

## Cross-Application Delivery Workflow — Delivery Partner Statuses

**Status:** Confirmed at workflow level
**Timestamp:** 2026-11-29, 15:20:59 IST
The delivery partner workflow will expose these progress statuses:

1. Accepted delivery
2. On the way to merchant
3. Arrived at merchant
4. Order picked up
5. On the way to customer
6. Delivered
- Delivery completion continues to require the previously confirmed delivery OTP.
- Exact transition permissions, whether each status is manually updated or system-derived, timestamp/location capture, and exception handling remain to be specified during detailed requirements.

## Cross-Application Delivery Workflow — Customer Live Tracking

**Status:** Confirmed at capability level
**Timestamp:** 2026-11-29, 15:21:30 IST

- After the delivery partner picks up the order, the customer can track the delivery partner on a live map.
- The customer can see the delivery partner's current location and estimated arrival time.
- ETA is an estimate and is not a guaranteed delivery time, consistent with the existing business rule.
- Location update frequency, tracking stop conditions, location permissions, stale-location handling and ETA calculation rules remain to be specified.

## Cross-Application Delivery Workflow — Delivery Completion Preconditions

**Status:** Confirmed at rule level
**Timestamp:** 2026-11-29, 15:22:17 IST

- Delivery must not be marked completed until the delivery OTP has been successfully verified and the required customer payment has been collected and verified.
- Supported launch collection methods are cash paid to the delivery partner and UPI paid by scanning the Lahm-provided QR code.
- The exact ordering between OTP verification and payment collection is not yet explicitly established; both are required before completion.
- UPI payment verification method, handling of pending/failed payment, cash collection confirmation, underpayment/overpayment handling and exception procedures remain to be specified.

## Cross-Application Delivery Workflow — Customer Unavailable at Delivery

**Status:** Confirmed
**Timestamp:** 2026-11-29, 15:23:12 IST
When the delivery partner reaches the customer but the customer is unavailable/unresponsive:

1. Delivery partner waits for 5 minutes.
2. Admin is contacted for manual intervention.
3. If the customer remains unavailable, the order is cancelled.
4. Delivery partner returns the order to the merchant.
5. Delivery partner receives compensation for the delivery and return distance, according to the applicable fare rules.

The exact Admin contact mechanism, whether the 5-minute wait can be extended, cancellation/refund accounting, return handover confirmation and compensation calculation remain to be detailed.

## Cross-Application Delivery Workflow — Partner Unable to Complete an Accepted Delivery

**Status:** Confirmed at capability level
**Timestamp:** 2026-11-29, 15:23:49 IST

- A delivery partner who has accepted an order can report that they are unable to complete the delivery.
- The partner must provide a reason.
- Admin is notified so that the situation can be reviewed and another delivery partner can be arranged where appropriate.
- The exact handling by delivery stage, reassignment rules, whether the original partner must return the order, compensation/penalty treatment and customer/merchant notifications remain to be specified.

## Cross-Application Delivery Workflow — Reassignment After Partner Cannot Complete

**Status:** Confirmed
**Timestamp:** 2026-11-29, 15:24:36 IST

- When an assigned delivery partner reports that they cannot complete an accepted delivery and provides a reason, the system first attempts to find and assign another eligible delivery partner automatically.
- If automatic reassignment fails, Admin is notified and can manually assign another delivery partner.
- Exact stage-specific eligibility, custody/return handling, compensation or penalty rules, and customer/merchant notifications remain to be specified.

### Delivery partner compensation when unable to complete an assigned delivery

- **Timestamp:** 2026-11-30, 10:35 IST
- **User confirmation:** Yes. If the delivery partner is unable to complete the delivery and it is not the partner's fault, the partner will be compensated for the distance already travelled.
- **Confirmed principle:** Lahm must compensate the delivery partner for distance already travelled when the inability to complete the assigned delivery is due to circumstances not attributable to the partner.
- **Open details:** How responsibility is determined, how travelled distance is measured, the applicable fare/rate and any limits or approval process remain unresolved. Cases where the partner is at fault must be defined separately.

### System Rules and Admin Control for Delivery-Partner Fault and Compensation

- **Timestamp:** 2026-11-30, 10:40 IST
- **User confirmation:** The system should apply predefined rules, along with manual Admin control.
- **Confirmed requirement:** Lahm will use predefined system rules to assess responsibility and determine whether a delivery partner is eligible for compensation when an assigned delivery cannot be completed. Admin must also have manual review/control capability for these cases.
- **Unresolved details:** The specific fault/eligibility rules, evidence and inputs, which cases require Admin review, Admin override permissions, reason capture, audit history and compensation calculation remain to be specified.

### Delivery-Partner Complaint and Admin Review of an Incorrect Fault Decision

- **Timestamp:** 2026-11-30, 10:45 IST
- **User clarification:** If the system wrongly determines that the delivery partner is at fault, the partner can complain; Admin manually reviews the case and compensates the partner when appropriate.
- **Confirmed requirement:** A delivery partner must have a way to challenge an automated fault determination. Admin manually reviews the complaint. If the review establishes that the partner was not at fault, Admin approves the applicable distance compensation.
- **Open details:** Complaint submission channel, review evidence, response time, review outcome states, appeal limits and compensation calculation remain unresolved.

### Delivery-Partner Complaint Submission in the Delivery App

- **Timestamp:** 2026-11-30, 10:50 IST
- **Confirmed requirement:** A delivery partner can submit a complaint directly through the Delivery App when they dispute a system fault determination. The complaint form must allow the partner to provide a reason and supporting evidence.
- **Related workflow:** Admin manually reviews the complaint. If the partner is found not at fault, Admin approves the applicable distance compensation.
- **Open details:** Accepted evidence types, complaint submission deadline, review timeline, decision statuses and partner notifications remain unresolved.

### Notify Delivery Partner of Complaint Review Outcome

- **Timestamp:** 2026-11-30, 10:55 IST
- **Confirmed requirement:** After Admin reviews a delivery partner's complaint about an automated fault determination, the partner receives an in-app notification with the review decision and the reason for that decision.
- **Open details:** Notification timing, decision statuses, whether the full review details are visible, and whether a further appeal is allowed remain unresolved.

### Support and Complaints Access Across User Roles

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Customers, merchants and delivery partners can contact Lahm Support or submit a complaint at any time.
- This is a general support/complaint capability available to all three user groups, in addition to the specific delivery-partner complaint workflow for disputing automated fault decisions.
- **Open details:** Supported channels, complaint categories, required information/evidence, Admin/support ownership, response-time expectations, escalation, status tracking and whether support is staffed 24/7 remain unresolved.
- **Clarification:** “At any time” confirms users can access the support/complaint function whenever needed; it does not yet establish a 24/7 human response commitment.

### Central Admin Support Management

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Support requests and complaints from customers, merchants and delivery partners are managed through one central Support section in the Admin Web application.
- Admin can view, assign, respond to and track support requests and complaints.
- **Open details:** Assignment rules, support-team roles and permissions, statuses, response-time targets, internal notes, attachments, escalation, notifications and reporting remain unresolved.

### User-Facing Support Request and Complaint Tracking

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Customers, merchants and delivery partners can view the status of their submitted support requests and complaints in their respective apps.
- **Open details:** Status lifecycle, status descriptions, response visibility, conversation/reply history, closure and reopening rules, and notification triggers remain unresolved.

### Support Conversation Within a Request

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Users (customers, merchants and delivery partners) and Admin can exchange messages within an individual support request or complaint.
- This allows users to provide additional information and Admin to ask follow-up questions within the same request.
- **Open details:** Text/attachment support, message editing/deletion, read indicators, message notifications, conversation retention and permissions remain unresolved.

### Initial Requirements Phase — Design-Ready Output Requirement

- **Date:** 2026-11-30
- **Status:** Confirmed project-process requirement.
- The output of the current initial requirements phase must be sufficiently clear and structured to directly inform the subsequent software design phase.
- It must provide a reliable basis for designing:
    - System architecture and application/module boundaries.
    - Database entities, relationships, key fields, constraints and data ownership.
    - API endpoints, operations, request/response expectations, permissions and validation rules.
    - UI/UX screens, navigation, states, user actions and role-specific visibility.
    - Cross-application workflows, integrations, notifications and background/system processes.
    - Security, auditability, reliability and other relevant non-functional requirements.
- Requirements must expose business rules, actors/permissions, triggers, preconditions, main and alternate flows, exceptions, data needs, dependencies and acceptance criteria where relevant.
- Unresolved decisions, assumptions, risks and dependencies must be explicitly identified rather than silently guessed.
- **Process boundary:** This phase defines and validates what the system must do and the constraints it must satisfy. The actual technical architecture, final database schema, API contracts and UI designs are produced and validated in the subsequent design phase. The requirements must be detailed enough to guide those design decisions without prematurely treating design choices as confirmed requirements.

### Support Request Categories

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Support requests and complaints can be classified into categories to help Admin organise and manage them.
- Confirmed initial categories:
    - Order Issue
    - Payment Issue
    - Delivery Issue
    - Account Issue
    - Other
- **Open details:** Whether users select the category when submitting or Admin classifies it, whether subcategories are needed, and who can add or modify categories remain unresolved.

### Support Category Selection by Submitter

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Customers, merchants and delivery partners select the relevant support category themselves when submitting a support request or complaint.
- Admin can use the selected category to organise and manage incoming requests.
- **Open details:** Whether Admin can change a category after submission and whether subcategories are needed remain unresolved.

### Attachments in Support Requests and Conversations

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Customers, merchants and delivery partners can attach files (such as screenshots and photos) when submitting a support request or complaint.
- They can also attach files in later messages exchanged with Admin within the same request.
- **Open details:** Allowed file types, maximum file size/count, storage/retention, upload failure handling, malware/security checks and access permissions remain unresolved.

### Support Category Changes After Submission

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Admin cannot change the support category selected by the submitter after a request or complaint has been submitted.
- **Open detail:** Whether the submitter can edit the category after submission has not been decided.

### Support Request Status Lifecycle

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Support requests use the following statuses:
    1. **Open** — Newly submitted.
    2. **In Progress** — Admin is handling the request.
    3. **Waiting for User** — Admin needs more information from the submitter.
    4. **Resolved** — A solution has been provided.
    5. **Closed** — The request is finished and no further action is expected.
- **Open details:** Which roles can change statuses, whether users can reopen resolved/closed requests, and whether status transitions are restricted remain unresolved.

### Reopen Resolved Support Requests

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Users can reopen a support request marked **Resolved** if the issue has not actually been fixed.
- **Open details:** Whether reopening is allowed indefinitely or within a time limit, whether a reason is required, and how reopened requests are assigned/statused remain unresolved.

### Status When a Resolved Request Is Reopened

- **Date:** 2026-11-30
- **Status:** Confirmed.
- When a user reopens a support request marked **Resolved**, the request automatically returns to **Open** status and becomes available for Admin to handle again.
- **Open details:** Reassignment rules and whether the user must provide a reason when reopening remain unresolved.

### Reason Required When Reopening a Resolved Support Request

- **Date:** 2026-11-30
- **Status:** Confirmed.
- When a user reopens a support request marked **Resolved**, they must provide a reason explaining why the issue is still unresolved.
- The reason is retained as part of the support request's conversation/history for Admin review.

### Restriction on Closing Support Requests

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Admin can move a support request to **Closed** only after it has been marked **Resolved**.
- Admin cannot close a request directly from **Open**, **In Progress** or **Waiting for User**.
- **Open details:** Whether closure is automatic or an explicit Admin action, and whether a Closed request can ever be reopened, remain unresolved.

### Finalised Support Resolution and Closure Rules — Supersedes Earlier Closure Rule

- **Date:** 2026-11-30
- **Status:** Confirmed; supersedes the earlier rule that Admin could close a request after marking it Resolved.
- Admin may mark a request **Resolved** after providing a solution, but this does not close the request.
- The request remains in **Resolved** status until the submitting user confirms that the issue has been resolved.
- Only the submitting user can confirm resolution and move the request to **Closed**. Admin cannot directly close a request.
- A **Closed** request is permanently closed and cannot be reopened.
- If the same issue occurs again after closure, the user submits a new support request. The previous request remains available as historical reference.
- If the user says the issue is not resolved, they can reopen the Resolved request. It returns to **Open**, and the user must provide a reason.
- No automatic closure based on elapsed time is allowed under this decision.
- **Open details:** Reminder frequency for requests awaiting user confirmation, if any, remains to be specified. Reminders do not change the request status or close it.

### Notify User When Admin Replies to Support Request

- **Date:** 2026-11-30
- **Status:** Confirmed.
- The system sends an in-app notification to the user whenever Admin replies within their support request or complaint.
- **Open details:** Notification content, delivery timing, read/unread behaviour and any additional notification channels remain unresolved.

### Notify Users When Support Request Status Changes

- **Date:** 2026-11-30
- **Status:** Confirmed.
- The system sends the submitting user an in-app notification whenever the status of their support request or complaint changes.
- This is in addition to the confirmed in-app notification sent whenever Admin replies.
- **Open details:** Notification content, read/unread behaviour, delivery timing and whether every status transition should notify remain to be specified during detailed requirements review.

### High-Priority Delivery Requirement for the Initial Requirements Phase

- **Date:** 2026-11-30
- **Status:** Confirmed project-process priority.
- The current phase must be completed as quickly and efficiently as possible so the Lahm project can move into the software design phase.
- Speed must not result in an incomplete, partial, superficial or unvalidated requirements baseline. The phase must be completed properly before it is declared complete.
- The most important success criterion is that the final output is sufficiently complete, clear, structured and validated to serve as the primary input to the design phase.
- It must enable the design work for system architecture, application/module boundaries, database schema and relationships, API endpoints/contracts, UI/UX screens and flows, integrations, permissions/security, background processes and relevant non-functional requirements.
- **Working approach:** Avoid lengthy low-value questioning and repeated discovery. Reuse confirmed information, batch related gap checks where efficient, focus questions on decisions that materially affect requirements or design, and distinguish confirmed requirements from assumptions and unresolved items.
- Perform a systematic cross-application gap, contradiction, dependency and completeness review before sign-off. Do not defer a design-critical unanswered requirement merely to finish faster; either resolve it or explicitly document its impact and a controlled design-phase decision.
- Do not claim the phase is complete until the completeness review, stakeholder validation and design-readiness check have been completed.

### Centralised Notification System Across All Four Applications

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Lahm will have one shared, centralised notification capability serving Customer, Merchant, Delivery and Admin applications.
- The shared capability will provide common notification handling while applying role- and event-specific rules so each user receives only relevant notifications.
- Initial requirements include:
    - In-app notifications and a notification centre with unread count, read/unread state and notification history.
    - Timely/real-time delivery of important notifications without requiring users to refresh the app.
    - Role-specific recipient and visibility rules.
    - Actionable notifications that can navigate to the related order, delivery, support request or Admin record where applicable.
    - Reliable delivery behaviour, including handling connection failures, retries and duplicate prevention.
    - Mobile push notifications for important events when the mobile app is in the background.
    - Appropriate Admin controls for authorised users to manage relevant notification rules.
- **Design guidance, not a confirmed implementation decision:** Treat business-event generation, recipient/rule evaluation, channel delivery and notification history as distinct responsibilities within the shared notification capability. The actual architecture and technologies are for the design phase.
- **Open details:** Event catalogue and priorities, push-provider/platform requirements, notification preferences, retention, retry policy, delivery/read semantics, Admin permissions and whether any email/SMS channels are needed remain to be specified.

### Central Audit Log Across All Four Applications

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Lahm must maintain a central audit capability covering important activities across Customer, Merchant, Delivery and Admin applications.
- Audit records should capture, as applicable:
    - Who performed the action (user/actor identity and role).
    - What action was performed and which relevant record was affected.
    - What changed, including before-and-after values where applicable.
    - When the action occurred (timestamp).
- Examples include Admin approving or suspending a merchant, a merchant changing product price or availability, a delivery partner changing availability, Admin adjusting a settlement, and an authorised user changing an order status.
- Audit records must support investigation and accountability. Access to audit information should be restricted to authorised roles.
- **Open details:** Exact auditable event catalogue, retention period, search/filter/export needs, actor attribution for automated/system actions, sensitive-data handling, and who can view audit records remain to be specified.
- **Design boundary:** The audit data model, event capture mechanism, storage and API/UI design are for the software design phase.

### Multiple Admin Roles and Granular Permissions — Deferred

- **Date:** 2026-11-30
- **Status:** Deferred for the initial release; not required now.
- Multiple Admin users with separate role-based permissions (for example, order management, merchant management, delivery management, support, finance and platform settings) will not be included in the current scope.
- This is a deferral, not a rejection of the capability for all future releases.
- **Open detail:** The exact initial Admin account arrangement and whether a single unrestricted Admin account is sufficient must be confirmed during the remaining requirements review.

### Initial Admin Account Access

- **Date:** 2026-11-30
- **Status:** Confirmed.
- For the initial release, the Admin account has unrestricted access to all Admin Web modules and operations.
- Multiple Admin users with separate granular permissions remain deferred.
- This confirms the initial access model; it does not remove the need to protect Admin authentication and record important Admin actions in the central audit log.

### Language Support

- **Date:** 2026-11-30
- **Status:** Confirmed.
- All four Lahm applications (Customer, Merchant, Delivery and Admin Web) will use English only for the initial release.
- Additional languages are outside the initial release scope. Future multilingual support may be considered later.

### Theme Support

- **Date:** 2026-11-30
- **Status:** Confirmed.
- All four applications (Customer, Merchant, Delivery and Admin Web) will support both light and dark themes in the initial release.
- Implementation should use shared design tokens/theme variables and ensure that colours, text, surfaces, borders, icons, forms, maps and other relevant UI states remain readable in both themes.
- Supporting both themes is manageable when accounted for in the design system from the beginning; adding it after screens are built can require more rework.
- **Open detail:** How the initial theme is selected (system preference, user choice, or both) remains to be confirmed.

### Theme Selection Behaviour

- **Date:** 2026-11-30
- **Status:** Confirmed.
- All four applications support Light and Dark themes.
- By default, each application follows the device/system theme.
- Users can manually override the system preference and select Light or Dark.
- The selected manual preference should persist across app restarts. If the user returns to System/Automatic mode, the application follows the current device preference.
- **Design note:** Keep theme behaviour consistent across applications where practical; exact persistence and account/device sync behaviour can be specified in design.

### Accessibility Requirements

- **Date:** 2026-11-30
- **Status:** Confirmed at baseline level for the initial release.
- All four applications (Customer, Merchant, Delivery and Admin Web) must include basic accessibility considerations:
    - Readable text with appropriate sizing and hierarchy.
    - Sufficient colour contrast in both Light and Dark themes.
    - Clear labels and understandable instructions for form fields and controls.
    - Screen-reader support and meaningful accessible names for important controls and interactive elements.
    - Clear visual feedback for focus, selection, errors and other important states.
- Accessibility should be considered during design and implementation rather than added as a retrofit.
- **Open detail for design:** Define the applicable accessibility standard and measurable conformance target, then validate key user flows against it.

### Responsive Layout and Device Support

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Customer, Merchant and Delivery applications must support different mobile phone screen sizes.
- Admin Web must support desktop, laptop and tablet screen sizes.
- Layouts and interactive controls must adapt to supported screen dimensions without clipping or making essential actions inaccessible.
- Exact minimum/maximum supported screen sizes, browser support and orientation behaviour remain for design and technical planning.

### Connectivity and Offline Behaviour

- **Date:** 2026-11-30
- **Status:** Confirmed at baseline level for the initial release.
- All mobile applications (Customer, Merchant and Delivery) must handle loss and restoration of internet connectivity clearly.
- When connectivity is unavailable, the app must clearly communicate the offline/connection-lost state.
- The app must not show a failed or unconfirmed operation as successful.
- When connectivity returns, the app should refresh relevant server data and retry eligible operations where safe.
- Critical operations that change business state must require an active connection and server confirmation. Examples include placing an order, accepting/rejecting an order, changing order or delivery status, and completing a delivery.
- Offline completion or queuing of critical operations is not included in the confirmed baseline.
- **Open details for design:** Which non-critical information may be cached/read offline; retry eligibility and limits; how uncertain outcomes are reconciled; and how duplicate submissions are prevented.

### Data Backup and Recovery

- **Date:** 2026-11-30
- **Status:** Confirmed for the initial release.
- Lahm must have automated database backups to protect business data against database failure, accidental data loss and operational incidents.
- A recovery process must exist to restore data from backups when required.
- Backup and recovery must be considered for production operations, not treated as an optional future enhancement.
- **Open details for technical design/operations:** backup frequency, retention period, backup encryption and access controls, backup storage location, geographic separation, recovery point objective (RPO), recovery time objective (RTO), restore testing frequency and responsibility for monitoring backup failures.

### Security Requirements

- **Date:** 2026-11-30
- **Status:** Confirmed baseline for the initial release across Customer, Merchant, Delivery and Admin Web.
- Require secure authentication and session management.
- Enforce server-side authorisation so each user can access only the data and operations permitted for their account and role. The initial Admin account has unrestricted Admin Web access; granular permissions for multiple Admin users are deferred.
- Protect customer, merchant, delivery partner and business data against unauthorised access or disclosure.
- Apply rate limiting and abuse protection to OTP requests and other sensitive endpoints.
- Validate and safely handle user input; protect APIs and web interfaces against common security attacks.
- Handle payment-related information securely and avoid exposing sensitive payment credentials or data unnecessarily.
- **Open details for security/design validation:** authentication and session policies, OTP limits and lockout rules, encryption requirements, secret/key management, data retention/deletion, security logging and monitoring, vulnerability testing, incident response, and applicable legal/regulatory requirements.

### Performance Requirements

- **Date:** 2026-11-30
- **Status:** Confirmed baseline for the initial release across all four applications.
- Applications should load screens and pages promptly and remain responsive during normal use.
- API operations should complete within acceptable response times.
- Core journeys such as product browsing, search, cart operations, order placement, order management and delivery updates should remain responsive.
- The platform must support concurrent customers, merchants, delivery partners and Admin activity without instability or unacceptable degradation.
- **Open details for technical design and validation:** measurable response-time targets, expected concurrent users and transaction volumes, peak-load assumptions, supported network conditions, performance test scenarios and capacity/scaling thresholds.

### Mobile Platform Compatibility

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Customer, Merchant and Delivery mobile applications must support both Android and iOS from the initial release.
- Platform-specific behaviour, permissions and device capabilities must be handled appropriately on both operating systems.
- Admin Web remains a browser-based application with responsive support for desktop, laptop and tablet as previously confirmed.
- **Open details for design/technical planning:** minimum supported Android and iOS versions, device requirements, browser compatibility for Admin Web, and app distribution/release requirements.

### Mobile Application Update Management

- **Date:** 2026-11-30
- **Status:** Confirmed for the initial release.
- Customer, Merchant and Delivery applications must detect when a newer app version is available and inform users.
- Non-critical updates should be optional; users may continue using the current compatible version.
- Mandatory updates may be enforced for critical security fixes or when the installed version is no longer compatible with the platform.
- The update experience should direct users to the appropriate official app distribution channel.
- **Open details for technical planning:** minimum supported app versions, how update availability is checked, mandatory-update enforcement, rollout strategy and handling users who cannot update immediately.

### Centralised Monitoring and Error Tracking

- **Date:** 2026-11-30
- **Status:** Confirmed for the initial release across all four applications and backend services.
- Lahm must have centralised monitoring and error tracking to identify and investigate:
    - Mobile application crashes and web application errors.
    - API failures and unexpected server errors.
    - Failed or delayed background jobs.
    - Payment-related failures and inconsistencies.
    - Delivery assignment and reassignment failures.
    - Other important operational failures that can affect users or business operations.
- Monitoring should help the team detect significant issues and investigate their causes.
- **Open details for technical design/operations:** monitoring metrics and alert thresholds, alert recipients/channels, log retention, severity levels, dashboards, uptime monitoring, privacy-safe logging, and incident response ownership.

### Planned Maintenance Mode

- **Date:** 2026-11-30
- **Status:** Confirmed for the initial release.
- Lahm must support a planned maintenance mode that allows an authorised Admin to temporarily restrict customer ordering while maintenance is performed.
- Customers should be shown a clear maintenance message while ordering is unavailable.
- Maintenance mode is intended to prevent new orders during the maintenance window; it does not by itself define how existing orders, active deliveries or other application functions are handled.
- **Open details for design/operations:** whether maintenance mode can be scheduled, message configuration, which user journeys and applications are restricted, treatment of existing carts/orders and active deliveries, and how the platform is returned to normal operation.

### Legal and Regulatory Compliance

- **Date:** 2026-11-30
- **Status:** Confirmed as an initial-release requirement.
- Lahm must identify and address Indian laws and regulatory requirements applicable to its marketplace and operations before launch, including:
    - Digital personal data protection and privacy obligations.
    - Consumer protection and e-commerce obligations.
    - Applicable FSSAI requirements for food-related merchants and operations.
    - Applicable tax, invoicing and business-record requirements.
- The specific obligations, responsible parties, required disclosures/consents, records and operational procedures must be validated against Lahm's actual business model and current law before launch.
- **Important boundary:** This requirement does not itself establish that Lahm is compliant or determine which registrations/licences apply. Legal and regulatory applicability must be verified with qualified professionals and relevant authorities.

### Privacy Policy, Terms and User Consent

- **Date:** 2026-11-30
- **Status:** Confirmed as an initial-release requirement.
- Lahm must provide a Privacy Policy and Terms & Conditions to users through the relevant applications.
- Lahm must obtain appropriate consent before collecting or processing personal information where consent is the applicable legal basis or is otherwise required.
- The information provided to users and the consent process must reflect Lahm's actual data practices and applicable legal requirements.
- **Open details for legal/design validation:** policy content and versioning, when and how policies are presented, consent records and withdrawal where applicable, handling of policy updates, and any separate notices or permissions required for specific data (such as location).

### Revenue Model — Initial Sources

- **Date:** 2026-11-30
- **Status:** Confirmed at revenue-source level.
- Lahm's initial revenue model includes:
    1. Commission charged to merchants on successful orders.
    2. Delivery charges collected from customers.
- No other revenue sources are confirmed for the initial release.
- **Open business rules:** commission rate or calculation method; delivery-charge calculation (including distance bands/minimums); whether delivery charges are fully retained by Lahm or shared; treatment of taxes, discounts, refunds, cancellations and failed deliveries; and when merchant commission is calculated/deducted.

### Merchant Commission Calculation

- **Date:** 2026-11-30
- **Status:** Provisional decision confirmed for now.
- Merchant commission is calculated as a percentage of the product subtotal.
- Customer delivery charges are excluded from the commission calculation.
- The actual commission percentage is not yet decided.
- **Open details:** treatment of product discounts, taxes, refunds, partial cancellations and order adjustments in the commission base; when commission is recognised/deducted and how it appears in merchant settlement records.

### Customer Delivery Charge Calculation

- **Date:** 2026-11-30
- **Status:** Distance-slab approach confirmed; dynamic adjustments not yet confirmed.
- Customer delivery charges will use predefined distance slabs configured by Admin.
- Exact slab boundaries and rates remain undecided.
- **Proposed for consideration, not yet approved:** dynamic adjustments based on traffic, weather, demand and delivery-partner availability.
- Before any dynamic pricing is adopted, define eligible factors, calculation rules, maximum adjustment/cap, customer-facing fee disclosure, quote validity and whether the fee is fixed once the customer confirms the order.

### Delivery Pricing — Initial Release Decision

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Initial release uses Admin-configurable distance-based delivery pricing slabs.
- Automated dynamic adjustments based on traffic, weather, demand or delivery-partner availability are deferred to a later release.
- Exact distance bands and rates remain undecided.
- Customer must see the delivery charge before confirming the order; the quoted charge should remain fixed after order confirmation.

### Delivery Distance Calculation

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Delivery distance is calculated using road-route distance from the selected merchant outlet to the customer's delivery address, rather than straight-line distance.
- This road-distance basis applies to delivery-charge calculation.
- **Open details for technical design:** route provider, route selection/avoidance rules, handling unavailable or inaccurate routes, distance rounding, and whether the same route-distance basis applies to partner compensation and return-distance calculations.

### Outlet-Specific Delivery Charge

- **Date:** 2026-11-30
- **Status:** Confirmed.
- The delivery charge is calculated using the road distance from the exact merchant outlet from which the customer places the order to the customer's delivery address.
- The charge must not be calculated from another nearby outlet belonging to the same merchant or from the merchant's general/business address.
- The delivery charge shown before order confirmation remains fixed after the customer confirms the order.

### Inventory Stock Reservation During Order Placement

- **Date:** 2026-11-30
- **Status:** Confirmed.
- When a customer places an order, the requested quantity must be reserved against the selected outlet's available stock so concurrent orders cannot reserve the same units.
- Release the reservation if the merchant rejects the order, the order times out, or the order is cancelled.
- The backend/database must be authoritative; client-displayed stock is informational only.
- **Design/technical requirement:** Implement concurrency-safe reservation using database transactions and an atomic conditional update or appropriate row-level locking. Order creation and stock reservation must be atomic. Prevent duplicate reservations on request retries through idempotency. Exact schema, locking strategy, reservation lifecycle/state model, expiry handling and transaction boundaries belong to the design phase.

### Stock Reservation Duration and Expiry

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Reserved stock remains unavailable to other customers while the order awaits the merchant's decision.
- The reservation must be released if the merchant rejects the order or the order is automatically cancelled because the merchant does not respond within the configured response time.
- The merchant response timeout is configurable; its exact duration remains unresolved.
- The reservation lifecycle and expiry mechanism must be designed so reservations cannot remain held indefinitely, including safe handling of concurrent order/status changes and delayed background processing.

### Partial Fulfilment When an Item Becomes Unavailable After Merchant Acceptance

- **Date:** 2026-11-30
- **Status:** Confirmed.
- If the merchant discovers after accepting an order that an item or part of its quantity cannot be fulfilled, Lahm should support partial fulfilment rather than requiring cancellation of the entire order.
- The merchant can identify the unavailable item/quantity; the customer must approve the proposed change before the order total is changed and the order proceeds on the revised basis.
- The detailed customer response options, response timeout, payment/refund adjustment, stock release, and delivery-fee/commission recalculation rules remain unresolved and must be defined before the requirements are finalised.

### Customer Response to Proposed Partial Fulfilment

- **Date:** 2026-11-30
- **Status:** Confirmed.
- If the customer rejects the merchant's proposed partial fulfilment, cancel the entire order.
- If the customer does not respond within the configured response timeout, automatically cancel the entire order.
- On cancellation, release all stock reserved for the order and process any applicable refund according to the payment method and payment/refund rules.
- The customer response timeout duration and detailed refund/payment handling remain unresolved.

### Manual Outlet Stock Adjustments and Inventory History

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Authorised merchant users must be able to manually update the stock quantity for products at their selected outlet, including when new stock is received or physical stock differs from the quantity recorded in Lahm.
- Every stock adjustment must be recorded in an inventory history with the quantity before the change, quantity after the change, reason, actor/user who made the change, and timestamp.
- Stock adjustments must be concurrency-safe and must not overwrite or invalidate active reservations. The system must preserve the distinction between physical/on-hand stock, reserved stock, and stock available for new orders; exact inventory calculations and adjustment rules belong to design.
- Exact merchant role permissions for stock adjustments remain to be defined in the permission matrix.

### Low-Stock Alerts

- **Date:** 2026-11-30
- **Status:** Deferred — Later Release.
- Automatic low-stock notifications based on configurable product/outlet thresholds are not required for the initial release.
- This deferral does not affect initial-release stock management, including manual stock adjustments, order stock reservations, stock release, and inventory adjustment history.

### Outlet-Level Product Availability Toggle

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Authorised merchant users can temporarily mark a product unavailable at a specific outlet without deleting the product or changing its stock quantity.
- The product remains in the outlet's catalogue and can be made available again later.
- Availability is outlet-specific; changing availability at one outlet must not automatically change it at the merchant's other outlets.
- An unavailable product must not be orderable by customers at that outlet. The exact customer-facing display behaviour and interaction with existing carts or checkout are to be defined in the customer experience and order-flow requirements.

### Clarification — Unavailable Products in Customer Catalogue and Cart

- **Date:** 2026-11-30
- **Status:** Confirmed; aligns with previously recorded cart handling.
- When a product is marked unavailable at an outlet, show it in the customer catalogue as currently unavailable and prevent customers from adding it to the cart.
- If it is already in a customer's cart, show an unavailable notice and prevent checkout with that item until it is removed or becomes available again.
- This clarifies the previously recorded requirement that unavailable items at checkout are excluded with an inline item note. Do not treat this as a new or conflicting rule: the catalogue/cart behaviour is now explicitly confirmed alongside the existing checkout handling.

### Discounts and Promotions

- **Date:** 2026-11-30
- **Status:** Deferred — Later Release.
- Discounts and promotional features are not required for the initial release. This includes merchant product discounts, platform coupon codes and first-order offers.
- The initial pricing model remains merchant commission on product subtotal (excluding delivery charge) plus customer delivery charges, without discounts/promotions.
- If introduced later, discount funding responsibility, effects on commission, tax calculations, refunds and settlement adjustments must be defined before implementation.

### Refund Processing for QR-Based UPI Payments

- **Date:** 2026-11-30
- **Status:** Confirmed for initial release.
- When a customer has paid by scanning the UPI QR code displayed by the delivery partner, refunds will be processed manually by Admin rather than automatically through Lahm.
- Admin sends the refund to the customer using an external UPI/payment app and records the refund in Lahm.
- Integration with a payment gateway for automated refunds is not required for the initial release.
- The refund record fields, evidence/reference requirements, permissions, reconciliation and customer notification workflow remain to be defined.

### Customer Refund Destination Details

- **Date:** 2026-11-30
- **Status:** Confirmed.
- When requesting a refund, the customer must provide either their bank account details or their UPI ID as the destination for the refund.
- These details are collected at refund-request time, not as a mandatory part of normal registration or checkout.
- Admin uses the provided details to process the refund manually and records the refund in Lahm.
- Exact bank fields, validation, secure access, masking, retention/deletion, and whether the customer can update details while a refund is pending must be defined in design and privacy/security review.

### Refund Request Review and Approval

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Every customer refund request must be reviewed and approved by Admin before the refund is processed.
- Admin reviews the refund reason and applicable refund amount, approves the request, then manually sends the refund using the customer's supplied bank details or UPI ID and records the outcome in Lahm.
- The refund request, approval and payment-processing stages must be distinguishable in the workflow. Exact statuses, rejection reasons, permissions, customer notifications and processing-time expectations remain to be defined.

### Full and Partial Refunds

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Admin must be able to approve either a full refund or a partial refund, depending on the eligible amount and circumstances.
- A partial refund may apply when only a specific item or part of an order is eligible (for example, an item worth ₹100 in a ₹500 order).
- The approved refund amount must be explicitly recorded and must not exceed the eligible refundable amount. The system must retain the original order/payment amount and a clear history of each refund to prevent duplicate or excess refunds.
- Rules for multiple refund requests against one order, item/quantity-level refund limits, and interactions with merchant commission and settlement remain to be defined.

### Customer Refund History and Status

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Customers must be able to view refund history in the Customer App.
- Each refund record should show the refund amount, reason, current status, refund date when processed, and transaction reference when available.
- The customer-facing status must accurately distinguish a requested/under-review refund from an approved refund that is still awaiting processing and a refund that has been processed. Exact status names and notification rules remain to be defined.

### Merchant Settlement Adjustments for Customer Refunds

- **Date:** 2026-11-30
- **Status:** Confirmed.
- When a customer refund relates to a merchant's product or fulfilment issue, the refund must be reflected in the merchant's payable settlement rather than automatically being treated as an unrelated platform expense.
- The settlement adjustment must account for the refunded product amount and the commission attributable to the refunded portion, so the merchant payable and Lahm commission are adjusted consistently.
- The exact calculation, including full/partial refunds, tax treatment, refund reasons attributable to the merchant versus Lahm, and adjustments after a merchant has already been paid, remains unresolved and must be specified before finalising financial requirements.

### Recovery of Merchant-Responsible Refunds After Settlement Payout

- **Date:** 2026-11-30
- **Status:** Confirmed.
- If Lahm approves a customer refund attributable to a merchant after that merchant's settlement has already been paid, Lahm must recover the merchant-responsible amount through a deduction from the merchant's future settlement.
- Apply the recovery against the next settlement payable. If the next settlement is insufficient, deduct what is available and carry the remaining amount forward to subsequent settlements until fully recovered.
- Example: If ₹100 is recoverable and the next settlement is ₹60, pay ₹0 and carry forward the remaining ₹40.
- The system must maintain a traceable outstanding recovery balance and record each deduction against the original refund and settlement.
- Exact rules for disputes, recovery adjustments, merchant suspension/closure, and any alternative recovery method remain to be defined.

### Refund Responsibility Attribution

- **Date:** 2026-11-30
- **Status:** Confirmed.
- During refund review/approval, Admin must identify the party responsible for the refund.
- Initial responsibility categories: Merchant, Delivery Partner, or Lahm.
- Responsibility attribution determines which party's financial records or settlement should be adjusted.
- Merchant-responsible refunds are recovered through deductions from future merchant settlements, carrying forward any unpaid balance.
- The exact financial recovery/adjustment rules for Delivery Partner-responsible refunds, Lahm-responsible refunds, shared responsibility, and disputed attribution remain unresolved.

### Shared Refund Responsibility

- **Date:** 2026-11-30
- **Status:** Confirmed.
- A refund may be attributed to more than one party when multiple parties contributed to the issue.
- Admin must be able to assign shared responsibility among Merchant, Delivery Partner, and Lahm, using a percentage allocation for each responsible party.
- The responsibility percentages for a refund must total 100%.
- The allocation determines how the refund cost is attributed across the responsible parties' financial records. The exact recovery/adjustment mechanisms for each party, including delivery-partner balances and Lahm's own share, remain to be defined.

### Recovery of Delivery-Partner-Responsible Refunds

- **Date:** 2026-11-30
- **Status:** Confirmed.
- If a refund is attributed wholly or partly to a Delivery Partner, Lahm must recover that partner's allocated share through deductions from the partner's future delivery earnings.
- Apply the recovery against the next available earnings. If insufficient, deduct what is available and carry the remaining balance forward until fully recovered.
- Example: If the partner owes ₹300 and the next available earnings are ₹200, deduct ₹200 and carry ₹100 forward.
- Maintain a traceable outstanding recovery balance and record each deduction against the original refund and the partner's earnings.
- The exact rules for disputed responsibility, partner appeals, hardship/exception handling, suspension or account closure, and legal limits on deductions remain to be defined and validated.

### Delivery Partner Disputes About Refund Responsibility or Deductions

- **Date:** 2026-11-30
- **Status:** Confirmed.
- A Delivery Partner must be able to dispute a refund-responsibility decision or related financial deduction, provide an explanation, and submit supporting evidence.
- Admin must be able to review the dispute and record a decision.
- While a deduction is disputed and under review, the disputed amount must be clearly identifiable as disputed in the partner's financial records; it must not be silently treated as an undisputed debt.
- The dispute outcome must be recorded and reflected in the partner's outstanding balance/earnings records.
- Exact dispute statuses, submission time limits, evidence types/limits, review deadlines, notifications, and whether recovery is paused during review remain to be defined.

### Outcome of Delivery Partner Refund-Deduction Disputes

- **Date:** 2026-11-30
- **Status:** Confirmed.
- If Admin accepts a Delivery Partner's dispute and determines that the partner is not responsible, remove the disputed deduction from the partner's outstanding balance.
- If Admin determines that the partner is only partially responsible, revise the partner's allocated responsibility and outstanding amount accordingly.
- If the original deduction has already been collected, the financial records must reflect the reversal and the amount due back to the partner; the process for returning that amount must be defined in the financial workflow.
- Record the Admin's decision and the resulting financial adjustment with an audit trail.

### Refunds Attributed to Lahm

- **Date:** 2026-11-30
- **Status:** Confirmed.
- When Admin attributes all or part of a customer refund to Lahm, Lahm absorbs its allocated share of the refund cost.
- Do not deduct Lahm's allocated share from the merchant or Delivery Partner.
- Record Lahm's share as a platform expense/financial responsibility and retain the responsibility allocation and refund audit trail.

### Merchant Disputes for Refund Responsibility and Settlement Deductions

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Merchants can dispute a refund-responsibility decision or a related settlement deduction.
- A merchant can submit an explanation and supporting evidence for Admin review.
- Admin reviews the dispute and records the decision.
- If the merchant is found not responsible, remove the disputed amount from the merchant's outstanding recovery balance.
- If the merchant is partially responsible, revise the allocated responsibility and outstanding amount accordingly.
- If the amount has already been deducted from a settlement, record the reversal and amount due back to the merchant; the repayment/credit workflow remains to be defined.
- Record the dispute, Admin decision, and resulting financial adjustment in the audit trail.
- Detailed statuses, evidence rules, submission/review time limits, notifications, and whether recovery pauses while a dispute is under review remain unresolved.

### Recovery During Refund-Deduction Disputes

- **Date:** 2026-11-30
- **Status:** Confirmed.
- While a merchant's or Delivery Partner's dispute about a refund-responsibility decision or related deduction is under Admin review, pause recovery of the disputed amount.
- Continue recovering any separate, undisputed outstanding amounts according to the normal settlement/earnings recovery process.
- After Admin decides the dispute, update the responsible party's outstanding balance and resume recovery only for the amount confirmed as their responsibility.
- The system must distinguish disputed, undisputed, and resolved amounts in financial records. Record the dispute decision and resulting balance changes in the audit trail.

### Notifications for Merchant and Delivery Partner Disputes

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Send the relevant merchant or Delivery Partner an in-app notification when:
    1. Their dispute is submitted successfully.
    2. Admin begins reviewing the dispute.
    3. Admin makes a decision, including the decision and its reason.
- Notifications should be linked to the relevant dispute so the user can open and view its details.

### Deadline for Refund-Related Deduction Disputes

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Merchants and Delivery Partners may dispute a refund-responsibility decision or related deduction at any time while the relevant deduction is still being recovered.
- There is no fixed number-of-days deadline for submitting the dispute.
- The right to dispute ends once the relevant deduction has been fully recovered/completed.
- If a dispute is submitted before recovery is complete, pause recovery of the disputed amount while Admin reviews it, as already confirmed.
- Clarify in detailed design how to handle a dispute submitted after partial recovery: preserve the amount already recovered in the records and, if Admin finds the party not responsible or only partially responsible, record the required reversal/credit and adjust the remaining balance.

### Financial Visibility: Basic Records vs Advanced Statements

- **Date:** 2026-11-30
- **Status:** Confirmed.
- **Required for initial release:**
    - Merchants can view settlement amount, deductions, amount paid, and outstanding recovery balance.
    - Delivery Partners can view delivery earnings, COD outstanding balance, deductions, and amounts recovered.
    - Both can see the reason for each deduction and its related order/refund where applicable.
- **Deferred:** Consolidated detailed financial statements, advanced filters, downloadable financial reports, and detailed financial analytics.
- The initial release must provide enough basic financial transparency for users to understand their earnings, settlements, deductions, and outstanding balances.

### Merchant Settlement Frequency

- **Date:** 2026-11-30
- **Status:** Confirmed for initial release; may be revised later.
- Lahm will settle merchant payable amounts weekly.
- Admin processes and records the actual settlement payment.
- The exact weekly settlement day, cut-off period, treatment of pending orders/refunds/disputes, and payment method remain unresolved and must be defined before implementation.

### Delivery Partner Earnings Payout Frequency

- **Date:** 2026-11-30
- **Status:** Confirmed for initial release; may be revised later.
- Delivery Partners will receive earnings payouts weekly.
- Admin processes and records the actual payout.
- The exact payout day, cut-off period, treatment of disputed deductions/COD balances, minimum payout (if any), and payment method remain unresolved and must be defined before implementation.

### Merchant and Delivery Partner Payout Methods

- **Date:** 2026-11-30
- **Status:** Confirmed at the method-category level.
- Merchant settlements and Delivery Partner earnings payouts will be made by bank transfer or UPI, using an appropriate supported method such as NEFT, IMPS, or UPI.
- Admin records each payout in Lahm, including the payment date and transaction reference.
- The exact supported methods, payout account verification, handling of failed/reversed transfers, and whether cash payouts are prohibited remain to be finalised before implementation.

### Failed Merchant and Delivery Partner Payouts

- **Date:** 2026-11-30
- **Status:** Confirmed.
- If a merchant settlement or Delivery Partner payout fails, keep the unpaid amount outstanding.
- Admin can retry the payout.
- Do not mark the amount as paid until the payment is confirmed successful.
- Retain the failed attempt and subsequent retry/payment history, including available transaction references and dates, for traceability.
- Exact failure statuses, retry limits, automated versus manual retry behaviour, and reconciliation of uncertain/pending bank or UPI outcomes remain to be defined in design.

### Admin Approval Workflow for Payouts

- **Date:** 2026-11-30
- **Status:** Confirmed for initial release.
- The single Admin account can directly prepare, process, and record merchant settlements and Delivery Partner payouts.
- A second Admin approval is not required in the initial release.
- A multi-person preparation/approval workflow is deferred until multiple Admin users and granular permissions are introduced.
- Payout records and changes must remain traceable in the audit history.

### Merchant Settlement Calculation

- **Date:** 2026-11-30
- **Status:** Confirmed provisionally for the initial release; subject to refinement.
- Calculate the merchant payable amount using:
    - Product sales attributable to the merchant.
    - Less Lahm commission.
    - Less merchant-responsible deductions.
    - Plus or minus other applicable adjustments.
- Customer delivery charges are excluded from merchant product sales and from the merchant commission calculation.
- Show the calculation components to Admin and provide the merchant with basic visibility into settlement amount and deductions.
- Exact treatment of discounts, taxes, partial/full refunds, cancelled items/orders, commission reversals, pending/disputed deductions, and settlement cut-off periods remains unresolved and must be specified before implementation.

### Delivery Partner Payout Calculation

- **Date:** 2026-11-30
- **Status:** Confirmed provisionally for the initial release; subject to refinement.
- Calculate Delivery Partner payable using:
    - Delivery earnings.
    - Less deductions attributed to the Delivery Partner.
    - Plus or minus other applicable adjustments.
- COD collections are tracked separately from delivery earnings and are not treated as partner income.
- Admin can see the payout calculation components. The Delivery Partner receives basic visibility into earnings, deductions, and payout amounts.
- Exact treatment of incentives/bonuses, cancelled or failed deliveries, compensation, tips, disputed deductions, COD shortages/excess collections, and payout cut-off periods remains unresolved and must be specified before implementation.

### Delivery Partner Earnings per Completed Delivery

- **Date:** 2026-11-30
- **Status:** Confirmed at the calculation-method level.
- Delivery Partner earnings for a completed delivery will be calculated using an Admin-configurable distance-based rate.
- The distance basis is the delivery route distance. Exact route endpoints, route provider, rate slabs, minimum/base fee, rounding, and treatment of special cases (such as merchant/customer unavailability, failed deliveries, return journeys, and reassignment) remain to be defined.
- Actual rate values and distance slabs will be configured later; do not hardcode them.

### Distance Basis for Delivery Partner Earnings

- **Date:** 2026-11-30
- **Status:** Confirmed for initial release.
- Use the same road-route distance between the ordering outlet and customer delivery address for both:
    - Calculating the customer's delivery charge.
    - Calculating the Delivery Partner's earnings for the delivery.
- Example: If the calculated outlet-to-customer road-route distance is 4 km, use 4 km as the distance basis for both calculations.
- Do not use the partner's actual GPS-tracked travel distance for the initial earnings calculation.
- Any future change to the distance basis can be considered later.

### Minimum Delivery Partner Earnings

- **Date:** 2026-11-30
- **Status:** Confirmed for initial release.
- Each eligible delivery will have a minimum base earning for the Delivery Partner, even when the route distance is short and the distance-based calculation would otherwise produce a very small amount.
- Additional earnings increase according to the Admin-configured distance-based rate/slabs.
- The minimum base amount and distance rates/slabs are not yet defined; they must be configurable by Admin and must not be hardcoded.
- Exact treatment of cancelled, failed, returned, or otherwise incomplete deliveries remains subject to the separate exception/compensation rules.

### Delivery Partner Incentives and Bonuses

- **Date:** 2026-11-30
- **Status:** Deferred.
- Incentive programmes such as bonuses for completing a target number of deliveries are excluded from the initial release.
- They may be considered for a later release. The initial release uses the agreed minimum base earning plus distance-based earnings, along with applicable adjustments and compensation rules.

### Delivery Partner Tips

- **Date:** 2026-11-30
- **Status:** Deferred for initial release.
- In-app tipping/payment of tips through Lahm is not included in the initial release.
- Customers may give delivery partners tips directly in cash if they wish.
- Cash tips are separate from Lahm-calculated delivery earnings, COD collections, and Lahm settlements.

### Merchant Cancellation After Ready for Pickup

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Merchants may cancel an order even after marking it Ready for Pickup.
- If a Delivery Partner has accepted the delivery and started travelling towards the merchant, the partner is eligible for compensation for the distance travelled.
- The compensation is deducted from the merchant's settlement and credited to the Delivery Partner's earnings.
- The compensation amount is based on the applicable Admin-configured rules; exact rate, distance measurement and calculation details remain to be defined.
- If the cancellation was caused by Lahm or another party rather than the merchant, Admin reviews and determines responsibility before assigning the compensation cost. Do not automatically charge the merchant in such cases.
- Record the compensation and related deduction/earning adjustment against the original order, and prevent duplicate compensation if cancellation or processing is retried.
- This rule supplements the existing merchant-cancellation rules: cancellation before delivery is initiated has no partner-travel compensation; after partner allocation and commencement of travel, compensation may apply according to the applicable responsibility rules.

### Customer Cancellation After Merchant Acceptance

- **Date:** 2026-11-30
- **Status:** Confirmed.
- Customers may cancel an order directly only before the merchant accepts it, subject to the existing order-cancellation flow.
- Once the merchant has accepted the order, the Customer App must not provide a direct customer-initiated cancellation action.
- If a customer wants to cancel after merchant acceptance, they must contact Lahm Support and request cancellation.
- Support/Admin reviews the request and determines whether the order can be cancelled. A customer cancellation request is not itself an automatic cancellation.
- The applicable refund, merchant compensation, and Delivery Partner compensation depend on the order's current stage and the reason for cancellation; detailed rules remain to be defined.

### Clarification — Customer Cancellation Policy (Supersedes the earlier post-acceptance support-request rule)

- **Date:** 2026-12-01
- **Status:** Confirmed; this clarification supersedes the earlier statement that customers could request cancellation through Support after merchant acceptance.
- Customers may cancel an order directly only before the merchant accepts it.
- Once the merchant accepts the order, customers cannot cancel it. Customer-initiated cancellation through Support is not included in the initial release.
- This does not prevent customers from contacting Support about an order issue; it means Support is not a route for requesting customer-initiated cancellation after merchant acceptance.
- Any cancellation initiated by the merchant, Admin, or another operational process remains governed by its own applicable rules.

### Merchant Cancellation After Order Acceptance

- **Date:** 2026-12-01
- **Status:** Confirmed.
- Merchants may initiate cancellation after accepting an order; cancellation is not blocked pending Admin approval.
- A cancellation reason is mandatory.
- The system records each merchant-initiated cancellation and notifies the customer.
- Admin can review cancellations, investigate repeated patterns, and take appropriate action, such as warning, temporarily restricting ordering for an outlet, or suspending an outlet when justified.
- Admin determines responsibility for applicable compensation or financial deductions based on the reason and order/delivery stage. Do not automatically penalise every merchant cancellation.
- This rule works alongside the existing rule that a Delivery Partner may be eligible for compensation when the partner has accepted the delivery and started travelling toward the merchant before a merchant-responsible cancellation.
- Exact reason categories, thresholds for warnings/restrictions, review process, and compensation calculation remain unresolved.

### Merchant Cancellation Reason Categories

- **Date:** 2026-12-01
- **Status:** Confirmed.
- When a merchant initiates cancellation after accepting an order, they must select one predefined reason:
    1. Item unavailable / insufficient stock.
    2. Equipment or operational issue.
    3. Store temporarily unable to fulfil orders.
    4. Incorrect order details.
    5. Other — a written explanation is mandatory.
- The selected reason and any explanation are recorded with the cancellation for customer communication and Admin review/monitoring.

### Customer Notification for Merchant-Initiated Cancellation

- **Date:** 2026-12-01
- **Status:** Confirmed.
- When a merchant cancels an accepted order, notify the customer immediately through:
    - In-app notification.
    - Push notification, including when the Customer App is in the background (subject to device notification permissions and delivery availability).
- Update the order status to clearly indicate that the merchant cancelled it.
- Display the merchant's selected cancellation reason in the order details.

### Refund Handling for Merchant-Initiated Cancellation

- **Date:** 2026-12-01
- **Status:** Confirmed.
- When a merchant cancels an accepted order for which the customer has already paid through UPI, Lahm automatically creates a refund request/record; the customer does not need to submit a separate refund request.
- The refund follows the existing Admin-reviewed refund workflow: Admin reviews and approves the eligible refund, then manually processes the payment through an external UPI/payment app or bank method and records the outcome in Lahm.
- Customer can track the refund status through the existing refund-history/status capability.
- Refund amount, responsibility attribution, merchant/partner deductions and compensation depend on the reason and circumstances and follow the existing refund/financial responsibility rules; detailed edge cases remain unresolved.

### COD Handling for Merchant-Initiated Cancellation

- **Date:** 2026-12-01
- **Status:** Confirmed.
- If a merchant cancels an accepted order paid by Cash on Delivery (COD), no customer refund is required because the customer has not paid for the order.
- Cancel the order, update its status, and notify the customer immediately through the confirmed in-app and push notification channels.
- Record and display the merchant's selected cancellation reason in the order details.
- Do not create a customer refund transaction for this COD cancellation.

### Customer Cancellation Before Merchant Acceptance

- **Date:** 2026-12-01
- **Status:** Confirmed.
- Customers may cancel their order directly through the Customer App before the merchant accepts it.
- On cancellation:
    - Cancel the order and update its status.
    - Release all stock reserved for the order so it becomes available again, while preserving inventory consistency.
    - Notify the customer of the cancellation.
- If the customer already paid through UPI, automatically create a refund request/record; the customer does not need to submit a separate refund request.
- The refund follows the existing Admin-reviewed workflow: Admin reviews and approves the eligible amount, manually processes the refund externally, and records the outcome in Lahm. The customer can track refund status.
- For COD orders, no refund transaction is created because the customer has not paid.

### Merchant Order Response Timeout

- **Date:** 2026-12-01
- **Status:** Confirmed.
- When a new order is sent to a merchant, the merchant must accept or reject it within an Admin-configurable response time.
- If the merchant does not respond before the configured timeout expires, the system automatically cancels the order.
- The initial default response timeout is proposed as **5 minutes**; Admin can change the configured value.
- The exact timeout configuration scope (platform-wide or per outlet/category), customer notification wording, and refund/financial handling for timeout cancellations remain to be specified. Apply the existing cancellation, reserved-stock release, notification and refund principles as relevant.

### Automatic Cancellation When Merchant Does Not Respond

- **Date:** 2026-12-01
- **Status:** Confirmed.
- If the merchant does not accept or reject an order before the configured response timeout, the system automatically cancels the order.
- On timeout cancellation:
    - Notify the customer immediately through in-app and push notifications.
    - Show the cancellation reason as **"Merchant did not respond in time."**
    - Release all stock reserved for the order.
    - If the customer paid through UPI, automatically create a refund request/record; Admin reviews and approves the eligible amount, manually processes the refund externally, and records the outcome in Lahm.
    - If the order was COD, do not create a refund transaction.
- The customer can track a UPI refund through the existing refund status/history capability.

### Merchant Preparation-Time Estimate

- **Date:** 2026-12-01
- **Status:** Confirmed.
- When accepting an order, the merchant must provide an estimated preparation time.
- The Customer App displays this estimated preparation time to the customer.
- The merchant updates the order status through the existing flow: Accepted → Preparing → Ready for Pickup.
- The preparation time is an estimate, not a guaranteed completion time.
- How the estimate is selected (preset options or custom duration), whether and how it can be revised after acceptance, and how delays are communicated remain unresolved.

### Preparation Estimate Exceeded — Customer Messaging (Clarification)

- **Date:** 2026-12-01
- **Status:** Confirmed.
- Merchants do not need to revise or update the preparation-time estimate after accepting an order.
- The merchant can leave the order in **Preparing** until preparation is actually complete, then update it to **Ready for Pickup**.
- Lahm determines when the original estimated preparation time has been exceeded and displays an appropriate delay message to the customer.
- The system-generated message is based on the original estimate and elapsed time; the merchant does not need to manually update the estimate.
- Exact message wording, when the message appears, and whether any further delay thresholds or notifications are needed remain unresolved.
- This clarification supersedes the earlier proposal to let merchants revise the estimate and notify customers of the revised estimate.

### Customer Message When Preparation Estimate Is Exceeded

- **Date:** 2026-12-01
- **Status:** Confirmed for initial wording; wording may be revised later.
- If the original estimated preparation time expires while the order remains in **Preparing**, Lahm automatically displays this message to the customer:
    
    > Your order is taking longer than expected to prepare. We're sorry for the delay. We'll update you when it's ready.
    > 
- This is a system-generated message based on the original estimate; the merchant does not revise the estimate.
- The exact wording is not permanently fixed and may be changed later.

### Merchant Visibility of Assigned Delivery Partner

- **Date:** 2026-12-01
- **Status:** Confirmed.
- Once a Delivery Partner accepts an order's delivery assignment, the Merchant App displays that partner's name and phone number.
- This information becomes visible after acceptance, not merely when an assignment offer is sent.

### Merchant Visibility of Delivery Partner Progress

- **Date:** 2026-12-01
- **Status:** Confirmed.
- After a Delivery Partner accepts the delivery assignment, the Merchant App displays the partner's progress/status:
    - On the way to merchant.
    - Arrived at merchant.
    - Order picked up.
- These statuses help the merchant coordinate order handover.

### Customer Delivery Tracking Before and After Pickup

- **Date:** 2026-12-01
- **Status:** Confirmed.
- Before the Delivery Partner picks up the order, the Customer App shows that a Delivery Partner has been assigned and is travelling to the merchant.
- The Customer App must not imply that the order is already travelling to the customer before pickup.
- After the partner picks up the order, the Customer App displays the partner's live location on a map and an estimated arrival time at the customer's delivery address.
- ETA is an estimate, not a guaranteed arrival time.

### Delivery Partner Unable to Collect Order at Merchant

- **Date:** 2026-12-01
- **Status:** Confirmed.
- If the Delivery Partner reaches the merchant but cannot collect the order (for example, the merchant is closed, the order is not ready, or the merchant cannot hand it over):
    - The Delivery Partner reports the issue in the Delivery App and selects a reason.
    - Lahm notifies Admin so the issue can be reviewed.
    - Admin can contact the merchant and decide the next action, such as asking the partner to wait, reassigning the delivery, or cancelling the order.
    - Record the reported reason, Admin's action/decision, and any resulting compensation or financial responsibility.
- Exact reason categories, wait duration, Admin response expectations, and compensation rules for each outcome remain unresolved.

### Delivery Partner Waiting Time at Merchant

- **Date:** 2026-12-01
- **Status:** Confirmed provisionally for initial release.
- If the order is not ready when the Delivery Partner arrives, the initial waiting period is **10 minutes**.
- The waiting period is configurable; the initial default is 10 minutes.
- If the order is still not ready after the waiting period, the partner can report that they cannot continue waiting.
- Admin is notified and decides whether to reassign the delivery or cancel the order.
- If the delay is attributable to the merchant, record it for merchant performance monitoring and assessment of applicable compensation.
- This is a provisional initial value and may be revised based on operational experience.

### Clarification — Waiting Is the First Response When Order Is Not Ready

- **Date:** 2026-12-01
- **Status:** Confirmed.
- The Delivery Partner may wait at the merchant when the order is not ready. Waiting is the normal first response; reassignment is not automatic when the initial 10-minute period expires.
- The initial 10-minute waiting period is a point at which the partner may report that the order is still not ready.
- After the report, Admin contacts/reviews the situation and decides whether to allow additional waiting, reassign the delivery, or cancel the order.
- If the order becomes ready while the partner is waiting, the partner collects it and proceeds with delivery.
- Assess any compensation for the original partner separately if reassignment or cancellation occurs.

### Customer Notification When Delivery Partner Waits at Merchant

- **Date:** 2026-12-01
- **Status:** Confirmed.
- If the Delivery Partner has arrived at the merchant but cannot collect the order because it is not ready, notify the customer that the delivery is delayed and the partner is waiting at the store.
- Initial message wording:
    
    > Your order is taking longer than expected. Your delivery partner is waiting at the store.
    > 
- The message is system-generated from the relevant order/delivery status. Wording may be revised later.

## Delivery Partner Waiting Compensation at Merchant

**Status: Confirmed**

- The initial 10-minute waiting period at the merchant remains normal waiting time; no additional waiting compensation applies during this period.
- If the order is still not ready after the initial 10 minutes, the Delivery Partner may report the delay and Admin decides whether to allow more waiting, reassign the delivery, or cancel the order.
- Admin may decide whether waiting compensation applies for the additional waiting period.
- If compensation is approved because the merchant caused the delay, the merchant bears the cost. The corresponding amount must be deducted from the merchant's settlement and credited to the Delivery Partner's earnings.
- The decision and any compensation/deduction must be recorded against the relevant order to maintain an auditable financial history.
- The exact compensation rate/calculation and any configuration options remain unresolved for System Design / operational configuration.

## Delivery Partner Unable to Collect Order — Report Reasons

**Status: Confirmed**

When a Delivery Partner reaches the merchant but cannot collect the order, the Delivery App must allow the partner to report the issue by selecting one reason:

1. Merchant / store is closed.
2. Order is not ready for pickup.
3. Merchant cannot locate the order.
4. Order is incomplete or items are missing.
5. Order is incorrect or does not match the order details.
6. Merchant refuses to hand over the order.
7. Store is temporarily unable to fulfil the order.
8. Other — requires the Delivery Partner to enter a reason.

The report is sent to Admin for review. Admin decides the appropriate action, such as allowing additional waiting, reassigning the delivery, or cancelling the order. The selected reason and Admin's action/decision must be recorded against the order.

## Delivery Partner Unable to Collect — When Reporting Is Allowed

**Status: Confirmed**

- A Delivery Partner may submit an **Unable to Collect Order** report whenever collection is genuinely blocked after reaching the merchant. Reporting is not restricted to situations occurring after the initial 10-minute waiting period.
- The initial 10-minute waiting period applies specifically to a normal preparation delay when the merchant says the order is still being prepared.
- If the order is still not ready after the initial 10 minutes, the partner may report the delay.
- For other blocking situations—such as the store being closed, the merchant refusing handover, or an incomplete/incorrect order—the partner may report immediately without waiting 10 minutes.
- The report is sent to Admin for review and a decision on the appropriate action, such as allowing additional waiting, reassigning, or cancelling the delivery.

## Admin Contact During Unable-to-Collect Issues

**Status: Confirmed**

- When Admin receives an Unable to Collect Order report, Admin must be able to contact the relevant Merchant and Delivery Partner directly using their registered phone numbers.
- This allows Admin to clarify the situation and decide whether to allow additional waiting, reassign the delivery, or cancel the order.
- The contact details and communication method beyond direct phone contact are not further specified.

## Admin Actions for Unable-to-Collect Reports

**Status: Confirmed**

After reviewing an Unable to Collect Order report and, where needed, contacting the Merchant and Delivery Partner, Admin can choose one of these actions:

1. **Allow additional waiting** — permit the current Delivery Partner to wait longer at the merchant.
2. **Reassign delivery** — assign the order to another eligible Delivery Partner.
3. **Cancel order** — cancel the order when it cannot reasonably be collected or fulfilled.

Admin's selected action and reason must be recorded against the order for operational traceability and audit.

## Compensation When Delivery Is Reassigned After Unable-to-Collect Report

**Status: Confirmed**

- If Admin reassigns a delivery after an Unable to Collect report, the original Delivery Partner is eligible for compensation for the distance already travelled to the merchant, provided the partner was not responsible for the issue.
- Admin determines responsibility before approving compensation.
- Approved compensation is credited to the original partner's earnings and recorded against the order.
- The exact distance calculation and compensation rate remain subject to the existing delivery-compensation rules and later configuration/design decisions.

## Customer Notification and Refund When Unable-to-Collect Issue Leads to Cancellation

**Status: Confirmed**

- If Admin cancels an order because the Merchant cannot hand it over following a Delivery Partner's Unable to Collect report, the Customer must be notified of the cancellation.
- If the Customer paid by UPI, the system automatically creates a refund request/record for Admin review. Admin reviews and approves or rejects the refund, and any approved refund is processed manually outside Lahm and recorded in the system.
- If the order was COD, no refund request is created.
- The cancellation reason and resulting refund record/action must remain linked to the order.

## Delivery Partner Search When No Eligible Partner Is Found Within 5 km

**Status: Confirmed**

- When no eligible Delivery Partner is available within the initial 5 km search radius, the system expands the search radius progressively: 5 km → 7 km → 10 km.
- 10 km is the maximum automatic search radius for the initial release.
- If no eligible partner is found within 10 km, Admin is notified.
- Admin can manually assign an eligible Delivery Partner or decide how to proceed.
- The system must not assign an ineligible or unavailable partner merely to fill the delivery.

## Delivery Partner Accepted but Does Not Progress Toward Merchant

**Status: Confirmed**

- After accepting a delivery, the Delivery Partner is expected to proceed towards the merchant.
- Lahm must monitor the time elapsed after acceptance and detect when the partner has not started or made reasonable progress within an Admin-configurable period.
- If an unusual delay is detected, the system alerts Admin.
- Reassignment must not happen automatically solely because the partner has not started moving or GPS does not show movement.
- Admin reviews the situation, may contact the partner, and decides whether to keep the current assignment or reassign the delivery.
- The Delivery Partner can report an inability to proceed through the Delivery App.
- GPS movement alone must not be treated as conclusive proof that the partner is or is not travelling, because location signals can be inaccurate or unavailable.

## Delivery Partner Withdraws After Accepting an Assignment

**Status: Confirmed**

- A Delivery Partner may report that they can no longer complete an assigned delivery even after initially accepting it.
- The partner must select a reason when withdrawing; the exact reason options have not yet been defined.
- Admin must be notified immediately so the assignment does not remain unattended.
- Admin reviews the situation and decides whether to retain the assignment, reassign it to another eligible partner, or take another appropriate action.
- Withdrawal after acceptance does not trigger automatic reassignment.

## Delivery Partner Withdrawal Reasons After Accepting an Assignment

**Status: Confirmed**

When a Delivery Partner has accepted an assignment but can no longer complete it, the partner must select one of these reasons:

1. Vehicle breakdown.
2. Accident or medical emergency.
3. Personal emergency.
4. Unable to reach the merchant due to road closure or access issue.
5. App or technical problem.
6. Other — mandatory written explanation.

Admin is notified and decides the next action, including whether to reassign the delivery. Withdrawal does not trigger automatic reassignment.

## Customer Unavailable at Delivery Address — Partner Workflow

**Status: Confirmed**

When the Delivery Partner reaches the customer's address but cannot hand over the order because the customer is unavailable:

1. The Delivery Partner waits for the initial 5-minute period.
2. The partner attempts to contact the customer.
3. If the customer remains unavailable after 5 minutes, the partner contacts Admin.
4. Admin decides whether to allow additional waiting or cancel the delivery.
5. If Admin cancels the delivery, the partner returns the order to the merchant under the existing return-to-merchant process.

The initial 5-minute wait is the confirmed default. Whether Admin can configure this duration remains subject to the existing configuration requirements.

## Merchant Confirmation When a Delivery Is Returned

**Status: Confirmed**

- When a delivery is cancelled because the customer is unavailable and the Delivery Partner returns the order to the merchant, the merchant must confirm receipt in the Merchant App.
- The confirmation records that the returned order was handed back to the merchant.
- The return confirmation must be linked to the original order for traceability.

## Exceptional Issues During Return-to-Merchant Handover

**Status: Confirmed**

- The merchant is expected to accept an order returned by the Delivery Partner.
- In the normal process, the merchant confirms receipt in the Merchant App, and the confirmation is linked to the original order.
- If the merchant is unavailable or disputes the returned order/package, the Delivery Partner reports the issue to Admin.
- Admin handles the exceptional situation. No separate automated refusal workflow is required for the initial release.

## Delivery Partner Encounters an Issue After Collecting the Order

**Status: Confirmed**

If a Delivery Partner encounters an unexpected problem after collecting the order from the merchant (for example, vehicle breakdown, accident/emergency, road closure, or app/navigation failure):

1. The partner reports the issue immediately through the Delivery App.
2. Admin receives a notification.
3. Admin may contact the partner to understand the situation.
4. Admin decides whether:
    - the current partner can continue the delivery;
    - another eligible partner should take over; or
    - the order should be returned to the merchant.

The decision and relevant reason must be recorded against the order. Reassignment or return after pickup is Admin-managed; it must not happen automatically based only on GPS or a partner's lack of movement.

## Delivery Handover Between Partners After Pickup

**Status: Confirmed**

If Admin decides that another Delivery Partner must take over an order after the original partner has collected it:

1. Admin assigns another eligible Delivery Partner.
2. The new partner travels to the original partner's current location; there is no separate agreed meeting point.
3. The original partner hands over the order to the new partner.
4. The original partner confirms the handover in the Delivery App.
5. The new partner confirms receipt in the Delivery App.
6. Lahm records both confirmations and updates the active delivery assignment to the new partner.

For the handover, the new partner must be able to view the original partner's current location and necessary contact details.

The handover confirmations must be linked to the order so there is a clear record of which partner was responsible for the order before and after the transfer.

## Customer Delivery Confirmation by OTP

**Status: Confirmed / Reconfirmed during Session 1**

- When the Delivery Partner reaches the customer, the customer provides the delivery OTP.
- The Delivery Partner must successfully verify the OTP in the Delivery App before the order can be marked as Delivered.
- The partner must not be able to complete delivery without successful OTP verification.

## Admin Manual Status Corrections

**Status: Confirmed**

- Admin may manually correct an order or delivery status when a genuine operational issue requires it.
- Admin must provide a reason for every manual correction.
- The system records the previous status, new status, Admin identity, reason, and timestamp in the audit log.
- Manual corrections must not bypass mandatory controls, including successful delivery OTP verification or required refund approval and processing records.

## Admin Corrections to User and Business Profiles

**Status: Confirmed**

- Admin may correct basic customer details, merchant/outlet information, and Delivery Partner profile details when operationally necessary.
- Changes to sensitive financial details, including bank account and UPI payout details, require a separate verification process.
- Every Admin-initiated change must record the previous value, new value, Admin identity, reason, and timestamp.
- Admin must not be able to view or change a user's password or OTP.

## Admin Account and Record Management Defaults

**Status: Confirmed**

- Admin may immediately suspend a Merchant or Delivery Partner when necessary; a reason is mandatory.
- Admin may suspend a Customer account for abuse, fraud, or serious policy violations; a reason is mandatory.
- Business and customer records must not be permanently deleted through routine Admin operations. Use deactivation or archival instead, preserving historical records.
- Important Admin actions must be audit-logged, including approvals, rejections, suspensions, reactivations, cancellations, refunds, and financial adjustments.

## Admin Approval, Dashboard, and Operational Alerts

**Status: Confirmed**

- Merchant applications: Admin reviews submitted business details and required documents before activation. If rejected, the applicant receives the rejection reason and may correct the details/documents and resubmit.
- Delivery Partner applications: Admin reviews identity information and required documents before activation. If rejected, the applicant receives the rejection reason and may correct the details/documents and resubmit.
- Admin dashboard must highlight:
    - Pending Merchant approvals.
    - Pending Delivery Partner approvals.
    - Active orders requiring Admin intervention.
    - Unresolved support tickets.
    - Failed delivery assignments.
    - Pending refunds.
- Admin receives alerts for important operational events rather than every routine status change.

## Admin Service and Configuration Controls

**Status: Confirmed**

- Admin can enable or disable service areas. New orders must be blocked in disabled areas. Existing accepted orders continue unless Admin takes an appropriate intervention.
- Admin can temporarily disable ordering for an individual outlet without suspending the entire parent Merchant account.
- Changes to commission, delivery charges, service areas, and operational settings must record the actor, timestamp, previous value, and new value.
- High-impact Admin actions require a confirmation step before execution, including account suspension, cancellation of an accepted order, and financial adjustments.

## Cross-App Order Status Ownership

**Status: Confirmed**

- The backend maintains the authoritative order status. All four apps display the same underlying order status, with role-appropriate information and permitted actions.
- Customer: can view order progress but cannot directly change order status.
- Merchant: can accept or reject an order, mark it Preparing, and mark it Ready for Pickup.
- Delivery Partner: can confirm pickup and confirm delivery only after successful customer OTP verification.
- Admin: can cancel or intervene in exceptional cases according to Admin permissions and the established audit/confirmation requirements.
- Each role can perform only the actions permitted to that role. Client-side status displays must not be treated as authoritative.

## Cross-App Pricing and Order Total Consistency

**Status: Confirmed**

- Backend is the authoritative source for all order pricing and totals, including product subtotal, applicable discounts (when introduced), delivery charge, taxes, and final payable amount.
- Customer App displays the backend-calculated amount before order confirmation.
- Merchant App displays the accepted order's item details and relevant product amounts.
- Delivery App displays only the amount required for collection, such as the COD collection amount; it must not expose internal commission or merchant settlement information.
- Admin Web can view the full financial breakdown.
- Client apps must not independently calculate or modify authoritative order totals.

## Cross-App Product and Inventory Consistency

**Status: Confirmed**

- Merchant manages product details, prices, availability, and stock at the individual outlet level.
- Customer App displays the latest product information provided by the backend.
- Merchant product price or availability changes must be reflected in Customer App.
- Existing confirmed orders retain the product prices agreed at checkout; later catalogue price changes must not alter existing order prices.
- Stock reservations and available quantities are governed by backend inventory data. All apps must reflect the backend's authoritative availability.
- Admin may view product and inventory information but does not routinely modify merchant-managed product data.

## Cross-App Cancellation and Refund Consistency

**Status: Confirmed**

- When an order is cancelled, all relevant apps must display the same authoritative cancellation status from the backend.
- Customer App displays the cancellation reason and applicable refund status.
- Merchant App displays the cancellation and any applicable merchant settlement deduction.
- Delivery App displays the cancellation and any applicable partner compensation or earnings adjustment.
- Admin Web displays the complete cancellation, responsibility allocation, refund, and financial adjustment history.
- Refund status is backend-authoritative and must remain consistent across relevant apps.

## Cross-App Notifications, Outlet Context, and History

**Status: Confirmed**

1. **Notifications and shared views**
    - Important business events must notify the relevant roles and update their app views consistently.
    - Example: when an order becomes Ready for Pickup, notify the Delivery Partner and update the Customer and Merchant views.
    - Notifications must be role-appropriate; not every role receives every event.
2. **Merchant outlet context**
    - A Merchant user managing multiple outlets must always be able to identify the currently selected outlet.
    - Outlet-specific products, stock, orders, and earnings must remain scoped to the selected outlet and must not be mixed with another outlet's data.
3. **Historical records**
    - Relevant Order, Delivery, Support, Refund, and Settlement histories must remain accessible to authorised roles after an order is completed or cancelled.

## NFR Target-Setting Approach

**Status: Confirmed**

- Lahm's non-functional requirements must describe the required quality outcomes, while quantitative technical targets are established during System Design using expected launch traffic and business needs.
- **Performance:** Customer browsing, checkout, order placement, and Admin operations must be responsive.
- **Reliability and transaction integrity:** Failed requests or retries must not create duplicate orders, payments, refunds, or financial adjustments.
- **Network resilience:** Apps must handle weak connectivity, disconnections, and reconnections safely.
- **Availability:** Core ordering and delivery workflows should remain available during normal operations.
- **Scalability:** The system must support growth in customers, merchants, outlets, orders, and Delivery Partners without requiring a complete redesign.
- **Backup and recovery:** Backups and tested recovery procedures must protect business and transaction records.
- Quantitative response-time, availability, concurrency, backup frequency/retention, and recovery targets will be defined during System Design based on expected launch traffic and business needs.

## NFR — Security and Access Control

**Status: Confirmed**

- Every API request must enforce authentication and authorisation on the backend; hiding or disabling controls in the client app is not sufficient.
- Merchant users may access only the merchant and outlet data they are authorised to access.
- Delivery Partners may access only their own profile and delivery information assigned or otherwise explicitly authorised for them.
- Customers may access only their own private account, order, and support information.
- Sensitive information, including OTPs, financial details, and personal data, must be protected against unauthorised access and exposure.
- Important security events and unauthorised access attempts must be logged and monitored.

## NFR — Privacy and Data Retention

**Status: Confirmed**

- Lahm collects only personal information necessary to provide and operate its services.
- Location permission is requested only when a feature requires it, such as delivery address selection or live delivery tracking.
- Customer phone numbers, addresses, and financial information must not be exposed to users or roles that do not need the information for an authorised business purpose.
- Order, refund, settlement, and audit records are retained according to applicable legal and legitimate business requirements.
- Lahm must provide appropriate account deletion/deactivation and personal-data handling processes, subject to applicable lawful retention obligations.
- Privacy Policy and Terms & Conditions must be published and maintained.

## NFR — Compatibility and Maintainability

**Status: Confirmed**

- Customer, Merchant, and Delivery apps must support currently maintained Android and iOS versions.
- Admin Web must support modern versions of Chrome, Edge, Safari, and Firefox.
- Apps must remain usable across supported screen sizes without loss of essential functionality.
- System components and code must be maintainable, testable, and capable of being extended independently where appropriate.
- App updates must not unnecessarily disrupt active orders or deliveries.
- Critical security updates may be mandatory; ordinary feature updates may remain optional.
- Exact minimum OS and browser versions will be established during System Design and release planning.

## UPI Collection — Delivery Partner Collection and Periodic Deposit (Provisional Operational Requirement)

- Proposed initial operating flow: the delivery partner receives customer UPI payments into the partner's own UPI account/QR, accumulates collections from multiple orders, and deposits the accumulated amount to Lahm periodically rather than transferring after every order.
- This is an operational proposal, not yet a fully approved financial/compliance design.
- The requirements must specify order-level payment records, partner-wise collection ledger, deposit records, reconciliation of collected versus deposited amounts, outstanding balance, discrepancy handling, and Admin visibility.
- Deposit frequency, maximum permitted outstanding balance, proof/verification method, and treatment of failed, reversed, disputed or unreported transactions remain unresolved.
- Before launch, Lahm must obtain qualified Indian legal/accounting and bank/payment-provider confirmation that this collection and remittance arrangement is permissible for the marketplace model.
- Do not treat a customer screenshot or partner assertion alone as verified payment. The trusted verification and reconciliation process must be defined during design.

## Confirmed Decision — Delivery Partner Collection and Periodic Deposit

**Status: Confirmed**

Delivery partners will deposit both COD cash collections and UPI collections to Lahm periodically. The system must record the two payment methods separately, even when the partner deposits them together in one combined deposit.

Required records and reconciliation:

- Record each order's customer payment method and amount.
- Maintain separate partner-wise COD cash and UPI collection balances.
- Record each deposit with its total amount and a breakdown of the COD and UPI portions.
- Reconcile each payment-method balance against the corresponding deposited amount; do not treat a combined deposit as proof that each component reconciles.
- Track outstanding balances and discrepancies for Admin review.

**Still unresolved:** deposit frequency and deadline, maximum outstanding balance, acceptable deposit proof/verification, and handling of failed, reversed, disputed or unreported UPI transactions. The proposed partner-owned UPI QR collection arrangement remains subject to qualified Indian legal/accounting and bank/payment-provider validation before launch.

## Confirmed Decision — Daily Partner Deposit Deadline

**Status: Confirmed**

Delivery partners must deposit accumulated COD and UPI collections by the end of each working day. If same-day deposit is impractical because of banking or payment-processing constraints, the deposit must be completed by the following morning.

The system should track the applicable deadline, outstanding amount by payment method, deposit timestamp and overdue status. COD and UPI amounts remain separately recorded and reconciled even if transferred together.

**Still unresolved:** exact cutoff time, definition of a working day/holiday handling, maximum outstanding balance, acceptable deposit proof/verification, and treatment of failed, reversed, disputed or unreported UPI transactions.

## Decision — Overdue Partner Collections and Delivery Assignment

**Proposed restriction: Rejected**

The user rejected automatically preventing a delivery partner from receiving new assignments solely because a collection deposit is overdue, as this is considered too strict.

The system must still track overdue COD and UPI balances and make them visible to Admin for monitoring and follow-up. Any manual restriction or other intervention, if needed, remains an Admin decision based on the circumstances; no automatic assignment block is approved.

## Confirmed Decision — Admin Verification of Partner Deposits

**Status: Confirmed**

Admin must be able to classify a delivery partner's submitted deposit as:

- **Verified** — the deposit amount and payment-method breakdown have been checked and accepted.
- **Partially Verified** — only part of the submitted amount or breakdown has been confirmed; the unverified portion remains outstanding.
- **Disputed** — a discrepancy or other issue requires investigation.

A partner-submitted deposit must not automatically reduce or clear the outstanding collection balance. The balance is updated based on the verified amount. The system must preserve the submitted amount, verified amount, payment-method breakdown, status, verification actor/time and discrepancy notes or reason. COD and UPI remain separately reconciled.

**Still unresolved:** acceptable proof/verification methods, treatment of bank processing delays, and exact handling of reversals or disputed transactions.

## Confirmed Decision — Resolution of Disputed Partner Deposits

**Status: Confirmed**

A disputed deposit amount remains outstanding until Admin resolves the discrepancy. Admin must record the resolution, reason and any resulting balance adjustment. The system must retain an audit history of the original dispute, investigation outcome, actor, timestamp and adjustment so the collection ledger remains traceable.

# Phase 1 Final Validation Review — Baseline and Open Items

**Review status:** Core requirements coverage reviewed across Customer, Merchant, Delivery, Admin, cross-application workflows, business rules and NFR outcomes. This is a requirements baseline for beginning System Design; it does not mean every operational value or launch compliance question is settled.

## Payment requirement correction and historical supersession

**PLT-008 — COD-only payment requirement: Superseded.** The earlier COD-only rule is no longer the current requirement and must not be used for new design or implementation.

**Current payment baseline — Confirmed:** The initial customer payment methods are COD and UPI. UPI collection mechanics remain provisional pending compliance validation. The proposed arrangement is that the Delivery Partner receives UPI collections and deposits accumulated collections to Lahm; this must not be treated as legally or operationally approved until reviewed by qualified Indian legal/accounting advisers and the relevant bank/payment provider.

**Confirmed collection controls:**

- Record customer payment method and amount per order.
- Track COD and UPI collection balances separately per Delivery Partner.
- Partners deposit accumulated collections by end of each working day; if same-day deposit is impractical due to banking/payment-processing constraints, by the following morning.
- A deposit can combine both payment methods, but the system must retain and reconcile the COD/UPI breakdown separately.
- Admin classifies deposits as Verified, Partially Verified or Disputed. Only verified amounts reduce outstanding balances.
- Disputed amounts remain outstanding until Admin resolves them and records the reason, outcome, actor, timestamp and any balance adjustment.
- Overdue balances are visible to Admin. There is no automatic block on new delivery assignments solely because a deposit is overdue; intervention is a manual Admin decision.

## Remaining unresolved items and treatment

### Must be resolved before the affected functionality is launched

1. **Payment compliance and operating model:** Validate the partner-owned UPI QR/collection-and-deposit arrangement with qualified Indian legal/accounting advisers and the bank/payment provider. Confirm acceptable transaction verification, reversals, failed/pending payments and disputed collections. Do not enable the proposed UPI flow in production until validated.
2. **Commercial rates and formulas:** Decide merchant commission, customer delivery-fee rules/slabs, partner earning formula/rates and any taxes/other applicable charges. These are Admin-configurable in principle, but the actual approved values and formula must be settled before charging customers or calculating live settlements.
3. **Refund and financial adjustment rules:** Finalise exact calculation and allocation rules for merchant/partner/Lahm responsibility, partial refunds, failed or reversed UPI payments, and settlement/earning deductions. Preserve the already confirmed manual Admin review/approval and audit requirements.
4. **Launch service zones:** Define the exact Chennai neighbourhoods/service zones, serviceability boundaries and rollout sequence before accepting orders in each area.
5. **Legal and regulatory review:** Validate applicable Indian privacy/data-protection, consumer/e-commerce, FSSAI, tax, invoicing, payment and business-record obligations with qualified professionals. Confirm required merchant documents by category before onboarding those merchants.

### Can be carried into System Design and resolved before the relevant workflow is built or released

- Exact deposit cutoff time, working-day/holiday handling, maximum outstanding collection balance, deposit evidence and bank-processing-delay handling.
- Partial-fulfilment customer response timeout and detailed expiry behaviour.
- Exact operational timeout values where already defined as configurable.
- Detailed notification event catalogue, provider, retry/read behaviour and retention.
- Support attachment type/size limits and detailed notification rules.
- Maintenance-mode behaviour for existing carts, accepted orders and active deliveries.
- Exact minimum Android/iOS/browser versions.
- Quantitative performance, availability, concurrency, backup, retention, RPO/RTO and recovery targets; define from expected launch load and business needs during design.
- Detailed onboarding fields/document checklists and resubmission edge cases, while preserving already confirmed approval workflows.
- Detailed evidence/verification process for deposits and exceptional payment states.

## Design-readiness assessment

**Assessment: Ready to begin Phase 2 System Design with controlled, explicitly tracked open decisions.**

The core product scope, four application boundaries, major user journeys, order lifecycle, delivery assignment and exception handling, merchant/outlet model, Admin interventions, cross-app authority/consistency, financial recordkeeping principles, security/access-control outcomes and NFR outcomes have sufficient definition to begin architecture and domain design.

Design constraints:

- Do not hard-code unresolved commission, delivery-fee, partner-earning, timeout or service-zone values; model approved settings as configurable where appropriate.
- Keep payment collection and reconciliation design adaptable until the UPI compliance/operating model is validated. Do not assume a partner-owned UPI QR is approved.
- Do not implement or activate affected payment/financial workflows until their launch-blocking rules are resolved.
- Record design assumptions and trace them to the open-items register. Revisit affected design decisions when an unresolved business rule is confirmed.
- Feature-level detailed requirements and acceptance criteria must still be completed before implementation of each feature.

**Phase 1 outcome:** Requirements baseline established; final detailed SRS formatting and traceability can be completed alongside or immediately before detailed design. Phase 1 is sufficiently complete to transition into Phase 2, but the listed launch-blocking decisions remain open and must not be mistaken for confirmed requirements.

[Lahm – Mobile Application Architecture Design](https://app.notion.com/p/Lahm-Mobile-Application-Architecture-Design-42c49482fe7481549d85f2da6a509038?pvs=21)

[Lahm – Database Design](https://app.notion.com/p/Lahm-Database-Design-42c49482fe74811c9ddaed535f07eaa8?pvs=21)

[Lahm – API & Integration Design](https://app.notion.com/p/Lahm-API-Integration-Design-42c49482fe7481c5bb26d1e8a9e41c5a?pvs=21)