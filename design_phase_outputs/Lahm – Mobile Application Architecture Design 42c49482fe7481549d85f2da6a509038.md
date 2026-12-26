# Lahm – Mobile Application Architecture Design

This document defines the recommended client architecture for Lahm's three mobile applications:

- Customer App
- Merchant App
- Delivery Partner App

It is a design baseline for a complete, production-ready product. It is not an assessment of the existing Customer App codebase. The existing implementation will be reviewed later and this document will then be adjusted to identify what should be reused, refactored or replaced.

The Admin Web application and NestJS backend are separate platform applications and are not designed in detail here. They appear in the workspace/monorepo view only to establish repository boundaries and integration context. Their application architecture, backend modules, deployment and operational design belong in separate platform/backend design deliverables.

## 1. Document status and decision labels

**Status:** Reviewed architecture baseline — pending user approval
**Scope:** Mobile client architecture and its integration boundaries
**Technology context supplied by the user:** React Native, Expo, TypeScript, NestJS, PostgreSQL, TypeORM, TanStack Query and Zustand.

Decision labels used throughout:

- **Confirmed:** Explicitly established in the current project context or requirements.
- **Recommended:** The architecture recommendation in this document; requires review before being treated as an approved implementation decision.
- **Proposed:** A candidate approach that needs explicit approval.
- **Unresolved:** More information or a business decision is required.
- **Deferred:** Deliberately outside the current design/launch scope.
- **Superseded:** An earlier decision that must not be treated as current.

## 2. Architecture goals

The mobile architecture must:

1. Support the complete intended workflows of Customer, Merchant and Delivery Partner applications.
2. Keep business rules and authoritative state on the NestJS backend.
3. Provide a consistent foundation without forcing the three apps into one generic application.
4. Reuse stable infrastructure and UI foundations while preserving role-specific behaviour and security boundaries.
5. Remain maintainable by a small development team and support independent app releases.
6. Work reliably on mobile networks with interruptions, retries and app restarts.
7. Prevent duplicate orders, repeated financial actions and unsafe state transitions through backend contracts and idempotent operations.
8. Make loading, empty, error, offline, permission-denied and recovery states explicit.
9. Support future expansion without prematurely introducing microservices or excessive abstractions.
10. Allow the existing Customer App codebase to be assessed and incorporated later without assuming that its current structure is correct.

## 3. Mobile application scope and responsibilities

### 3.1 Customer App

Primary responsibility: customer discovery, purchasing and order experience.

Core capability areas:

- Guest browsing and guest cart.
- Customer OTP authentication and account session.
- Serviceability and delivery-address selection.
- Merchant, outlet, category and product discovery.
- Product details, availability and outlet-specific pricing.
- Single-outlet cart management.
- Checkout and order placement.
- Supported payment method selection and payment status display.
- Order status, delivery progress and customer-facing tracking.
- Order history and relevant order details.
- Cancellation, refund and clothing-return journeys where permitted by the business rules.
- Notifications and support-ticket interaction.
- Customer profile and saved information required by confirmed requirements.

The app must allow browsing when ordering is unavailable, while clearly preventing checkout where no eligible service is available.

### 3.2 Merchant App

Primary responsibility: merchant onboarding and outlet operations.

Core capability areas:

- Merchant self-registration and application/document submission.
- Approval status and resubmission states.
- Parent merchant and outlet management according to account permissions.
- Outlet selection and clearly visible active outlet context.
- Outlet-scoped product catalogue, price, availability and stock operations.
- Order notification and order review.
- Order acceptance, preparation/readiness and permitted cancellation flows.
- Partial-fulfilment interactions where supported by the confirmed workflow.
- Outlet availability and operating status.
- Order history and operational visibility.
- Settlement and financial information permitted to the merchant.
- Notifications and support interactions.

An owner account may manage the parent merchant and its outlets. An Outlet Manager is restricted to the assigned outlet. The backend must enforce this boundary; hiding controls in the app is not sufficient authorization.

### 3.3 Delivery Partner App

