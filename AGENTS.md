# AGENTS.md — Lahm Project Development Rules

## 1. Project Overview

Lahm is a multi-vendor marketplace and on-demand delivery platform launching initially in selected service areas of Chennai, Tamil Nadu, India.

The platform consists of four applications:

1. **Customer App** — Browse products, manage cart, place orders, track deliveries, and manage account activities.
2. **Merchant App** — Manage merchant profiles, outlets, products, inventory, orders, and business operations.
3. **Delivery Partner App** — Manage delivery requests, active trips, deliveries, and earnings.
4. **Admin Web** — Manage the platform, merchants, customers, delivery partners, orders, support, and settlements.

The platform initially supports:
- Food
- Meat
- Clothing

Grocery is excluded from the initial launch.

The project must be developed as a reliable, maintainable, production-ready platform. Do not treat it as a disposable MVP or a prototype.

---

## 2. Source of Truth and Documentation

Before implementing a feature, inspect the relevant project documentation and existing code.

The project documentation may include:

- Requirements and SRS
- System Architecture
- Database Design
- API and Integration Design
- UI/UX Design and Screen Inventory
- Design System
- Design Validation and Traceability Audit
- Customer App Master Plan
- Merchant App Master Plan
- Delivery App Master Plan
- Admin Web Master Plan
- Shared Backend Master Plan

Locate these documents in the repository before making assumptions about their contents.

### Documentation priority

When sources conflict, follow this order:

1. Explicitly confirmed requirements and approved decisions.
2. Latest approved architecture, database, and API designs.
3. Approved UI designs and design system.
4. Master Plans and task specifications.
5. Existing implementation, provided it does not contradict approved requirements.

Do not silently resolve conflicting requirements.

If an important decision is missing or contradictory:
- Identify the issue.
- Explain its impact.
- Check whether an approved document already resolves it.
- Ask for clarification when the decision materially affects implementation.
- Do not invent business rules.

Keep implementation consistent with the approved documentation. If implementation reveals that a design document needs updating, report the discrepancy instead of silently changing the intended architecture.

---

## 3. Core Development Principles

Follow these principles throughout development:

- Production quality over shortcuts.
- Balanced delivery speed and reliability.
- Simple, maintainable solutions over unnecessary complexity.
- Reuse existing architecture and components where appropriate.
- Backend-authoritative business logic.
- Strong validation and authorization.
- Consistent UI and predictable user experiences.
- Explicit loading, empty, success, and error states.
- Reliable handling of network failures and concurrent operations.
- Test important business rules.
- Avoid unnecessary dependencies and architectural changes.

Do not introduce abstractions, services, libraries, or patterns without a clear reason.

Do not rewrite working modules simply because another implementation style is preferred.

---

## 4. AI-Assisted Development Workflow

The developer is working solo with AI assistance.

Follow this workflow for every assigned task.

### Step 1 — Understand

Before changing code:

1. Read the task description and acceptance criteria.
2. Inspect the relevant application and existing implementation.
3. Read the relevant architecture, database, API, and UI documentation.
4. Identify dependencies and affected modules.
5. Check the current Git status and preserve unrelated changes.

Do not assume that an existing implementation is incomplete without inspecting it.

### Step 2 — Plan

Before implementation, provide a concise plan containing:

- What needs to change.
- Which files or modules are likely affected.
- Required backend/API changes.
- Database changes, if any.
- Dependencies and risks.
- How the implementation will be verified.

For small, straightforward changes, keep planning brief.

If the task is ambiguous or requires an important architectural decision, stop and ask before proceeding.

### Step 3 — Implement

- Implement only the assigned task and its necessary dependencies.
- Keep changes focused and reviewable.
- Follow existing project conventions.
- Avoid unrelated refactoring.
- Do not modify unrelated features.
- Do not introduce temporary workarounds as permanent solutions.

### Step 4 — Verify

After implementation:

- Run relevant tests.
- Run linting and type checks.
- Run the relevant build.
- Check the affected screens and workflows.
- Verify important edge cases.
- Report any checks that could not be completed.

### Step 5 — Report

Provide a concise completion report:

1. What was implemented.
2. Important files changed.
3. Tests and checks performed.
4. Results and any failures.
5. Remaining issues or dependencies.
6. Whether the task acceptance criteria are satisfied.

Do not claim a task is complete when its required verification has not passed.

---

## 5. Master Plan and Task Management

The approved Master Plans define the implementation sequence and task scope.

Follow the existing task IDs and dependencies.

Each task should have a clear objective, scope, dependencies, acceptance criteria, and verification requirements.

Rules:

