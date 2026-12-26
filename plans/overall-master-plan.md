# Lahm Overall Platform Master Plan

## Purpose and use

Maintain this as the shared roadmap for the full platform: three mobile apps, Admin Web, and the NestJS backend. Use it throughout development to guide sequencing, dependencies, integration checkpoints, and completion reviews. It does not authorize or combine implementation into one large change.

Create the overall platform plan first. Prepare each application master plan separately, one at a time, using this roadmap and the approved design materials.

## Platform scope and architecture

- Launch in selected Chennai service areas with Food, Meat, and Clothing. Grocery is excluded.
- Deliver Customer, Merchant, Delivery Partner, and Admin Web applications. The Merchant App has Owner and Outlet Incharge roles with server-enforced permissions.
- Use three independently buildable Expo/React Native apps, a separately buildable Admin Web app, and a NestJS modular monolith backed by PostgreSQL and TypeORM.
- Keep backend APIs authoritative for identity, access, serviceability, catalogue, inventory, prices, orders, assignments, collections, refunds, settlements, and audit records.
- Establish API contracts and database migrations before dependent client workflows. Use shared packages for stable contracts, tokens, and UI foundations; keep native and web UI separate.
- Treat REST as the source of truth. Add authenticated realtime and push updates where needed, with resynchronization after reconnects.

## Development roadmap

| Stage | Focus and exit condition |
|---|---|
| 1. Foundation | Re-establish backend, database migration, API contract, shared package, app build, environment, logging, and CI foundations. Exit when all app roots build and the first versioned API contract is available. |
| 2. Admin operational baseline | Deliver Admin sign-in, audit, service-area configuration, merchant/partner approval, outlet ordering controls, and basic order visibility. Exit when operators can configure launch operations and approve participants. |
| 3. Customer App | Deliver guest discovery, OTP/account flow, addresses, outlet catalogue, cart, quote, order placement, tracking, support, and eligible issue/return workflows. Exit when a real customer order reaches the selected merchant. |
| 4. Merchant App | Deliver Owner/Incharge access, outlet context, catalogue/listings/stock, order processing, fulfilment proposals, and settlement visibility. Exit when merchants can fulfil customer orders with outlet isolation. |
| 5. Delivery Partner App | Deliver onboarding, availability, assignment, pickup/drop, exceptions/returns, collection reporting, deposits, earnings, and payout views. Exit when delivery completion and exception handoffs are server-verified. |
| 6. Admin Web completion | Deliver delivery intervention, support, deposit review, refunds, returns, settlements, payouts, directories, settings, and audit search. Exit when launch operations can handle normal and exceptional cases through Admin. |
| 7. Integrated release readiness | Validate cross-app flows, security, concurrency, observability, recovery, production configuration, builds, rollout, and rollback. Exit when launch acceptance criteria pass and business/legal gates for enabled workflows are cleared. |

Keep one application as the primary development focus at a time. At each stage boundary, complete the required API and integration checks with the apps already built. Do not defer all integration to the final stage.

## Operating the roadmap during development

- Break each stage into small, independently reviewable implementation tasks. Track prerequisites, deliverables, verification, and status as work progresses.
- Treat stage completion criteria as gates; mark a stage complete only after the criteria are verified.
- Record new decisions and changes in the relevant plan and source documents. Keep unresolved items visible and block only the affected workflow.
- Use the screen inventory for workflow coverage and the Stitch HTMLs as visual references. Their sample records are not production data.
- Keep the four application master plans separate and consistent with this platform plan.

## Quality gates and unresolved items

Test critical workflows at unit, API/database integration, authorization, and cross-app E2E levels. Cover duplicate requests, stale data, network interruptions, timeouts, concurrency, retries, permission failures, and recovery. Preserve transaction integrity, idempotency, audit history, data isolation, and backend authority.

Resolve or gate these items before enabling affected production workflows: UPI collection/verification model; commercial and financial formulas; exact service areas; customer cancellation policy; delivery OTP length; merchant and partial-fulfilment timeouts; stock reservation and consumption rules; product customization and measured-weight rules; and legal, privacy, and retention obligations.

Use the latest confirmed requirements when older documents conflict. Current roadmap entries describing Grocery or five customer tabs are superseded by the Food/Meat/Clothing scope and newer three-tab Customer designs. The old target date is not a commitment.