Primary responsibility: delivery partner onboarding, availability and assigned delivery execution.

Core capability areas:

- Partner registration, document submission and approval status.
- Availability/online status.
- Delivery assignment offers and assignment response.
- Active delivery details and pickup instructions.
- Navigation/location handoff.
- Pickup confirmation and delivery progression.
- Customer contact and delivery exception workflows.
- Delivery completion and OTP verification where required.
- Return-to-merchant workflow where required.
- Delivery history, earnings and payout information.
- Notifications and support interactions.

The app must reflect backend assignment and delivery states. It must not independently decide eligibility, assignment priority, compensation, order completion or payout calculations. An accepted active delivery must not be silently reassigned; an Admin-controlled transfer must preserve the outgoing partner's handover location and require an explicit handover record.

The current operating rule of one active delivery per partner must be enforced by the backend. The mobile app should present only the authoritative active assignment returned by the server.

## 4. Recommended overall mobile architecture

**Recommended:** Use one TypeScript workspace monorepo for the three independently buildable Expo mobile applications, with the option to include the separately governed NestJS backend and Admin Web applications in the same repository. This document defines only the mobile app boundaries; any repository-wide workspace must keep the mobile apps, Admin Web and backend independently buildable, testable, releasable and deployable. Sharing a repository must not couple their runtime or release cycles.

Each application has its own entry point, navigation, role-specific features, permissions, configuration, identifiers and release pipeline. Shared packages provide reusable foundations and typed contracts, not a shared catch-all application.

### 4.1 Logical architecture

```mermaid
flowchart TB
  subgraph REPO["Lahm TypeScript Monorepo"]
    C["Customer App<br/>Expo + React Native"]
    M["Merchant App<br/>Expo + React Native"]
    D["Delivery Partner App<br/>Expo + React Native"]
    ADMIN["Admin Web<br/>separate application boundary"]
    API["NestJS Backend API<br/>separate application boundary"]
    SH["Shared Packages<br/>API contracts • tokens • utilities"]
    C --- SH
    M --- SH
    D --- SH
    ADMIN --- SH
    API --- SH
  end

  C -->|HTTPS REST APIs| API
  M -->|HTTPS REST APIs| API
  D -->|HTTPS REST APIs| API
  ADMIN -->|HTTPS REST APIs| API
  C <-->|Authenticated real-time events| API
  M <-->|Authenticated real-time events| API
  D <-->|Authenticated real-time events| API

  API --> DB[("PostgreSQL<br/>TypeORM")]
  API --> CACHE["Redis / Cache"]
  API --> JOBS["Background Jobs"]
  API --> EXT["External Services<br/>OTP • Maps • Payments • Storage"]
  API --> PUSH["Push Notification Services"]
```

This is a logical view. The backend, database and supporting infrastructure will receive their own detailed architecture in the backend/system architecture and database design stages.

### 4.2 Architecture style

**Recommended:** Feature-oriented modular client architecture with clear separation between presentation, application orchestration and data/infrastructure concerns.

Use practical boundaries rather than introducing an elaborate clean-architecture framework into every feature.

A feature should normally contain the UI, feature-specific hooks, state, validation and API-facing logic it owns. Shared infrastructure should be extracted only when it is genuinely reused and has a stable contract.

### 4.3 Monorepo structure

**Recommended starting structure:**

```
lahm/
  apps/
    customer/       # Expo + React Native
    merchant/       # Expo + React Native
    delivery/       # Expo + React Native
    admin-web/      # Web application
    api/            # NestJS backend

  packages/
    api-client/
    api-contracts/
    ui-mobile/
    ui-web/
    design-tokens/
    validation/
    config/
    utilities/

  tooling/
  package.json
  workspace configuration
  TypeScript configuration
```

This is a proposed logical layout, not a requirement to use these exact folder names. Feature folders should be organized around business capabilities, for example `features/orders`, `features/catalogue` or `features/delivery`.

