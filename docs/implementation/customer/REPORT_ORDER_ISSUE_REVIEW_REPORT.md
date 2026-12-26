# Lahm Customer App — Report Order Issue & Return/Refund Screen (`CUS-ISSUE-001` / `CUS-RETURN-001`) Independent Review Report

- **Application:** Customer App (`frontend/apps/customer`)
- **Screen:** Report Order Issue & Return/Refund (`CUS-ISSUE-001` / `CUS-RETURN-001` — `src/app/support/report.tsx`)
- **Review Date:** 2026-12-26
- **Verdict:** **CHANGES REQUIRED** *(0 Critical, 1 High blocking flow/eligibility bug, 2 Medium non-blocking defects, 1 Low observation; `TSC_EXIT=0`, `ESLINT_EXIT=0`; runtime Light & Dark device screenshots and live backend calls were not run in this static audit)*

---

## 1. Sources Verified Against

1. **Google Stitch (Read-Only MCP + Local Export + Uploaded PNG):**
   - Project `6200892111371167617` (`Lahm`)
   - Screen `projects/6200892111371167617/screens/node_8426715990932054405` (`Lahm — Report Issue & Return/Refund`, `390×1179`, `MOBILE`, `DESIGN`)
   - Local HTML Export: `design_phase_outputs/ui_designs/customer/lahm_report_issue_return_refund.html`
   - Uploaded Stitch Canvas Screenshot: `media_1798267905670_2d78c615.png`
2. **Approved Plan, Design System, DB & Rules:**
   - `docs/implementation/customer/REPORT_ORDER_ISSUE_IMPLEMENTATION_PLAN.md`
   - `design_phase_outputs/lahm_cross_application_design_system (2).md`
   - `AGENTS.md`
3. **Inspected Implementation Files:**
   - `frontend/apps/customer/package.json`
   - `frontend/apps/customer/src/app/_layout.tsx`
   - `frontend/apps/customer/src/app/support/report.tsx`
   - `frontend/apps/customer/src/features/auth/services/tokenStorage.service.ts`
   - `frontend/apps/customer/src/features/support/types/reportIssue.types.ts`
   - `frontend/apps/customer/src/features/support/services/evidenceUpload.service.ts`
   - `frontend/apps/customer/src/features/support/services/support.service.ts`
   - `frontend/apps/customer/src/features/support/hooks/useSupportHelp.ts`
   - `frontend/apps/customer/src/features/support/hooks/useReportIssue.ts`
   - `frontend/apps/customer/src/features/support/components/ReportIssueHeader.tsx`
   - `frontend/apps/customer/src/features/support/components/AffectedItemsSelector.tsx`
   - `frontend/apps/customer/src/features/support/components/SelectReasonSheet.tsx`
   - `frontend/apps/customer/src/features/support/components/EvidencePhotoUploader.tsx`
   - `frontend/apps/customer/src/features/support/components/RefundDestinationPicker.tsx`
   - `frontend/apps/customer/src/features/support/screens/ReportIssueScreen.tsx`

---

## 2. Automated Verification Results

| Check | Scope | Command | Exit / Result |
| --- | --- | --- | --- |
| TypeScript (`tsc --noEmit`) | `frontend/apps/customer` | `npm --prefix frontend/apps/customer run build` | **PASS** (`TSC_EXIT=0`, 0 errors) |
| Scoped ESLint | `app/support/report.tsx`, `app/_layout.tsx`, `reportIssue.types.ts`, `evidenceUpload.service.ts`, `support.service.ts`, `useReportIssue.ts`, `useSupportHelp.ts`, all 5 new components & `ReportIssueScreen.tsx` | `npx eslint ...` (inside `frontend/apps/customer`) | **PASS** (`ESLINT_EXIT=0`, 0 errors, 0 warnings) |
| Static Pattern Audit | All 11 `support/report` & `features/support` implementation files | `Select-String` for `#hex`, `Preview form`, `LHM-4821`, `LHM-4790`, `SUP-2042`, `okicici`, `Cedar`, `Safa Atelier`, `Ivory Linen`, `any`, `@ts-ignore`, `as never`, shadows/elevation, `customer-design-tokens`, `console.log`, `TODO`/`FIXME`, inline pressed callbacks | **PASS** (0 matches) |
| Dependency Check | `frontend/apps/customer/package.json` | `read_file` | **PASS** (`expo-image-picker` `~58.0.10` aligned to Expo 58) |

---

## 3. Audit Checklist Summary

