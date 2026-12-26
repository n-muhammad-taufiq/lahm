# Lahm Customer App — Issue Details & Resolution Screen (`CUS-SUPPORT-002`) Implementation Plan

> **Planning-Only Deliverable:** No application source files or Stitch designs were modified during this analysis.
> **Scope:** Customer App (`frontend/apps/customer`) — Support Ticket Details & Resolution Screen (`CUS-SUPPORT-002`) at pushed route `src/app/support/[ticketId].tsx`, plus navigation wiring from `SupportOrderHelpScreen` (`CUS-SUPPORT-001`) and `ReportIssueScreen` (`CUS-ISSUE-001`).

---

## Plain-English Overview (For Product Owner)

When a customer taps any support ticket in **Support & Help** (such as `#SUP-2041`) or taps **Track request status** after reporting an issue, they open **Issue Details & Resolution**:

1. **Header (`Issue #SUP-2041`):** Back arrow, monospace ticket code, linked order/category subtitle, and color-coded status badge (`Open`, `In Progress`, `Waiting for User`, `Resolved`, or `Closed`).
2. **Resolution Confirmation Card (Only when `Resolved`):** Because Lahm Admin cannot force-close a ticket without customer agreement, a highlighted teal-bordered card explains *"Support marked this issue as resolved. This issue remains open until you confirm it has been resolved."* and gives two authoritative actions:
   - **Confirm resolved:** Permanently closes the ticket (`Closed` — cannot be reopened afterward per SRS).
   - **Reopen issue:** Prompts the customer to enter a required explanation (`SRS: reason required when reopening`) and moves the ticket back to `Open` so Support can investigate further.
3. **Submitted Details Card:** Shows the linked outlet, item/order context with a **View order** link (`/orders/[orderId]`), original description, and signed-URL photo evidence thumbnail(s) if attached.
4. **Updates & Responses + Follow-Up Note Box:** Shows chronological updates between **You** and **Lahm Support**, plus a follow-up reply input & **Send** button (hidden automatically once the ticket reaches terminal `Closed` status).
5. **Need Clarification? Direct Contact:** Shows **Call support** and **Email support** buttons (reading configured support contact details rather than hardcoding placeholders) with the ticket reference code ready to quote.

All 5 Stitch preview states (`Resolved`, `Open`, `In Progress`, `Waiting for User`, `Closed`) are driven strictly by backend ticket status — Stitch's bottom `"Preview ticket status"` chip bar is excluded from production.

---

## Product-Owner Architecture Summary

| Decision Area | Planned Design | Why It Matters |
| :--- | :--- | :--- |
| **Dedicated Route (`/support/[ticketId]`)** | Mounts `src/app/support/[ticketId].tsx` registered in `app/_layout.tsx`, wiring `SupportOrderHelpScreen.handleOpenTicket` and `ReportIssueScreen.handleTrackSubmitted`. | Replaces the interim `"Full conversation messages will open once Support Ticket Details is implemented"` guard banner in `SupportOrderHelpScreen.tsx`. |
| **Reuses `support.service.ts` & `supportQueryKeys`** | Extends existing Bearer-token-wired `supportApiClient` (`tokenStorage.service.ts`) with ticket detail, message post, `confirm-resolution`, and `reopen` APIs. | Zero duplicate HTTP clients; mutations automatically invalidate both ticket detail and `supportQueryKeys.tickets()` list cache. |
| **Mandatory Reopen Reason Prompt** | Overrides Stitch's one-click JS mock by opening a validated `ReopenTicketModal` requiring an explanation before calling `POST .../reopen`. | Enforces mandatory SRS rule (`CUS-F08 / Support`: reopening a Resolved ticket requires a reason). |
| **Authoritative Terminal Lock & Draft Preservation** | `Closed` hides follow-up reply box permanently; network/server failures preserve reply drafts and reopen text; all write actions include `Idempotency-Key`. | Prevents lost user messages on bad connections and duplicate resolution/message submissions. |
| **Config-Driven Support Contact** | Reads `Call support` / `Email support` targets from backend ticket payload or `EXPO_PUBLIC_SUPPORT_PHONE` / `EXPO_PUBLIC_SUPPORT_EMAIL` instead of hardcoding `tel:+914440001234` / `support@lahm.in`. | Eliminates hardcoded contact details (`AGENTS.md §16`) while supporting `tel:` and pre-filled `mailto:`. |