Keep mobile and web UI primitives in platform-appropriate packages; do not assume React Native components can be imported directly by the Admin Web app. Share API contracts, design tokens and genuinely platform-neutral utilities where stable. Do not create a shared package for every small helper. Extract a package when it has a clear owner, stable interface and real reuse.

### 4.4 Application independence

Each app must have:

- Its own application identifier and display name.
- Its own navigation tree and role-specific entry flow.
- Its own app configuration and environment selection.
- Its own permission declarations.
- Its own push-notification configuration as required by the provider.
- Its own build, signing and release process.
- Its own crash/error reporting identity or app tag.
- Its own feature modules and access rules.

Shared packages must not cause a change in one app to unintentionally break another app. Package changes should be validated against all consuming apps.

## 5. Technology architecture

| Area | Current context / recommendation | Status |
| --- | --- | --- |
| Mobile UI | React Native with Expo | Confirmed |
| Language | TypeScript | Confirmed project direction |
| Backend | NestJS | Confirmed |
| Primary database | PostgreSQL | Confirmed |
| ORM | TypeORM | Confirmed |
| Server state | TanStack Query | Confirmed |
| Client/UI state | Zustand | Confirmed |
| Styling | NativeWind | Current project choice; verify compatibility with the selected Expo SDK and repository configuration |
| Navigation | Expo Router, subject to compatibility and project review | Recommended |
| Secure credential storage | Expo SecureStore | Recommended |
| Non-sensitive local preferences | AsyncStorage or equivalent | Recommended |
| API contract | NestJS OpenAPI/Swagger contract with generated or centrally maintained typed client | Recommended |
| Runtime schema validation | Zod or equivalent at untrusted boundaries where justified | Proposed |
| Push | Expo Notifications with APNs/FCM delivery behind a backend notification abstraction | Recommended |
| Real-time updates | Authenticated WebSocket connection, with REST as the source of truth | Recommended |
| Error monitoring | Sentry or equivalent | Recommended |
| Build/release | EAS Build/Submit/Update or an equivalent controlled pipeline | Recommended |
| UI/component tests | Jest and React Native Testing Library or compatible current tooling | Recommended |
| End-to-end tests | Maestro or Detox, selected after a small technical validation | Proposed |

Technology versions must be selected and pinned together when implementation begins. This document intentionally does not prescribe version numbers without a dependency and compatibility review.

### 5.1 Expo runtime and native capabilities

**Recommended:** Use Expo development builds and Continuous Native Generation where native configuration is needed. Expo Go should not be treated as the production runtime or as the only development target.

Use Expo modules or maintained native libraries for device capabilities. Native dependencies must be checked for compatibility with the selected Expo SDK and React Native version before adoption.

Do not eject or add custom native code without a concrete requirement.

### 5.2 Navigation

**Recommended:** Evaluate Expo Router as the common navigation foundation, with typed routes and deep-link support.

Navigation must be driven by authenticated identity, approval status, role and resource context. A route guard is a user-experience measure, not a security boundary; the backend must authorize every protected operation.

Keep navigation stacks app-specific. Customer, Merchant and Delivery Partner have different entry points and workflows.

### 5.3 State management

Use clear ownership for state:

- **TanStack Query:** Backend-owned server state such as products, outlet availability, carts after authentication, orders, assignments, profile data, settlements and support tickets.
- **Zustand:** Short-lived client interaction state such as selected UI filters, modal state, temporary form progression and other state that is not authoritative business data.
- **Local persistence:** Only data that must survive a restart and is safe to store locally, such as guest cart contents and non-sensitive preferences.
- **SecureStore:** Session credentials and other small secrets that must be protected by the platform secure storage.

Do not copy large portions of server state into Zustand. Do not maintain a second client-authoritative order, inventory, payment or delivery status.

#### Cart state rule

- Guest cart: locally persisted on the device until authentication.
- Authenticated cart: backend-owned and synchronized across devices.
- If both a guest cart and an existing authenticated cart are present, the customer must explicitly choose which cart to keep. Do not automatically merge them. Explain the consequence before clearing the unselected cart; if the choice is interrupted or fails, preserve both carts so the customer can resume.
- Cart reconciliation must be an explicit backend-supported operation with idempotent completion; it must not silently replace the authenticated cart.
- One cart belongs to one outlet.
- Checkout must refresh or validate authoritative prices, availability and quantities with the backend.
- A stale local view must not be allowed to create an invalid order.