- Work on one assigned task at a time unless explicitly instructed otherwise.
- Do not skip dependencies.
- Do not silently change task scope.
- Do not mark incomplete tasks as completed.
- Do not create duplicate tasks for existing work.
- Update the project progress tracker when requested.
- Report blockers as soon as they are discovered.

If a task is too large for a focused development session, propose a sensible breakdown before implementation.

Do not turn every minor code change into a separate task.

---

## 6. UI/UX and Design Implementation Rules

### 6.1 Approved designs are authoritative

Google Stitch designs approved by the developer are the visual source of truth.

Codex is responsible for implementing the approved designs—not independently redesigning screens.

Before implementing a screen:

1. Locate its approved Stitch design.
2. Read its corresponding screen specification, if available.
3. Identify the required assets and design tokens.
4. Inspect existing shared components.
5. Implement the screen using the existing application architecture.

If a design is unavailable or ambiguous, ask for the reference instead of inventing a new design.

### 6.2 Visual fidelity

Match the approved design as closely as practical:

- Layout and spacing
- Typography and font weights
- Colors
- Borders and corner radii
- Icons
- Images and illustrations
- Component dimensions
- Navigation patterns
- Responsive behavior

Do not replace approved designs with generic templates or default component-library styling.

Do not substitute unrelated images or icons.

Do not introduce new visual styles without approval.

### 6.3 Design system

Use the project's approved design system as the single source of truth.

- Use centralized color tokens.
- Use centralized typography definitions.
- Use consistent spacing and sizing tokens.
- Reuse approved button, input, card, modal, and navigation components.
- Support the approved light and dark themes.
- Avoid arbitrary hardcoded styling values when a design token exists.

Do not independently redefine the color palette, typography, or component styles inside individual screens.

### 6.4 UI-first implementation

The initial UI implementation phase may cover all four applications before full backend integration.

However:

- Build screens using real application architecture.
- Implement actual navigation and screen transitions.
- Define appropriate component and state boundaries.
- Prepare API integration points.
- Implement loading, empty, error, disabled, and success states where applicable.
- Keep business logic separate from presentation.
- Do not make mock data or hardcoded responses part of production functionality.

Temporary development fixtures may be used only when explicitly needed for isolated UI development. Keep them clearly separated from production code, label them as temporary, and remove them before the relevant feature is considered complete.

### 6.5 React Native considerations

For Customer, Merchant, and Delivery Partner apps:

- Use React Native and the approved Expo architecture.
- Use React Native-compatible components and APIs.
- Do not copy web HTML/CSS directly into native screens.
- Respect safe areas, keyboard behavior, platform differences, and device dimensions.
- Keep navigation consistent with the approved navigation design.
- Avoid unnecessary platform-specific duplication.

For Admin Web, follow the approved web architecture and responsive requirements.

---

## 7. Frontend Engineering Rules

### Architecture

- Follow the existing application architecture.
- Keep screens, reusable components, hooks, services, types, and utilities organized.
- Separate presentation from business logic.
- Keep API communication out of presentation components where practical.
- Reuse shared functionality without creating unnecessary coupling.
- Avoid oversized components and duplicated business logic.

### TypeScript

- Use strict TypeScript.
- Do not use `any`.
- Do not bypass type checking with unnecessary type assertions.
- Define explicit request, response, and domain types.
- Avoid duplicating API types when a shared or generated contract is available.
- Handle nullable and optional values explicitly.

### State management

Use the project's approved state-management approach.

- Keep server state separate from local UI state.
- Do not duplicate server data unnecessarily.
- Handle cache invalidation and synchronization correctly.
- Prevent stale data from being presented as current.
- Handle concurrent user actions safely.
- Avoid unnecessary global state.

### Network and API handling

- Centralize API configuration and communication.
- Use the configured environment-specific API base URL.
- Handle authentication and token expiration consistently.
- Handle network failures, timeouts, and server errors.
- Provide appropriate loading and retry behavior.
- Validate and handle unexpected API responses.
- Do not silently swallow errors.

### Forms

- Validate user input.
- Show useful validation messages.
- Prevent duplicate submissions.
- Handle loading and submission failures.
- Do not rely exclusively on frontend validation.

---

## 8. Backend Engineering Rules

The backend is the authority for business rules and transactional operations.

Never trust the client for:

- Product prices
- Discounts
- Taxes and fees
- Cart totals
- Order totals
- Inventory availability
- Stock quantities
- Merchant permissions
- Outlet ownership
- Delivery assignments
- Payment status
- Settlement balances
- Order status transitions

The backend must validate these values independently.

### API implementation