---

## Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    SupportHub["Support & Help\n(/support | CUS-SUPPORT-001)"] -->|"router.push /support/[ticketId]"| Detail["Issue Details Screen\n(/support/[ticketId] | CUS-SUPPORT-002)"]
    Report["Report Order Issue\n(/support/report)"] -->|"Track request status"| Detail
    Detail --> Hook["useIssueDetail(ticketId)\n(Detail + Messages + Mutations)"]
    Hook --> Service["support.service.ts\n(Token-Wired @lahm/api)"]
    Service -->|"GET .../tickets/{id} & /messages"| API["Lahm Backend"]
    Service -->|"POST .../confirm-resolution\nPOST .../reopen {reason}\nPOST .../messages"| API
    Detail -->|"View order"| OrderDetail["Order Details\n(/orders/[orderId])"]
    Detail -->|"Call / Email"| NativeContact["Linking (tel: / mailto:)"]
```

## Ticket Resolution Lifecycle Diagram

```mermaid
stateDiagram-v2
    [*] --> Loading: Open /support/[ticketId]
    Loading --> ErrorState: 403/404/Network (Retry)
    Loading --> OpenOrInProgress: Open / In Progress (Status Banner + Reply Active)
    Loading --> WaitingForUser: Waiting for User (Response Needed + Reply Active)
    Loading --> Resolved: Resolved (Confirm Resolution Card + Reply Active)

    Resolved --> ConfirmCloseDialog: Tap Confirm resolved
    ConfirmCloseDialog --> Closed: POST .../confirm-resolution (Terminal)
    Resolved --> ReopenReasonModal: Tap Reopen issue
    ReopenReasonModal --> OpenOrInProgress: Validated Reason -> POST .../reopen
    Closed --> [*]: Reply Hidden, Permanently Closed