#### Offline and mutation rule

Do not blindly queue business-critical mutations for later execution. In particular, order creation, payment actions, merchant acceptance/cancellation and delivery state transitions require backend confirmation and idempotent handling.

The app may preserve safe drafts and retry reads. Retried mutations must use an idempotency strategy defined by the API contract and must show the user whether the action is pending, confirmed or failed.

## 6. Application internal structure

Each app should follow a consistent high-level structure while keeping its feature modules independent.

### 6.1 Presentation layer

Owns:

- Screens and reusable feature UI.
- Navigation presentation.
- Forms and client-side interaction.
- Loading, empty, error, offline and permission states.
- Accessibility and responsive layouts.

The presentation layer must not contain authoritative business calculations or direct database assumptions.

### 6.2 Application layer

Owns:

- User actions and feature workflows.
- Coordination of queries and mutations.
- Mapping user intent to API operations.
- Local workflow orchestration.
- Handling success, validation errors, conflicts and recoverable failures.

Use explicit feature-level functions/hooks for meaningful workflows. Avoid a generic abstraction for every button or API call.

### 6.3 Data and infrastructure layer

Owns:

- Typed API client.
- Query keys and TanStack Query configuration.
- WebSocket client and event subscriptions.
- Secure/local storage adapters.
- Push notification registration.
- Location, camera, media selection and upload adapters.
- Network connectivity observation.

### 6.4 Domain and shared contracts

Business concepts and API contracts must have clear types. Share API contract types where appropriate, but do not assume that client-side types enforce backend business rules.

Avoid `any`. Treat network responses, deep links, push payloads and locally persisted data as untrusted inputs. Validate them at appropriate boundaries.

## 7. Backend communication architecture

### 7.1 REST API

**Recommended:** REST over HTTPS is the default communication mechanism for reads and business mutations.

The mobile apps should use one centrally configured API client that handles:

- Base URL and environment selection.
- Authentication headers.
- Request correlation identifiers.
- Standard response/error parsing.
- Timeout and cancellation behaviour.
- Safe retry policy.
- Idempotency keys for supported mutations.
- Consistent handling of expired sessions.
- Upload/download support where required.

Use a consistent API error contract. The app should distinguish validation errors, authorization failures, not-found responses, conflicts, rate limits, network failures and server failures.

Do not automatically retry non-idempotent operations unless the server contract makes the retry safe.

### 7.2 API contract alignment

**Recommended:** Publish an OpenAPI specification from NestJS and use it as the contract source for a typed mobile API client, or adopt an equally reliable contract-generation process.

The API design stage will define endpoint paths, request/response schemas, pagination, error formats, idempotency and versioning. This architecture document does not finalize individual endpoints.

### 7.3 WebSockets and real-time events

**Recommended:** Use authenticated WebSockets for timely foreground updates where they improve the workflow. REST remains the authoritative source and recovery mechanism.

Potential event consumers include:

- Customer: order status, merchant response, delivery progress and support updates.
- Merchant: incoming orders, customer decisions on partial fulfilment, order changes and operational notifications.
- Delivery Partner: new assignment offers, assignment changes and relevant delivery updates.

WebSocket events should carry identifiers and state/version information sufficient for the app to refresh the relevant server query. Do not treat an event payload as the only durable record of a business transition.

On reconnect or app resume, the app must resynchronize current state through REST. Handle duplicate, delayed, missing and out-of-order events safely.

### 7.4 Push notifications

**Recommended:** Keep push delivery behind a backend notification service. The backend decides the recipient and event eligibility; mobile apps register and manage device push tokens.

Push notifications are alerts, not proof that a business action occurred. Opening a notification should fetch the current authorized resource from the backend.

Support token rotation, logout/device de-registration where appropriate, notification permission denial, delivery failure and deep-link validation.