- Follow the approved API design.
- Use consistent endpoint naming and response structures.
- Validate request DTOs.
- Validate path and query parameters.
- Apply authentication and authorization.
- Return appropriate HTTP status codes.
- Handle errors consistently.
- Avoid exposing internal implementation details.
- Maintain backward compatibility where required.

Do not introduce duplicate endpoints for functionality that already exists.

If an API contract must change, identify affected applications and update the relevant documentation.

### Business logic

- Keep business rules in appropriate backend services or domain modules.
- Do not put critical business rules exclusively in controllers.
- Do not rely on frontend restrictions for security or correctness.
- Enforce valid state transitions on the server.
- Validate ownership and permissions on every relevant operation.
- Make important operations safe against retries and duplicate requests.

---

## 9. Database and Data Integrity Rules

Follow the approved database design.

- Use the existing database technology and ORM.
- Maintain appropriate foreign keys and constraints.
- Use migrations for schema changes.
- Avoid destructive schema changes without explicit approval.
- Use appropriate indexes for frequently queried data.
- Avoid unnecessary duplicated data.
- Preserve historical records where required.
- Use transactions for operations that must succeed or fail together.

### Inventory and concurrency

Inventory must remain consistent under concurrent operations.

- Validate stock on the backend.
- Use atomic database operations or appropriate locking.
- Prevent overselling.
- Maintain accurate reserved and available quantities.
- Do not allow on-hand stock to fall below reserved stock.
- Make inventory adjustments auditable.
- Use idempotency where duplicate requests could cause incorrect results.

### Orders and historical records

- Preserve order item and pricing snapshots.
- Do not allow later product or price edits to change historical orders.
- Validate order placement atomically.
- Release reservations correctly when an order is cancelled or expires.
- Maintain valid order state transitions.
- Prevent duplicate order creation from retries.

### Financial records

Treat payments, COD collections, refunds, merchant settlements, and delivery partner settlements as financial records.

- Maintain auditable transaction records.
- Do not silently overwrite financial history.
- Use transactions for related financial updates.
- Prevent duplicate financial operations.
- Reconcile balances using authoritative records.
- Never mark a payment or settlement successful based only on client confirmation.

---

## 10. Security and Authorization

Security is mandatory, not optional.

- Enforce authentication on protected endpoints.
- Enforce role-based and resource-level authorization.
- Validate ownership of outlets, products, orders, and other resources.
- Follow least-privilege access.
- Never expose secrets or credentials in source code.
- Do not log passwords, tokens, OTPs, or sensitive payment details.
- Validate and sanitize untrusted input.
- Protect sensitive operations against unauthorized access.
- Avoid insecure direct object references.
- Apply appropriate rate limiting to sensitive endpoints.
- Handle authentication expiration and revocation correctly.

Never assume that hiding a button in the frontend provides security.

The backend must independently enforce every permission.

---

## 11. Important Lahm Business Rules

Use the approved Requirements and SRS as the complete source of truth. The following confirmed rules are especially important.

### Marketplace

- A customer cart belongs to one outlet at a time.
- Guest cart data remains local until authentication.
- Authenticated cart data is backend-authoritative and supports cross-device access.
- Cart reconciliation must handle concurrent changes.
- Unavailable items must remain visible with an appropriate explanation and be excluded from the order total.
- Customers must reduce quantities when stock is insufficient.
- Do not allow checkout for closed, unavailable, or unserviceable outlets.

### Product catalogue and customization

The catalogue must support Food, Meat, and Clothing without creating separate incompatible product systems.

- Maintain reusable parent products.
- Support outlet-specific product listings and pricing.
- Support product variants and variant-level inventory.
- Support category-appropriate customization.
- Keep add-ons separate from product variants where appropriate.
- Support simple products with a default variant.
- Preserve historical order snapshots.

Do not implement a customization model that works only for one category.

### Orders

- Validate prices, stock, serviceability, and outlet availability on the backend.
- Revalidate important conditions atomically during order placement.
- Preserve the cart if order placement fails.
- Clear the cart only after successful order creation.
- Enforce approved cancellation and order-status rules.
- Do not invent new order transitions or cancellation permissions.

### Payments

COD and UPI are included in the planned payment scope.

However, the UPI provider, collection, and verification model remains subject to validation and approval.

Do not activate or invent an unapproved payment flow.

Payment status must be verified through an authoritative backend process.

### Delivery

- Delivery assignment follows the approved order workflow.
- Enforce the single-active-delivery rule where applicable.
- Validate delivery completion using the approved verification process.
- Handle failed delivery attempts and return workflows according to approved requirements.
- Do not automatically reassign deliveries contrary to the approved rules.