```

---

## 1. Scope & Objectives

Implement **Support Ticket Details & Resolution (`CUS-SUPPORT-002`)** in `frontend/apps/customer`:
- Add dynamic route `src/app/support/[ticketId].tsx` registered in `src/app/_layout.tsx`.
- Extend `src/features/support/` with ticket detail, message thread, reply sending (with optional photo attachment hook), confirm-resolution, and reason-required reopen flows.
- Wire `SupportOrderHelpScreen.tsx` and `ReportIssueScreen.tsx` cleanly into `/support/[ticketId]`.

---

## 2. Repository Findings

1. **Existing `features/support/` Architecture Ready to Extend:**
   - `support.service.ts` already initializes `supportApiClient`, `hasSupportAccessToken()`, `isSupportBackendConfigured()`, and is registered in `tokenStorage.service.ts` (`setSupportAccessTokenProvider`).
   - `useSupportHelp.ts` already exports `supportQueryKeys = { all: ['customer', 'support'] as const, tickets: () => ..., contextOrder: ..., ... }` — extend with `detail: (ticketId: string)` and `messages: (ticketId: string)`.
   - `SupportOrderHelpScreen.tsx` (lines 145–155) currently holds an interim notice (`showGuardedNotice`) waiting specifically for `CUS-SUPPORT-002`.
   - `ReportIssueScreen.tsx` (lines 137–139) routes `handleTrackSubmitted` back to `/support` waiting for `CUS-SUPPORT-002` / return detail.
2. **Existing Shared UI Components (`@lahm/ui`, `@lahm/tokens`):**
   - `LahmStatusPill`, `LahmButton`, `LahmBanner`, `LahmErrorState`, `LahmEmptyState`, `LahmInput`, `LahmText` (`headlineSm`, `titleMd`, `bodyMd`, `bodySm`, `labelSm`, `monoMd`, `tabularNums`), `useLahmTheme()`.
   - `evidenceUpload.service.ts` already implements the §8.2 signed image upload pipeline for `'support_attachment'`.

---

## 3. Stitch Project & Screen References

| Field | Value |
| :--- | :--- |
| **Stitch Project Name & ID** | `Lahm` (`6200892111371167617`) |
| **Stitch Screen Name** | `Lahm — Issue Details & Resolution` (`CUS-SUPPORT-002`) |
| **Canvas Size** | `390 × 884` (`MOBILE`, `DESIGN`) |
| **Local Design HTML Inspected** | `design_phase_outputs/ui_designs/customer/lahm_issue_details_resolution.html` (lines 1–433, full) |
| **Uploaded Screenshot Inspected** | `media_1798267986397_d0936812.png` |
| **Stitch MCP Status** | **Unavailable in current session (`server name StitchMCP not found`).** Visual structure, all 5 ticket statuses (`resolved`, `open`, `in-progress`, `waiting`, `closed`), and components were inspected directly from `lahm_issue_details_resolution.html` and your uploaded screenshot per Stitch MCP §6. |

---

## 4. Relevant Requirements & Conflicts

### Confirmed Business Rules
- **SRS Lines 2187–2225 & Database Design `support_tickets`:**
  - Admin moves a ticket to `Resolved`, but **Admin cannot directly close it** — only the originating customer confirms closure (`POST /customer/support/tickets/{ticketId}/confirm-resolution`).
  - **Closed is permanent** (`Closed` cannot be reopened under current requirements).
  - **Reopen requires a reason** (`POST /customer/support/tickets/{ticketId}/reopen`): ticket returns to **`Open`** status.
- **API Design §5.2 (`lines 275–278`):**
  - `GET/POST /customer/support/tickets/{ticketId}/messages`
  - `POST /customer/support/tickets/{ticketId}/confirm-resolution`
  - `POST /customer/support/tickets/{ticketId}/reopen`
- **SRS Line 1387:** Live real-time WebSocket chat is deferred; use standard REST message reading/sending + pull-to-refresh / manual refresh (not a live typing/socket chat engine).

### Conflicts & Resolutions

| # | Conflict / Gap | Resolution |
| :---: | :--- | :--- |
| **1** | **Instant Reopen Without Reason in Stitch JS vs Mandatory SRS Reason:** Stitch's prototype `#reopen-btn` immediately toggles state to `open` without asking why. | **Mandatory SRS Enforcement:** Tapping `Reopen issue` MUST open a validated `ReopenReasonModal` (min 5–10 chars explaining why the issue remains unresolved) before dispatching `POST .../reopen`. |
| **2** | **Single Read vs Messages Endpoint (`API §5.2`):** API Design lists `GET /customer/support/tickets/{ticketId}/messages`, while ticket metadata (`status`, `orderId`, `subject`, `description`, initial attachments) comes from ticket detail/list. | Support `GET /api/v1/customer/support/tickets/{ticketId}` for ticket header/details AND `GET /api/v1/customer/support/tickets/{ticketId}/messages` for updates/messages (gracefully reusing cached list item summary during load and supporting inline `messages` if backend embeds them in ticket detail). |
| **3** | **Hardcoded Support Phone & Email in Stitch (`tel:+914440001234`, `support@lahm.in`):** | Read phone & email from backend response (`supportContact`) or explicit app env config (`EXPO_PUBLIC_SUPPORT_PHONE` / `EXPO_PUBLIC_SUPPORT_EMAIL`); omit/disable any unconfigured channel rather than hardcoding unverified strings. |
| **4** | **Clothing Return `#RET-*` vs Support Ticket `#SUP-*`:** If `SupportOrderHelpScreen` lists only `support_tickets`, `CUS-SUPPORT-002` opens `#SUP-*` cleanly (`CUS-RETURN-002` handles dedicated `#RET-*` collection tracking). | Document clearly that `CUS-SUPPORT-002` handles `support_tickets` (`GET/POST /customer/support/tickets/{ticketId}...`), while guarding cleanly if a return ID is passed. |
| **5** | **Prototype `"Preview ticket status"` Chip Bar & Hardcoded Fixtures:** Stitch HTML includes bottom status chips & `#SUP-2041` / `#LHM-4821` / `a***@okicici`. | **Mandatory Exclusion:** Never render preview chips or hardcoded fixtures. |

