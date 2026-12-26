# Lahm Customer App — Support & Order Help Screen (`CUS-SUPPORT-001`) Independent Review Report

- **Application:** Customer App (`frontend/apps/customer`)
- **Screen:** Support & Order Help (`CUS-SUPPORT-001` — `src/app/support/index.tsx`)
- **Review Date:** 2026-12-26
- **Verdict:** **APPROVED WITH NON-BLOCKING FINDINGS** *(0 Critical, 0 High; `TSC_EXIT=0`, `ESLINT_EXIT=0`; 2 Medium and 2 Low non-blocking findings documented; runtime Light & Dark device screenshots and live backend calls were not run in this static audit)*

---

## 1. Sources Verified Against

1. **Google Stitch (Read-Only MCP + Local Export + Uploaded PNG):**
   - Project `6200892111371167617` (`Lahm`)
   - Screen `projects/6200892111371167617/screens/node_10364157219782102041` (`Lahm — Support & Order Help`, `390×1078`, `MOBILE`, `DESIGN`)
   - Local HTML Export: `design_phase_outputs/ui_designs/customer/lahm_support_order_help.html`
   - Uploaded Stitch Canvas Screenshot: `media_1798265086161_eb86d380.png`
2. **Approved Plan, Design System & Rules:**
   - `docs/implementation/customer/SUPPORT_ORDER_HELP_IMPLEMENTATION_PLAN.md`
   - `design_phase_outputs/lahm_cross_application_design_system (2).md`
   - `AGENTS.md`
3. **Inspected Implementation Files:**
   - `frontend/apps/customer/src/app/_layout.tsx`
   - `frontend/apps/customer/src/app/support/index.tsx`
   - `frontend/apps/customer/src/features/auth/services/tokenStorage.service.ts`
   - `frontend/apps/customer/src/features/support/types/support.types.ts`
   - `frontend/apps/customer/src/features/support/services/support.service.ts`
   - `frontend/apps/customer/src/features/support/hooks/useSupportHelp.ts`
   - `frontend/apps/customer/src/features/support/components/SupportHeader.tsx`
   - `frontend/apps/customer/src/features/support/components/RecentOrderHelpCard.tsx`
   - `frontend/apps/customer/src/features/support/components/SupportTopicList.tsx`
   - `frontend/apps/customer/src/features/support/components/SupportTicketCard.tsx`
   - `frontend/apps/customer/src/features/support/components/CreateSupportTicketSheet.tsx`
   - `frontend/apps/customer/src/features/support/screens/SupportOrderHelpScreen.tsx`
   - `frontend/apps/customer/src/app/(tabs)/account.tsx`

---

## 2. Automated Verification Results

| Check | Scope | Command | Exit / Result |
| --- | --- | --- | --- |
| TypeScript (`tsc --noEmit`) | `frontend/apps/customer` | `npm --prefix frontend/apps/customer run build` | **PASS** (`TSC_EXIT=0`, 0 errors) |
| Scoped ESLint | `app/support/index.tsx`, `app/_layout.tsx`, `tokenStorage.service.ts`, all 9 `src/features/support/**` files | `npx eslint ...` (inside `frontend/apps/customer`) | **PASS** (`ESLINT_EXIT=0`, 0 errors, 0 warnings) |
| Static Pattern Audit | All files under `src/features/support` & `src/app/support` | `Select-String` for `#hex`, `Preview support`, `SUP-2041`, `RET-1084`, `SUP-1988`, `LHM-4821`, `Cedar`, `Safa Atelier`, `Ivory Linen`, `any`, `@ts-ignore`, `as never`, shadows/elevation, `customer-design-tokens`, `console.log`, `TODO`/`FIXME`, inline pressed callbacks | **PASS** (0 violations; only match was prose word `"any"` in `CreateSupportTicketSheet.tsx:162`) |

---

## 3. Audit Checklist Summary

