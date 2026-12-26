# Execution Agent Prompt — Lahm Customer App: Issue Details & Resolution Screen (`CUS-SUPPORT-002`)

You are the **UI Execution Agent** for **Project Lahm**. Implement the **Issue Details & Resolution Screen (`CUS-SUPPORT-002`)** in `frontend/apps/customer` at dynamic route `src/app/support/[ticketId].tsx` (`/support/[ticketId]`), and wire entry navigation from `SupportOrderHelpScreen.tsx` and `ReportIssueScreen.tsx`, strictly following:
- `docs/implementation/customer/ISSUE_DETAILS_IMPLEMENTATION_PLAN.md`
- `design_phase_outputs/ui_designs/customer/lahm_issue_details_resolution.html`
- `AGENTS.md`, `@lahm/tokens`, and `@lahm/ui`

---

## Mandatory Design & SRS Rules

1. **Stitch & MCP Check:**
   - Project: `Lahm` (`6200892111371167617`) | Screen: `Lahm — Issue Details & Resolution` (`CUS-SUPPORT-002`)
   - Check Stitch MCP once if mounted; otherwise inspect `design_phase_outputs/ui_designs/customer/lahm_issue_details_resolution.html` without modifying Stitch.
2. **NO Prototype Switcher & NO Hardcoded Records:**
   - **DO NOT** render Stitch's bottom `"Preview ticket status"` (`Resolved (Confirm) | Open | In Progress | Waiting for User | Closed`) chip bar.
   - Never hardcode `#SUP-2041`, `#LHM-4821`, `a***@okicici`, sample messages, or unverified `tel:+914440001234` / `support@lahm.in` placeholders.
3. **Mandatory SRS Ticket Lifecycle Rules:**
   - **`Resolved` Customer Confirmation:** Show `Confirm resolution` card ONLY when `status === 'resolved'`. `Confirm resolved` confirms permanent closure (`POST /api/v1/customer/support/tickets/{ticketId}/confirm-resolution`) — Closed tickets are terminal and cannot be reopened.
   - **Mandatory Reopen Reason (Overrides Stitch Prototype Mock):** Tapping `Reopen issue` MUST open a validated `ReopenReasonModal` requiring a non-empty explanation (`>= 5` chars) before calling `POST /api/v1/customer/support/tickets/{ticketId}/reopen` (`{ reason }`) to return the ticket to `open`.
   - **Terminal Reply Lock:** Hide the follow-up reply input bar cleanly when `status === 'closed'`. Preserve draft message text on send errors or offline state.
   - **Config-Driven Support Contact:** Read support phone/email from backend ticket payload or `EXPO_PUBLIC_SUPPORT_PHONE` / `EXPO_PUBLIC_SUPPORT_EMAIL`; hide or disable unconfigured channels rather than hardcoding placeholders.
4. **Reuse `support.service.ts` & `supportQueryKeys`:**
   - Extend existing `src/features/support/services/support.service.ts` (already Bearer-token wired in `tokenStorage.service.ts`) and `supportQueryKeys` in `useSupportHelp.ts`.
5. **Strict TypeScript (`any` forbidden), Light & Dark Botanical themes via `useLahmTheme()`, preserve unrelated git changes.**

---

## Implementation Sequence

### Batch 1 — Types, `support.service.ts` Extensions & Query Keys
1. Create `frontend/apps/customer/src/features/support/types/issueDetail.types.ts`:
   - `SupportMessageSenderType = 'customer' | 'support' | 'admin' | 'system'`
   - `SupportAttachment`: `{ id, url, fileName?, uploadedAt? }`
   - `SupportMessageItem`: `{ id, senderType, senderName, message, createdAt, attachments? }`
   - `SupportTicketDetail`: `{ id, ticketNumber, category, subject, description, status, orderId, orderNumber, outletName, itemSummary?, createdAt, updatedAt, attachments, supportContact?: { phone?: string | null; email?: string | null } }`
   - Status banner copy lookup matching Stitch's `open`, `in_progress`, `waiting_for_user`, and `closed` variants cleanly.