The exact provider, event catalogue, retry policy and notification retention remain part of the later integration design.

## 8. Authentication, session and access architecture

### 8.1 Customer

- Support guest browsing and guest cart.
- Require mobile number and OTP verification at the defined registration/checkout point.
- Preserve the guest cart during successful authentication and reconcile it with the backend cart rules.
- Keep authenticated sessions across app restarts using protected credential storage.
- Handle OTP resend limits, expired OTPs, network errors, session expiry and logout.

### 8.2 Merchant

- Support self-registration and pending approval.
- Do not expose operational capabilities until the backend confirms the merchant/account is approved and active.
- Resolve the signed-in user's role and permitted merchant/outlet scope from the backend.
- Owner and Outlet Manager experiences may differ, but authorization is enforced by backend resource ownership and permissions.
- The selected outlet is explicit and visible. Changing outlet context must invalidate/refetch outlet-scoped queries and must not leak cached data from another outlet.

### 8.3 Delivery Partner

- Support self-registration and pending approval.
- Only approved and eligible partners can access availability and assignment workflows.
- Availability and assignment eligibility are server-controlled.
- A partner must not be able to access another partner's assignment or customer data.

### 8.4 Session security

**Recommended:**

- Use short-lived access credentials and a securely managed refresh/session mechanism supported by the backend.
- Store secrets in platform secure storage, not ordinary application storage.
- Revoke or invalidate sessions on logout and other defined security events.
- Handle concurrent refresh attempts safely.
- Do not embed server secrets, payment secrets or privileged credentials in the mobile bundle.
- Enforce authorization on every backend request; client-side route hiding is not access control.

Exact token lifetimes, refresh rotation, device/session policy, account recovery and OTP provider rules require the authentication/API design.

## 9. Device capabilities and permissions

### 9.1 Location

Location access must be requested only when the user reaches a feature that needs it and after explaining the purpose.

- Customer: location may support address selection, serviceability and delivery tracking features.
- Delivery Partner: location may support availability and active delivery workflows.
- Merchant: location should be requested only if a confirmed merchant workflow requires it.

Do not request continuous/background location by default. Background location, if required for a defined delivery workflow, needs a separate privacy, platform-policy and battery-impact review. The backend must not trust client coordinates as proof of delivery or as the sole source of financial calculations.

### 9.2 Camera and media

Use camera/gallery access for documented workflows such as merchant documents, product/store media, support evidence or clothing-return evidence.

- Request permission at the point of use.
- Support denial and limited access.
- Validate file type and size before upload where practical.
- Upload through an authenticated backend-controlled or time-limited upload flow.
- Do not trust filenames, MIME types or client metadata as security validation.
- Show upload progress, retry and failure states.
- Avoid retaining unnecessary local copies of sensitive documents.

### 9.3 Maps and navigation

The Delivery Partner App may hand off navigation to an approved map/navigation provider. The backend remains authoritative for serviceability, route-distance calculations used for business rules, delivery fees and partner earnings.

Provider selection, map licensing, routing APIs and exact location update frequency remain unresolved for the integration design.

### 9.4 Platform permissions

Maintain a permission inventory per app. Request only permissions required by that app's confirmed features. Provide a graceful fallback when permission is denied or the capability is unavailable.

## 10. Network resilience and application lifecycle

All three apps must expect unstable mobile connectivity, process termination and app backgrounding.

Required client behaviour:

- Show explicit loading, refreshing, empty, offline, error and retry states.
- Cancel obsolete requests when screens or contexts change.
- Prevent duplicate taps while a mutation is in progress, while still relying on backend idempotency.
- Preserve safe user input where possible.
- Refresh authoritative data when returning to foreground.
- Reconnect real-time channels and resynchronize state.
- Handle expired sessions without losing safe user work.
- Avoid showing stale data as current for time-sensitive stock, order or assignment decisions.

Do not promise full offline operation unless a workflow is explicitly designed for it. Order placement, payment confirmation, merchant order transitions and delivery completion must be confirmed by the backend.