### Layout & Visual Fidelity (Light & Dark Botanical)
- **Sticky Header (`SupportHeader.tsx`):** `48×48` (`layout.minTouchTarget` + `hitSlop={4}`) circular back button, `"Support & Help"` (`headlineSm`) + `"Order issues, returns & tickets"` (`bodySm`), and right `+ New issue` CTA (`minHeight: 40`, `hitSlop={4}` -> `48dp` target) on `colors.surface` with hairline bottom divider.
- **Conditional Contextual Order Card (`RecentOrderHelpCard.tsx`):** Shown only when `contextOrder` exists (`?orderId` or latest order); displays `#LHM-*` (`monoMd`, `tabularNums`), category, outlet name, item/total/status summary (`tabularNums`), `View order` link (`minHeight: 32`, `hitSlop={6}` -> `44dp`), and SRS-gated actions. Omitted cleanly when the user has 0 orders.
- **Topic List (`SupportTopicList.tsx`):** Hairline-bordered vertical list of 4 `SupportTopicRow` items (`Order Issue`, `Delivery Issue`, `Payment Issue`, `Account Issue & Other`), `minHeight: 48`, semantic icons and subtitles matching Stitch verbatim.
- **Support Requests Section (`SupportTicketCard.tsx` & `SupportOrderHelpScreen.tsx`):** Section title + dynamic count badge (`"{n} requests"` / `"Loading..."` / `"Unavailable"`). Renders `Resolved` cards with `outlineVariant` border and `"Confirmation required to close >"` divider footer, active `In Progress` / `Open` / `Waiting for you` cards on `surfaceContainerLow`, and outlined muted `Closed` cards on `surface`.
- **Theme Tokens:** Full `@lahm/tokens` and `useLahmTheme()` semantic palette compliance supporting Light & Dark Botanical with zero hardcoded hexes and zero card shadows/elevation.

### SRS Rules, Auth & Prototype Leakage Check
- **Zero Prototype Leakage / Fake Data:** `"Preview support list state"` chip bar and all Stitch hardcoded strings (`#SUP-2041`, `#RET-1084`, `#SUP-1988`, `#LHM-4821`, `Cedar`, `Safa Atelier`, `Ivory Linen`) are completely absent.
- **Token Wiring (`tokenStorage.service.ts:28`):** `setSupportAccessTokenProvider(provider)` is registered inside `wireCustomerTokenProviders()`.
- **Delivered-Only Eligibility (`RecentOrderHelpCard.tsx:41,105`):** `Report order issue` is gated strictly on `isDeliveredOrderStatus(order.status)` per SRS `line 1504`; non-delivered/cancelled orders display an eligibility note with `General support` only.
- **Resolved Ticket Confirmation:** `mapTicketStatusDisplay('resolved')` (`support.types.ts:124-131`) sets `requiresConfirmation: true`, highlighting `"Confirmation required to close >"` in `SupportTicketCard.tsx` and the guarded detail notice in `SupportOrderHelpScreen.tsx`.
- **Ticket Creation Sheet (`CreateSupportTicketSheet.tsx` & `useSupportHelp.ts`):** Validates trimmed `subject` (`5–180` chars) and `message` (`>= 10` chars), blocks double submission (`isSubmitting` / `createTicketMutation.isPending`), sends `Idempotency-Key`, invalidates `supportQueryKeys.tickets()` on `201`, and preserves typed text across failures/offline state.
- **States & Downstream Guards:** Guest sign-in gate (`-> /auth/phone?context=account` with zero unauthenticated API calls), Empty state (`"No support requests yet"` + `"Report an issue"`), Error state (`"Could not load support requests"` + `"Retry"`), Offline warning banner + disabled `Load more requests`, cursor pagination via `useInfiniteQuery` (`support.service.ts`), `orders.service.ts` reuse, and non-crashing downstream guards for `CUS-SUPPORT-002` and `CUS-ISSUE-001` / `CUS-RETURN-001` plus live navigation to `/orders/[orderId]` (`CUS-ORDER-002`).

---

## 4. Findings

### SUPPORT-001 (Medium — Non-Blocking Idempotency Edge Case)
- **Category:** Functional / API Reliability
- **Location:** `frontend/apps/customer/src/features/support/hooks/useSupportHelp.ts:90,183-216,321`
- **Description:** `pendingCreateKeyRef.current` is intentionally preserved on `5xx`/network errors so immediate retries reuse the same `Idempotency-Key`. However, `pendingCreateKeyRef.current` is never cleared or re-keyed when the user dismisses/closes `CreateSupportTicketSheet`, starts a new session (`clearCreateTicketError`), or changes the form payload (`category`, `subject`, `message`, `orderId`).
- **Expected Behavior:** Closing the modal and opening a new request (or editing payload fields after a transient failure) should use a fresh `Idempotency-Key` tied to the current submission payload so unrelated tickets do not collide on a previous key.
- **Actual Behavior:** A subsequent ticket created in the same screen visit after a failed `5xx`/network request reuses the earlier `pendingCreateKeyRef.current`.
- **Recommended Correction:** Clear `pendingCreateKeyRef.current` in `clearCreateTicketError` (or track the submitted payload signature alongside the key and regenerate when the payload changes).
- **Blocks Approval:** No.