2. Update `frontend/apps/customer/src/features/support/services/support.service.ts`:
   - Add `fetchSupportTicketDetail(ticketId)` (`GET /api/v1/customer/support/tickets/${encodeURIComponent(ticketId)}`), `fetchSupportTicketMessages(ticketId)` (`GET /api/v1/customer/support/tickets/${encodeURIComponent(ticketId)}/messages`), `sendSupportTicketMessage(ticketId, payload, idempotencyKey)` (`POST .../messages` with `Idempotency-Key`), `confirmTicketResolution(ticketId, idempotencyKey)` (`POST .../confirm-resolution` with `Idempotency-Key`), and `reopenSupportTicket(ticketId, reason, idempotencyKey)` (`POST .../reopen` with `Idempotency-Key`).
3. Update `frontend/apps/customer/src/features/support/hooks/useSupportHelp.ts`:
   - Extend `supportQueryKeys` with `detail: (ticketId: string)` and `messages: (ticketId: string)`.

### Batch 2 — Hook (`useIssueDetail.ts`)
Create `frontend/apps/customer/src/features/support/hooks/useIssueDetail.ts`:
- Read `isAuthenticated`, `isOffline` from `useCustomerHomeStore`.
- Load `ticketQuery` (`supportQueryKeys.detail(ticketId)`) & `messagesQuery` (`supportQueryKeys.messages(ticketId)`), enabled only when authenticated, online, backend configured, and `ticketId` non-empty.
- Handle `401` by invoking `clearAuthTokens()`.
- Implement idempotent mutations (`sendMessage`, `confirmResolved`, `reopenIssue(reason)`):
  - Reuse `Idempotency-Key` across failed/timed-out retries, invalidate `detail`, `messages`, and `supportQueryKeys.tickets()` on success, handle `409` concurrency errors by refetching latest state, and never clear user message/reopen drafts on failure.
- Provide safe `callSupport()` / `emailSupport()` helpers via React Native `Linking`.

### Batch 3 — Issue Detail UI Components
Create under `frontend/apps/customer/src/features/support/components/`:
1. `IssueDetailHeader.tsx`: Sticky header (`←` circular back button, `Issue ` + `ticketNumber` in `monoMd` `tabularNums`, contextual subtitle, `<LahmStatusPill />`).
2. `ConfirmResolutionCard.tsx`: Highlighted `colors.primary` bordered card shown ONLY when `status === 'resolved'`, with `"Confirm resolved"` (`Alert.alert` terminal confirmation -> mutation) and `"Reopen issue"` (opens accessible `ReopenReasonModal` enforcing `>= 5` chars reason).
3. `SubmittedIssueCard.tsx`: `surfaceContainerLow` card showing optional outlet + item context with `"View order"` link (`/orders/[orderId]`), customer description, and signed-URL photo evidence preview (`64×64` `expo-image` when `attachments.length > 0`).
4. `TicketMessageThread.tsx`: Chronological message cards (`You` on `surfaceContainerLow` vs `Lahm Support` on `surface` + `outlineVariant` border, `tabularNums` timestamps) + non-closed follow-up reply input & `Send` button (`LahmInput` + `LahmButton`).
5. `SupportContactCard.tsx`: `"Need clarification?"` card quoting `ticketNumber` (`monoMd`) + configured `Call support` and `Email support` buttons.

### Batch 4 — Screen, Route Registration & Navigation Wiring
1. Create `frontend/apps/customer/src/features/support/screens/IssueDetailScreen.tsx` & `frontend/apps/customer/src/app/support/[ticketId].tsx`:
   - Handle Guest gate, Loading, `403`/`404`/Error (`LahmErrorState` + Retry), Offline banner, KeyboardAvoidingView + RefreshControl, and status info banner (`open`, `in_progress`, `waiting_for_user`, `closed`).
2. Update `frontend/apps/customer/src/app/_layout.tsx` to register `<Stack.Screen name="support/[ticketId]" />`.
3. Update `frontend/apps/customer/src/features/support/screens/SupportOrderHelpScreen.tsx`:
   - Update `handleOpenTicket` to `router.push({ pathname: '/support/[ticketId]', params: { ticketId: ticket.id } })` cleanly.
4. Update `frontend/apps/customer/src/features/support/screens/ReportIssueScreen.tsx`:
   - Update `handleTrackSubmitted` to navigate directly to `/support/[ticketId]` when `submitResult?.ticketId` (or support ticket reference ID) is available, falling back cleanly to `/support`.
5. Run `npx tsc --noEmit` and ESLint in `frontend/apps/customer`, compare visually (Light & Dark) against `lahm_issue_details_resolution.html`, and report changed files, exact command results, and remaining backend dependencies honestly.