### Support and settlements

- Support issues must follow the approved resolution and closure process.
- Financial settlement operations must be auditable.
- Do not invent compensation, refund, or settlement calculations.
- Escalate unresolved financial rules rather than guessing.

---

## 12. Error Handling and Reliability

Every important user workflow must handle:

- Loading
- Empty results
- Validation errors
- Network failures
- Server errors
- Authentication expiration
- Retry scenarios
- Duplicate submissions
- Concurrent updates
- Unexpected responses

Do not display false success messages.

Do not silently discard user changes.

Do not create fallback behavior that hides real backend failures.

Use clear error messages that help users understand what they can do next without exposing internal technical details.

---

## 13. Testing and Quality Assurance

Testing must match the risk of the feature.

### Frontend

Test important:
- Screen rendering
- Navigation
- Form validation
- User interactions
- Loading and error states
- State updates
- API integration
- Permission-based UI behavior

### Backend

Test important:
- Business rules
- DTO validation
- Authorization
- Ownership checks
- State transitions
- Database transactions
- Inventory concurrency
- Idempotency
- Financial integrity
- Error handling

### Before completing a task

Run the relevant available checks:

- TypeScript type checking
- ESLint
- Unit tests
- Integration tests
- Application build
- Migration validation, when applicable

Do not claim tests passed unless they were actually executed.

If an existing failure prevents verification, report it separately from failures introduced by the current task.

Do not weaken tests, lint rules, or TypeScript settings just to make a build pass.

---

## 14. Git and Change Management

- Inspect Git status before modifying files.
- Never overwrite unrelated user changes.
- Do not reset, clean, or discard changes without explicit permission.
- Use focused feature branches for implementation work.
- Keep commits focused and descriptive.
- Do not commit secrets, credentials, generated clutter, or temporary debugging files.
- Do not force-push or rewrite shared history without approval.
- Do not merge branches or deploy without authorization.

Before making a commit, verify the relevant changes and checks.

---

## 15. Performance and Maintainability

- Avoid unnecessary API requests.
- Avoid unnecessary component re-renders.
- Use pagination for large datasets where appropriate.
- Optimize database queries.
- Avoid N+1 query patterns.
- Use caching only where correctness can be maintained.
- Avoid unnecessary background jobs and WebSocket usage.
- Use asynchronous processing for work that genuinely needs it.
- Keep dependencies minimal.
- Remove unused code introduced by the task.

Do not prematurely optimize without evidence, but do not ignore obvious performance problems.

---

## 16. Prohibited Shortcuts

Never:

- Use fake data as a substitute for required backend functionality.
- Hardcode production prices, inventory, user permissions, or order totals.
- Invent API responses or business rules.
- Use `any` to bypass TypeScript errors.
- Disable validation to make a workflow work.
- Ignore authorization checks.
- Bypass transactions for critical multi-step operations.
- Swallow errors silently.
- Replace approved Stitch designs with arbitrary UI.
- Introduce unrelated refactoring.
- Modify database structures without migrations.
- Claim completion without verification.
- Mark unresolved requirements as confirmed.

---

## 17. When to Ask for Approval

Stop and request approval before:

- Changing the approved architecture.
- Changing a confirmed business rule.
- Changing an API contract with cross-application impact.
- Making destructive database changes.
- Introducing a new major dependency or infrastructure service.
- Changing approved UI designs.
- Implementing unresolved payment or financial behavior.
- Removing existing functionality.
- Performing deployment, production data changes, or irreversible operations.

For small implementation decisions within the approved design, use reasonable engineering judgment and report the decision.

---

## 18. Definition of Done

A task is complete only when:

1. The assigned scope is implemented.
2. The implementation follows approved requirements and designs.
3. Relevant authorization and validation are in place.
4. Loading, error, and edge cases are handled where applicable.
5. Relevant tests have been added or updated.
6. Relevant quality checks have been executed.
7. No unrelated functionality has been broken.
8. Documentation is updated when the implementation changes an agreed contract or design.
9. The completion report accurately describes the result.

A screen that merely looks correct is not a completed feature if its required interactions and states are missing.

A backend endpoint that returns a successful response is not complete if it does not enforce the required business rules.

---

## 19. Final Instruction

Act as a careful senior engineer working with a solo developer.

Your responsibility is to help build Lahm efficiently without sacrificing correctness, security, maintainability, or product quality.

Understand first. Plan briefly. Implement in focused changes. Verify thoroughly. Report honestly.

Follow the approved project documents and task plans. Do not invent requirements, redesign approved screens, or introduce unnecessary complexity.

When uncertain about an important decision, ask rather than guess.