### Visual & Flow Fidelity (Light & Dark Botanical)
- **Dynamic Header (`ReportIssueHeader.tsx`):** `48×48` back button, title adapting across `"Report Order Issue"`, `"Clothing Return Request"`, and `"General Support"`, subtitle adapting between `Order #{ref} • {outletName}` and `"Account, payments & general help"`.
- **3-Tab Flow Control & Policy Banner (`ReportIssueScreen.tsx`):** Segmented pill control (`Food / Meat`, `Clothing Return`, `General`) and category policy banner with info icon (`getPolicyCopyForFlow`).
- **Affected Item Cards (`AffectedItemsSelector.tsx`):** `56×56` `expo-image` thumbnails, active `colors.primary` border, quantity display + Clothing Return multi-qty stepper (`1..orderedQty`), and attempt counter (`Attempt X of 2`).
- **Reason Picker & Description:** Modal bottom sheet `SelectReasonSheet.tsx` cleanly replaces HTML `<select>`; `LahmInput multiline` handles description + inline alert error.
- **Photo Evidence Uploader (`EvidencePhotoUploader.tsx`):** `80×80` tiles for `Uploaded ✓` (teal badge + remove ×), `Uploading` (`ActivityIndicator`), `Failed + Retry`, and dashed `Add` button triggering `expo-image-picker` camera/library alert cleanly.
- **Refund Destination Picker (`RefundDestinationPicker.tsx`):** Masked `monoMd` saved destination radio cards (`Selected` indicator) + immutable `"Add new UPI ID or Bank Account"` inline form with UPI/IFSC validation.
- **Submit & Disclaimer:** `LahmButton` primary CTA + verbatim disclaimer (`"Submitting a request starts a review and does not guarantee approval or an immediate refund."`) + `"Track request status"` safe `/support` navigation.
- **Zero Prototype Leakage / Hardcoded Data:** Confirmed zero `"Preview form & upload state"` chips and zero hardcoded `#LHM-*` / `#SUP-*` / `a***@okicici` fixtures.

### SRS & Financial Security Rules
- **Delivered-Only & Order Category Enforcement (`reportIssue.types.ts:199-271`):** Cancelled and non-delivered orders with `routeOrderId` are blocked from `Food / Meat` and `Clothing Return` (`lockReason` + disabled tabs + `submitForm` server-style guard), while Food vs Clothing category mismatch is blocked for bound orders (`CUS-IMP-028` / `line 1504`). *(See `ISSUE-001` below for the unbound `!routeOrderId` multi-order tab defect.)*
- **Signed Media Upload Pipeline (`evidenceUpload.service.ts`):** Implements `POST /api/v1/customer/uploads/authorize` -> `PUT` signed URL -> `POST /api/v1/customer/uploads/complete` returning `fileAssetId` (never submits raw `file://` URIs), and `submitForm` blocks submission while `hasUploadingPhotos` is true.
- **Immutable Destinations & Secret Hygiene (`support.service.ts:313-373`):** `POST /api/v1/customer/refund-destinations` creates a new record without mutating prior destinations; no raw UPI/bank numbers are logged (`console.log` = 0).
- **Idempotency & Error Preservation (`useReportIssue.ts`):** `Idempotency-Key` headers on returns, refund evidence, support tickets, and destination creation; all inputs and uploaded photos are retained on submission failure/offline state.

---

## 4. Findings

### ISSUE-001 (High — Blocking: Flow Tab & Order Selection Breakage When No `orderId` Is Passed)
- **Category:** Functional / Primary Workflow
- **File & Lines:**
  - `frontend/apps/customer/src/features/support/hooks/useReportIssue.ts:137-238`
  - `frontend/apps/customer/src/features/support/components/AffectedItemsSelector.tsx:194-272`