---

## 5. Screen Structure

1. **Sticky Header (`IssueDetailHeader`):**
   - `colors.surface`, bottom hairline `colors.outlineVariant`, horizontal padding `16px`, vertical padding `10px`.
   - `44×44` circular back button (`colors.surfaceContainerLow`, `arrow-back`) + Title `Issue ` (`headlineSm`) + `{ticketNumber}` (`monoMd` `tabularNums`) + subtitle (`"{orderRef ? `Order ${orderRef} • ` : ''}{categoryLabel}"`, `bodySm`).
   - Right: `<LahmStatusPill />` (`Resolved` -> `success`/`primary`, `Open` -> `info`, `In Progress` -> `info`, `Waiting for User` -> `warning`, `Closed` -> `neutral`).
2. **Scrollable Body (`KeyboardAvoidingView` + `ScrollView` with `RefreshControl`, `padding: 16`, `gap: 20`):**
   - **Action / Error / Offline Banners:** Conditional `LahmBanner` for offline mode (`"You're offline. Reconnect to reply or update status."`), network/mutation failures, or confirmation notices.
   - **Section A1 — `Confirm resolution` Card (`ConfirmResolutionCard`, shown ONLY when `status === 'resolved'`):**
     - `surfaceContainerLow`, `borderWidth: 1` `colors.primary`, `radii.md`, `padding: 16`, `gap: 12`.
     - `checkmark-circle-outline` (`22px`, `primaryHover`/`primary`) + `"Confirm resolution"` (`titleMd`) + `"Support marked this issue as resolved. This issue remains open until you confirm it has been resolved."` (`bodySm`, `onSurfaceVariant`).
     - 2-column button grid: **`Confirm resolved`** (`LahmButton variant="primary"`, confirms permanent closure via Alert or direct confirm + `POST .../confirm-resolution`) and **`Reopen issue`** (`LahmButton variant="secondary"`, opens `ReopenReasonModal`).
   - **Section A2 — Status Info Banner (`TicketStatusBanner`, shown when `status !== 'resolved'`):**
     - `surfaceContainerLow`, `borderWidth: 1` `colors.outlineVariant`, `radii.md`, `padding: 14`, icon + status title + explanation matching Stitch's `open`, `in_progress`, `waiting_for_user`, and `closed` variants.
   - **Section B — `Submitted details` Card (`SubmittedIssueCard`):**
     - `surfaceContainerLow`, `radii.md`, `padding: 14`, `gap: 12`.
     - Conditional linked order header (shown ONLY when ticket has linked order/outlet): `{outletName}` (`labelSm`), optional item/total context (`bodySm`), right **`View order`** link (`router.push({ pathname: '/orders/[orderId]', params: { orderId } })`).
     - Original issue description / subject (`bodyMd`, `onSurface`).
     - Conditional attachments block (shown ONLY when `attachments.length > 0`): `64×64` `expo-image` thumbnail(s) (with tap-to-preview or clean multi-thumb row), `"Photo evidence attached"` + `"Submitted {formattedDate}"`.
   - **Section C — `Updates & responses` (`TicketMessageThread`):**
     - Heading `"Updates & responses"` (`titleMd`).
     - Message cards (`gap: 10`):
       - Customer (`senderType === 'customer'`): `surfaceContainerLow`, `radii.md`, `padding: 12`, left `"You"` (`labelSm`, `onSurface`), right timestamp (`bodySm` `tabularNums`), body (`bodySm` `onSurfaceVariant`).
       - Support/Admin (`senderType !== 'customer'`): `surface` + `outlineVariant` 1px border, `radii.md`, `padding: 12`, left `"Lahm Support"` (`labelSm`, `primaryHover`/`primary`), right timestamp, body (`bodySm`, `onSurface`), plus optional message attachments if returned.
     - **Reply Input Bar (`TicketReplyBar`, hidden when `status === 'closed'`):**
       - Flex row (`gap: 8`): `<LahmInput placeholder="Add a follow-up note or message..." ... />` + optional attachment button + `<LahmButton variant="secondary" label="Send" loading={isSendingMessage} />`.
       - Preserves typed text cleanly if send fails or user is offline (`AGENTS.md §12`).
   - **Section D — `Need clarification?` Support Contact Card (`SupportContactCard`):**
     - `surfaceContainerLow`, `radii.md`, `padding: 14`, `gap: 8`.
     - `"Need clarification?"` (`titleMd`), `"Contact Lahm Support by phone or email with your reference {ticketNumber}."` (`bodySm` with `monoMd` code), and 2-column `Call support` (`tel:`) + `Email support` (`mailto:?subject=...`) buttons rendered when support contact config/payload values are available.