## 11. Security and privacy architecture

Mobile security is layered; the app is an untrusted client.

- TLS for all network communication.
- Backend authorization and ownership checks for every protected resource.
- Secure storage for credentials.
- No secrets embedded in app configuration or source bundles.
- Minimize personal, location and document data stored on-device.
- Avoid sensitive information in logs, analytics, crash reports and push payloads.
- Validate deep links and notification destinations against current authenticated access.
- Apply rate limits and abuse controls on the backend.
- Ensure merchant outlet isolation and delivery assignment isolation.
- Clear sensitive cached data on logout or account/context changes.
- Keep dependencies updated and review native packages before adoption.

Obfuscation, root/jailbreak detection and client-side checks may be supplementary signals but must never replace backend authorization.

Privacy notices, consent wording, retention periods and regulatory controls require separate legal/compliance validation.

## 12. Performance and reliability

Architecture should support:

- Feature-level code organization and lazy loading where useful.
- Efficient list rendering and pagination for catalogues, order histories and operational lists.
- Image resizing, caching and appropriate media formats.
- Query caching with deliberate stale-time and invalidation rules.
- Avoiding unnecessary global state and rerenders.
- Network request cancellation and deduplication.
- Monitoring of crashes, failed requests and critical workflow failures.
- Release-stage validation on representative Android and iOS devices.

Do not optimize by keeping stale inventory or order state indefinitely. Correctness takes priority over displaying potentially misleading cached data.

Quantitative performance targets, supported OS versions and expected concurrency must be defined in the NFR design.

## 13. Testing architecture

**Recommended test layers:**

1. Unit tests for pure utilities, validators, state transitions and feature logic.
2. Component tests for forms, loading/error states and important UI behaviour.
3. API/client tests for request construction, response parsing, session expiry and retry rules.
4. Integration tests for critical app workflows against a controlled backend/test environment.
5. End-to-end tests for the highest-risk user journeys.
6. Release smoke tests for each app and platform.

Priority end-to-end journeys should include:

- Customer guest browse → cart → OTP authentication → checkout → order status.
- Merchant approval → outlet selection → product/availability operations → order handling.
- Delivery partner approval → online availability → assignment → pickup → delivery completion.
- Cross-app order status consistency.
- Permission denial, network interruption, retry and app restart.
- Logout, expired session and unauthorized resource access.

The exact testing tools and automation coverage should be validated against the repository and CI environment.

## 14. Build, environment and release architecture

**Recommended:** Maintain distinct development, staging and production configurations.

Each app should have controlled environment-specific values such as API base URL, app identifier/scheme, push configuration and monitoring environment. Never ship production secrets in the client.

Use a repeatable CI pipeline to:

- Install locked dependencies.
- Run formatting/lint and TypeScript checks.
- Run unit/component tests.
- Build each affected application.
- Produce signed release artifacts through a controlled process.
- Distribute internal builds for testing.
- Promote approved builds to production.

EAS Build/Submit/Update is a recommended candidate given Expo. OTA updates must be limited to compatible JavaScript/assets and native runtime versions. Native dependency or permission changes require a new binary. Use staged rollout and a rollback/disable strategy for releases.

Signing credentials and production secrets must be managed outside source control.

## 15. Shared package boundaries

| Package | Responsibility | Boundary |
| --- | --- | --- |
| `api-client` | Typed transport, auth integration, common response/error parsing | No UI or business-rule authority |
| `api-contracts` | Generated/shared API types and schemas | Must reflect backend contract |
| `ui-mobile` / `ui-web` | Platform-appropriate reusable accessible UI primitives | Keep native and web components separate; no role-specific authorization |
| `design-tokens` | Colours, spacing, typography and shared visual tokens | Apps may compose their own patterns |
| `validation` | Reusable client-side input validation schemas | Backend validation remains authoritative |
| `config` | Typed app/environment configuration helpers | No embedded secrets |
| `utilities` | Small stable cross-app utilities | Avoid becoming a miscellaneous dumping ground |