- **Description:** When `/support/report` is opened without `?orderId=...` (`routeOrderId === null`), `activeOrderId` unconditionally selects `resolvedEligibleOrders[0]?.id` (the customer's single newest delivered order). Lines `184-188` then derive `isFoodFlowAllowed` and `isClothingFlowAllowed` strictly from `eligibility` of that single `orderDetail`.
- **Evidence:**
  ```ts
  const isFoodFlowAllowed = orderDetail
    ? Boolean(eligibility?.canUseFoodFlow)
    : !routeOrderId;
  const isClothingFlowAllowed = orderDetail
    ? Boolean(eligibility?.canUseClothingFlow)
    : !routeOrderId;
  ```
- **Expected Behavior:**
  - When `routeOrderId` is **not** provided (`!routeOrderId`), the customer must be able to switch freely between `Food / Meat`, `Clothing Return`, and `General` (and deep links like `/support/report?flow=clothing` without `orderId` must stay in `clothing`), automatically selecting the first delivered order matching the active flow (`matchingOrders[0]?.id`) and hiding `orderDetail.items` when `matchingOrders` is empty or `orderDetail.outlet.category` does not match `activeFlow`.
- **Actual Behavior:**
  - If the customer's latest delivered order is Food/Meat (`resolvedEligibleOrders[0]`), `isClothingFlowAllowed` evaluates to `false` once `orderDetail` resolves — disabling the `Clothing Return` tab even if the customer has eligible delivered Clothing orders, and overriding `?flow=clothing` back to `'food'`. The reverse happens (`Food / Meat` locked out) if the latest delivered order is Clothing. Furthermore, if no matching order exists for a flow when `!routeOrderId`, `AffectedItemsSelector` can still display `orderDetail.items` from the non-matching order.
- **Recommended Correction:**
  1. When `routeOrderId` is null, evaluate flow tab availability independently of a sibling-category order (allow selecting `food`, `clothing`, or `general`, and default `activeOrderId` for a flow to the first delivered order matching `flow` or clear `orderDetail` rendering when `orderDetail.outlet.category` doesn't match `activeFlow`).
  2. When `!routeOrderId`, switching `selectFlow('clothing' | 'food')` should switch `selectedPickerOrderId` to the first matching delivered order of that flow (`matchingOrders[0]?.id ?? null`), and `AffectedItemsSelector` must only render `orderDetail.items` when `orderDetail` matches the active flow's category (`orderDetail` matches `food` or `clothing`).
- **Blocks Approval:** **Yes (High)**

### ISSUE-002 (Medium — Non-Blocking: Cross-Order Evidence Asset Binding & Payload-Scoped Idempotency)
- **Category:** Data Integrity / API Reliability
- **File & Lines:**
  - `frontend/apps/customer/src/features/support/hooks/useReportIssue.ts:106-107, 284-309, 513-536, 672-760`
- **Description:**
  1. Each photo upload calls `authorizeEvidenceUpload` and `completeEvidenceUpload` bound to the current `activeOrderId` and `purpose` (`refund_evidence` vs `return_evidence` vs `support_attachment`). Switching to another order (`selectEligibleOrder`) or changing flow (`selectFlow`) retains `photos` already uploaded for the previous order/purpose.
  2. `pendingSubmitKeyRef` and `pendingDestKeyRef` store plain `string | null` without a payload signature, so editing the description/items/photos or new destination details after a transient `5xx`/network failure reuses the previous `Idempotency-Key`.
- **Recommended Correction:** Reset `photos` (or guard/re-upload) when `activeOrderId` or order-bound flow changes so `fileAssetId`s always match the target order & upload purpose, and key `pendingSubmitKeyRef` / `pendingDestKeyRef` by a deterministic payload signature so any edited payload receives a fresh `Idempotency-Key`.
- **Blocks Approval:** No.

### ISSUE-003 (Medium — Non-Blocking: Interactive Controls Below `44dp` Touch Target)
- **Category:** Accessibility / Touch Targets
- **File & Lines:**
  - `frontend/apps/customer/src/features/support/components/AffectedItemsSelector.tsx:148,165,297` (`qtyBtn` `30×30` + `hitSlop={6}` -> `42×42`; `orderChip` `minHeight: 36` with no `hitSlop`)
  - `frontend/apps/customer/src/features/support/components/EvidencePhotoUploader.tsx:177-197,232-246` (`inlineLink` `minHeight: 24` + `hitSlop={6}` -> `36dp`; `removeBadge` `20×20` + `hitSlop={10}` -> `40×40`)
  - `frontend/apps/customer/src/features/support/components/RefundDestinationPicker.tsx:444` (`typeChip` `minHeight: 36` with no `hitSlop`)
  - `frontend/apps/customer/src/features/support/screens/ReportIssueScreen.tsx:591` (`flowTab` `minHeight: 38` with no `hitSlop`)
- **Recommended Correction:** Adjust `hitSlop` / `minHeight` so every interactive button/chip reaches `>= 44dp`.
- **Blocks Approval:** No.

### ISSUE-004 (Low — Placeholder Attempt Count When Backend Field Absent)
- **Category:** Contract Readiness
- **File & Lines:** `frontend/apps/customer/src/features/support/types/reportIssue.types.ts:242-269`
- **Description:** `evaluateOrderReportEligibility` assigns `clothingAttemptCount: 1` (or `2` when `!eligible`) because `CustomerOrderDetail` does not currently include a `returnAttemptCount` field.
- **Recommended Correction:** Once `CustomerOrderDetail` exposes `returnAttemptCount` from the backend, read it directly instead of defaulting to `1`.
- **Blocks Approval:** No.

---

## 5. Runtime Verification Limitations
- **Light & Dark Botanical Screenshots:** Not executed on a live iOS/Android emulator or device during this static review; theme compliance was verified via `@lahm/tokens` / `@lahm/ui` inspection against `lahm_report_issue_return_refund.html` and `media_1798267905670_2d78c615.png`.
- **Live Backend & Media Picker Runtime:** `expo-image-picker` hardware picking, signed `PUT` binary upload, and backend `refund-evidence` / `returns` / `refund-destinations` endpoints could not be runtime-tested without a live backend and device session.
- *(Note: Once `ISSUE-001` is fixed, remember downstream `SupportOrderHelpScreen` / `OrderDetailScreen` guards for `CUS-ISSUE-001` / `CUS-RETURN-001` can also be wired to `/support/report?orderId=...` when requested.)*

---

## 6. Final Decision
**CHANGES REQUIRED** — Fix blocking **High** defect `ISSUE-001` (unbound `!routeOrderId` multi-order tab locking & order-flow mismatch), and address `ISSUE-002` / `ISSUE-003` before re-verification.