### SUPPORT-002 (Medium — Non-Blocking Accessibility Touch Target)
- **Category:** Accessibility / Touch Targets
- **Location:** `frontend/apps/customer/src/features/support/components/CreateSupportTicketSheet.tsx:188-215,443-449`
- **Description:** The topic selector chips (`topicChip`) inside `CreateSupportTicketSheet` specify `minHeight: 36` without `hitSlop`, falling below the `44–48dp` minimum touch-target requirement (unlike header/card controls which use `layout.minTouchTarget` or `minHeight: 40` + `hitSlop={4}`).
- **Expected Behavior:** Topic selector chips have at least `44dp` interactive hit area.
- **Actual Behavior:** Interactive hit area height is `36dp`.
- **Recommended Correction:** Set `minHeight: layout.minTouchTarget` (or add `hitSlop={4}`) on `topicChip`.
- **Blocks Approval:** No.

### SUPPORT-003 (Low — Contextual Order Linking on Payment/Account Topics)
- **Category:** Functional / UX Refinement
- **Location:** `frontend/apps/customer/src/features/support/screens/SupportOrderHelpScreen.tsx:354-359`
- **Description:** Tapping `Payment Issue` or `Account Issue & Other` calls `openTicketSheet(category, null)`, discarding `contextOrder` even when the user entered `/support?orderId=...`. Meanwhile, `CreateSupportTicketForm` (`CreateSupportTicketSheet.tsx:53-56`) already defaults `attachOrder` to `false` for non-order/delivery categories while allowing optional checkbox linking.
- **Recommended Correction:** Pass `contextOrder` for `payment` (or all topics) so customers with a recent/selected order can optionally check `"Link to order #LHM-*"` when asking about COD/UPI collection on that order.
- **Blocks Approval:** No.

### SUPPORT-004 (Low — `401` Token Cleanup Consistency on Contextual Order Query)
- **Category:** Security / Error Handling Consistency
- **Location:** `frontend/apps/customer/src/features/support/hooks/useSupportHelp.ts:144-180`
- **Description:** `ticketsQuery` and `createTicketMutation` both clear stale tokens on `401` (`clearAuthTokens()`) and trigger `sessionExpiredNotice`, whereas `contextOrderQuery` silently catches/stores query error without checking `401`.
- **Recommended Correction:** Mirror the `401` token cleanup check in `contextOrderQuery.queryFn` for complete consistency if `contextOrderQuery` fails while `ticketsQuery` serves from cache.
- **Blocks Approval:** No.

---

## 5. Runtime Verification Limitations
- **Light & Dark Botanical Screenshots:** Not executed on a live iOS/Android emulator or device during this static review; theme compliance was verified via `@lahm/tokens` / `@lahm/ui` inspection against `lahm_support_order_help.html` and `media_1798265086161_eb86d380.png`.
- **Live Backend API Responses:** End-to-end `GET/POST /api/v1/customer/support/tickets` calls, `401` expiry transitions, and pagination cursors could not be runtime-tested without a live NestJS backend.
- *(Note: Downstream screens `CUS-ORDER-002` and `CUS-TRACK-001` currently show guard banners for `"Get help"` because `CUS-SUPPORT-001` was just built; wiring their `"Get help"` handlers to `router.push('/support?orderId=...')` can be completed cleanly next.)*

---

## 6. Final Decision
**APPROVED WITH NON-BLOCKING FINDINGS** — `0 Critical`, `0 High`, `TSC_EXIT=0`, `ESLINT_EXIT=0`. Ready to proceed after addressing `SUPPORT-001` / `SUPPORT-002` if desired and capturing Light & Dark runtime screenshots during integration testing.