Do not share app-specific business workflows merely because screens look similar. For example, customer order tracking, merchant order processing and partner delivery execution are different workflows even if they display the same order identifier.

## 16. Cross-application authority and consistency

| Business area | Mobile client responsibility | Backend authority |
| --- | --- | --- |
| Product and outlet availability | Display and refresh | Product availability and stock |
| Cart | Capture customer intent and display cart | Authenticated cart and checkout validation |
| Pricing and charges | Display quoted amounts | Price, fees, commission and calculation rules |
| Order | Display current state and submit permitted actions | Creation, lifecycle and valid transitions |
| Merchant access | Display allowed merchant/outlet context | Account status, role and outlet ownership |
| Delivery assignment | Display offers and active assignment | Eligibility, search, assignment and active-delivery limit |
| Delivery completion | Capture required user action/evidence | Verification and completion state |
| Payment | Initiate supported flow and display result | Payment state, verification and reconciliation |
| Refund/return | Submit permitted request and show status | Eligibility, approval, responsibility and financial record |
| Settlement/earnings | Display statements | Calculation, adjustment and payout records |
| Support | Create and display conversations | Ticket ownership, status and audit history |

The mobile apps must never independently calculate authoritative financial balances, decide refund responsibility, assign delivery partners or bypass order state transitions.

## 17. Architecture decisions register

| ID | Decision | Status | Notes |
| --- | --- | --- | --- |
| MAD-001 | Three separate mobile applications for Customer, Merchant and Delivery Partner | Confirmed | Part of the four-app Lahm platform |
| MAD-002 | React Native with Expo | Confirmed | User's current stack |
| MAD-003 | TypeScript | Confirmed project direction | Apply strict typing; avoid `any` |
| MAD-004 | NestJS backend | Confirmed | Shared backend integration |
| MAD-005 | PostgreSQL with TypeORM | Confirmed | Database design is a later deliverable |
| MAD-006 | TanStack Query for server state | Confirmed | Avoid duplicating server state |
| MAD-007 | Zustand for client/UI state | Confirmed | Keep usage narrow |
| MAD-008 | TypeScript monorepo with independent Expo apps and governed shared packages | Recommended | Confirm after repository/tooling review |
| MAD-009 | Feature-oriented modular client architecture | Recommended | Avoid unnecessary abstraction |
| MAD-010 | Expo Router | Recommended | Validate compatibility and current navigation needs |
| MAD-011 | OpenAPI-based typed API client | Recommended | Finalize during API design |
| MAD-012 | Authenticated WebSockets plus REST resynchronization | Recommended | REST remains source of truth |
| MAD-013 | Backend-managed push notification abstraction | Recommended | Provider and event catalogue remain open |
| MAD-014 | SecureStore for credentials | Recommended | Confirm exact session/token design with backend |
| MAD-015 | EAS build/release tooling | Recommended | Confirm CI, signing and release needs |
| MAD-016 | Existing Customer App codebase is not used to constrain this first design baseline | Confirmed working approach | Assess later and revise architecture |

## 18. Unresolved decisions and follow-up design inputs

These do not prevent establishing the mobile architecture baseline, but must be resolved in the relevant later design or implementation stage.

### Architecture/tooling decisions

1. Confirm monorepo tooling and package manager after reviewing the repository.
2. Confirm Expo SDK, React Native and library versions as a compatible set.
3. Confirm navigation library and route conventions.
4. Confirm NativeWind compatibility with the selected Expo SDK and define design-token/component conventions.
5. Confirm API client generation and runtime validation approach.
6. Select push provider and decide whether to use Expo Push Service or direct FCM/APNs integration.
7. Select crash reporting, analytics and monitoring providers.
8. Confirm supported Android/iOS versions and device requirements.

### Backend/API-dependent decisions