---

## 6. Component Architecture & File Plan

| File Path | Action | Responsibility |
| :--- | :--- | :--- |
| `frontend/apps/customer/src/features/support/types/issueDetail.types.ts` | Create | Strict TS models: `SupportTicketDetail`, `SupportMessageItem`, `SupportAttachment`, `SupportContactInfo`, `ConfirmResolutionPayload`, `ReopenTicketPayload`, status banner config table. |
| `frontend/apps/customer/src/features/support/services/support.service.ts` | Modify | Reuse `supportApiClient`: add `fetchSupportTicketDetail(ticketId)`, `fetchSupportTicketMessages(ticketId)`, `sendSupportTicketMessage(ticketId, payload, idempotencyKey)`, `confirmTicketResolution(ticketId, idempotencyKey)`, and `reopenSupportTicket(ticketId, reason, idempotencyKey)`. |
| `frontend/apps/customer/src/features/support/hooks/useSupportHelp.ts` | Modify | Extend `supportQueryKeys` with `detail: (ticketId: string)` and `messages: (ticketId: string)`. |
| `frontend/apps/customer/src/features/support/hooks/useIssueDetail.ts` | Create | Coordinates detail + messages queries, pull-to-refresh, idempotent `sendMessage`, `confirmResolved`, `reopenIssue(reason)`, draft preservation, cache invalidation (`detail`, `messages`, `tickets`), `401` cleanup, and safe `tel:`/`mailto:` linking. |
| `frontend/apps/customer/src/features/support/components/IssueDetailHeader.tsx` | Create | Sticky header with Back arrow, `Issue #ref` (`monoMd`), order/category subtitle, and `LahmStatusPill`. |
| `frontend/apps/customer/src/features/support/components/ConfirmResolutionCard.tsx` | Create | Highlighted `Resolved` confirmation card (`Confirm resolved` & `Reopen issue`) + `ReopenReasonModal` enforcing mandatory reopen reason. |
| `frontend/apps/customer/src/features/support/components/SubmittedIssueCard.tsx` | Create | Contextual order link (`View order`), original description, and signed-URL photo evidence previews. |
| `frontend/apps/customer/src/features/support/components/TicketMessageThread.tsx` | Create | Chronological `You` vs `Lahm Support` message cards + non-closed follow-up reply composer. |
| `frontend/apps/customer/src/features/support/components/SupportContactCard.tsx` | Create | Configured `Call support` & `Email support` card with ticket reference. |
| `frontend/apps/customer/src/features/support/screens/IssueDetailScreen.tsx` | Create | Top-level screen with Guest gate, Loading, `403`/`404`/Error (`LahmErrorState`), Offline banner, and Light/Dark KeyboardAvoiding scroll layout. |
| `frontend/apps/customer/src/app/support/[ticketId].tsx` | Create | Dynamic Expo Router screen passing `ticketId` to `<IssueDetailScreen />`. |
| `frontend/apps/customer/src/app/_layout.tsx` | Modify | Register `<Stack.Screen name="support/[ticketId]" />`. |
| `frontend/apps/customer/src/features/support/screens/SupportOrderHelpScreen.tsx` | Modify | Update `handleOpenTicket` to `router.push({ pathname: '/support/[ticketId]', params: { ticketId: ticket.id } })` (preserving guard notice only if ticket isn't a support ticket). |
| `frontend/apps/customer/src/features/support/screens/ReportIssueScreen.tsx` | Modify | Update `handleTrackSubmitted` to navigate directly to `/support/[ticketId]` when a `ticketId` is returned, else `/support`. |

---

## 7. Design-System Specifications

- Semantic tokens via `useLahmTheme()`: `surface`, `surfaceContainerLow`, `surfaceContainer`, `outlineVariant`, `primary`, `primaryHover`, `onPrimary`, `info`, `warning`, `error`, `onSurface`, `onSurfaceVariant`.
- Typography: `headlineSm` (`Issue #...`), `titleMd` (section headers & card headings), `labelSm` (`Resolved` pill, buttons, author labels), `bodyMd`/`bodySm` (descriptions, messages, timestamps with `tabularNums`), `monoMd` (`FiraCode_500Medium` + `tabularNums` for `#SUP-*` & `#LHM-*`).
- Full Light & Dark Botanical theme support.

---

## 8. Backend & Data Integration Contracts

| Operation | Endpoint & Method | Contract & Rules |
| :--- | :--- | :--- |
| **Read Ticket Detail** | `GET /api/v1/customer/support/tickets/{ticketId}` | Bearer JWT (`customer_id` / `created_by_user_id` ownership). Returns ticket metadata, subject, description, `attachments` (signed download URLs), optional `orderId` / `orderNumber` / `outletName`, `status`, and optional `supportContact`. |
| **Read Messages** | `GET /api/v1/customer/support/tickets/{ticketId}/messages` | Bearer JWT. Chronological messages (`id`, `senderType`, `senderName`, `message`, `attachments?`, `createdAt`). |
| **Send Message** | `POST /api/v1/customer/support/tickets/{ticketId}/messages` | Bearer JWT + `Idempotency-Key`. Body: `{ message, attachmentAssetIds? }`. Backend rejects on `Closed` tickets (`409` / `400`). |
| **Confirm Resolution** | `POST /api/v1/customer/support/tickets/{ticketId}/confirm-resolution` | Bearer JWT + `Idempotency-Key`. Transitions `resolved -> closed` permanently (`409` if status changed). |
| **Reopen Ticket** | `POST /api/v1/customer/support/tickets/{ticketId}/reopen` | Bearer JWT + `Idempotency-Key`. Body: `{ reason }` (required per SRS). Transitions `resolved -> open`. |

---

## 9. Interaction & Navigation Specifications

- **Confirm resolved:** Prompts concise confirmation (`"Confirm this issue is resolved? Closed requests cannot be reopened."`) -> calls `confirmResolution` -> invalidates `detail`, `messages`, and `tickets` list cache.
- **Reopen issue:** Opens `ReopenReasonModal` -> validates non-empty reason (`>= 5` chars) -> calls `reopenTicket(reason)` -> transitions status to `Open` and shows status info banner.
- **Send follow-up note:** Disabled if empty or sending; checks `isOffline` first; uses `Idempotency-Key`; clears draft ONLY on `201` success (preserves draft on error!).
- **`View order`:** Navigates directly to `/orders/[orderId]` (`CUS-ORDER-002`).
- **`Call support` / `Email support`:** Opens `tel:` / `mailto:` cleanly via `Linking` with safe error banner if device has no handler.

---

## 10. Application States

- **Guest / `401`:** Redirect/prompt to `/auth/phone?context=account`; clear stale tokens on `401`.
- **Loading:** Calm centered indicator while loading uncached ticket details.
- **`403` / `404` / Load Error:** `LahmErrorState` with Back to Support / Retry.
- **All 5 Ticket Statuses (`open`, `in_progress`, `waiting_for_user`, `resolved`, `closed`):** Rendered strictly from authoritative server status.
- **`409` State Transition Race:** If Admin/status changed concurrently, show informative notice and immediately refetch ticket + messages.
- **Offline:** Warning `LahmBanner`; disables mutations cleanly with clear message while preserving drafts & loaded messages.

---

## 11. Accessibility & Performance

- `accessibilityRole="header"` on `Issue #ref` and section headings (`Confirm resolution`, `Submitted details`, `Updates & responses`, `Need clarification?`).
- `accessibilityLiveRegion="polite"` on resolution confirmation panel, status info banner, and mutation errors.
- Minimum `44–48dp` targets on Back, Confirm resolved, Reopen issue, View order, Send, Call support, Email support.
- `tabularNums` on all ticket codes, order codes, amounts, and message timestamps.

---

## 12. Implementation Sequence

1. **Batch 1 — Types, `support.service.ts` Extensions & Query Keys:** Create `issueDetail.types.ts`, extend `support.service.ts` (ticket detail, messages, confirm-resolution, reopen), and add `detail`/`messages` keys in `useSupportHelp.ts`.
2. **Batch 2 — `useIssueDetail` Hook:** Build queries, pull-to-refresh, idempotent mutations (`sendMessage`, `confirmResolved`, `reopenIssue`), draft preservation, `409` race handling, and `Linking` helpers.
3. **Batch 3 — Issue Detail UI Components:** Build `IssueDetailHeader`, `ConfirmResolutionCard` (incl. `ReopenReasonModal`), `SubmittedIssueCard`, `TicketMessageThread`, and `SupportContactCard`.
4. **Batch 4 — Screen, Route Registration & Entry Wiring:** Build `IssueDetailScreen.tsx` & `app/support/[ticketId].tsx`, register in `app/_layout.tsx`, wire `SupportOrderHelpScreen.tsx` + `ReportIssueScreen.tsx`, and run `tsc --noEmit` + ESLint + Light/Dark Stitch comparison.

---

## 13. Testing Strategy

1. **Unit & Hook Tests:** `confirm-resolution` moves `resolved -> closed` and hides reply composer; `reopen` validates non-empty reason and moves `resolved -> open`; `sendMessage` preserves draft on error/offline; `409` race refetches state cleanly; `closed` hides reply box & confirm panel.
2. **Validation Commands:** `npx tsc --noEmit` and ESLint inside `frontend/apps/customer`.

---

## 14. Acceptance Criteria

1. `/support/[ticketId]` renders Header, conditional `Confirm resolution` card (`resolved` only), status banner (all other 4 statuses), `Submitted details` (`View order` + signed evidence thumbnails), `Updates & responses` + reply bar (hidden on `closed`), and `Need clarification?` in Light & Dark themes.
2. Zero prototype `"Preview ticket status"` chips and zero hardcoded `#SUP-2041` / `#LHM-4821` / `a***@okicici` fixtures exist in code.
3. Reopening a `Resolved` ticket requires a reason per SRS; confirming closure marks `Closed` permanently.
4. `SupportOrderHelpScreen` and `ReportIssueScreen` navigate cleanly into `/support/[ticketId]`.
5. TypeScript (`tsc --noEmit`) and ESLint pass with zero errors and zero `any`.

---

## 15. Risks & Unresolved Questions

1. **Backend Support Detail & Contact Endpoints:** `GET /customer/support/tickets/{ticketId}`, `/messages`, `/confirm-resolution`, and `/reopen` must be implemented on NestJS (`backend/src/` is still a starter skeleton).
2. **Support Phone & Email Source:** Confirm whether `supportContact` comes from backend config/ticket response or env variables (`EXPO_PUBLIC_SUPPORT_PHONE`, `EXPO_PUBLIC_SUPPORT_EMAIL`).
3. **Follow-Up Attachment Option Inside Ticket Thread:** Screen Inventory `CUS-SUPPORT-002` mentions *"Read/send messages and attachments"*; Stitch's reply bar shows a single text input + `Send`. Confirm keeping Stitch's clean text reply bar initially or adding an optional attachment icon next to the input.

---

## 16. Dependencies Requiring Approval

1. **Support Contact Configuration Source:** Confirm backend payload field vs `EXPO_PUBLIC_SUPPORT_PHONE` / `EXPO_PUBLIC_SUPPORT_EMAIL` rather than hardcoding placeholder phone/email values.
2. **Optional Follow-Up Photo Attachment Icon in Reply Bar:** Confirm whether to add an optional photo attachment button (reusing `evidenceUpload.service.ts`) beside the reply input per Screen Inventory `CUS-SUPPORT-002`, or keep Stitch's clean text-only reply box initially.