1. Final access-token, refresh-token/session and device-session policy.
2. WebSocket authentication, event catalogue, reconnect and replay/resynchronization contract.
3. Exact upload mechanism, file limits, document storage and signed URL lifecycle.
4. Exact OTP provider integration and account-recovery flow; OTP expiry and resend/attempt limits are already defined by the requirements baseline.
5. API versioning and compatibility policy.
6. Supported payment flow and client interaction. The source documents conflict on the UPI collection arrangement: the SRS records partner-owned UPI account/QR collection as a provisional proposal, while an earlier product discussion records a Lahm-provided QR. Neither model is approved for production activation until qualified Indian legal/accounting advisers and the relevant bank/payment provider validate it. Keep the mobile UI and integration contract provider-neutral until that decision is approved; do not hard-code or activate either QR model.

### Business, privacy and operational inputs

1. Exact initial Chennai service zones and address/serviceability experience.
2. Delivery partner location permission scope and whether any background location capability is genuinely required.
3. Location update frequency and battery/network expectations.
4. Notification event catalogue and user preferences.
5. Exact support evidence upload rules.
6. Privacy notice, consent, data retention and regulatory review.

## 19. Risks and mitigations

| Risk | Impact | Architectural mitigation |
| --- | --- | --- |
| Business logic duplicated in mobile apps | Inconsistent prices, statuses or financial outcomes | Keep authoritative rules in NestJS; clients render server decisions |
| Merchant outlet context leaks across screens/cache | Cross-outlet data exposure or incorrect operations | Backend scope enforcement plus outlet-aware query keys and cache invalidation |
| WebSocket event missed or duplicated | Stale order/delivery screen | Treat events as refresh signals; resync from REST |
| Retry creates duplicate business action | Duplicate order or financial operation | Idempotency contract and server-side deduplication |
| Excessive offline assumptions | Conflicting or false business state | Restrict offline capability to safe reads/drafts; require server confirmation |
| Background location over-collection | Privacy, battery and platform-policy risk | Request only when justified; document purpose and limits |
| Shared package becomes tightly coupled | Changes break all apps | Small stable packages, explicit ownership and cross-app CI |
| Uncontrolled OTA update | Runtime incompatibility | Runtime-version compatibility, staged rollout and rollback |
| Design does not match existing Customer App | Rework during implementation | Perform codebase assessment later and update this architecture deliberately |

## 20. Requirements coverage and traceability approach

The final architecture review must map each core function in the requirements to:

- The owning mobile application.
- The mobile feature/module.
- The backend capability it depends on.
- The relevant shared mobile package or device capability.
- The later API and database design references.
- Any unresolved requirement affecting implementation.

The detailed function-to-module matrix will be maintained alongside the API and database design work so that endpoint and entity decisions can be traced back to actual app workflows. No core function should be silently omitted.

## 21. What this document does not finalize

This is the mobile client architecture, not the complete platform technical design. It does not finalize:

- PostgreSQL schema, ERD, constraints or migrations.
- Detailed backend module architecture or deployment topology.
- Individual REST endpoint paths and payloads.
- Complete WebSocket event schemas.
- Final UI screen designs or visual prototypes.
- Exact payment provider, OTP provider, map provider or notification vendor.
- Quantitative NFR targets.
- Existing Customer App reuse/refactor decisions.

These are separate design deliverables and will be completed in sequence.

## 22. Review and approval checklist

- [ ]  Three mobile applications and their responsibilities are correctly represented.
- [ ]  Shared packages do not blur role-specific boundaries.
- [ ]  The monorepo recommendation is accepted or revised.
- [ ]  Navigation, state and API communication recommendations are reviewed.
- [ ]  Authentication and outlet/partner access boundaries are covered.
- [ ]  Location, camera, notifications and other device capabilities are justified.
- [ ]  Weak-network, retry, duplicate-action and recovery behaviour is covered.
- [ ]  Security, performance, testing and release architecture is adequate.
- [ ]  Open questions are assigned to the correct later design stage.
- [ ]  Existing Customer App codebase assessment is scheduled after this baseline.

**Next design deliverable:** Lahm Database Design — PostgreSQL data model, entity inventory, ERDs, constraints, indexes, transactions and data lifecycle, aligned with the approved platform requirements and this architecture.