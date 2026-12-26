# Lahm Customer App — Report Order Issue & Return/Refund Screen (`CUS-ISSUE-001` / `CUS-RETURN-001`) Implementation Plan

> **Planning-Only Deliverable:** No application source files or Stitch designs were modified during this analysis.
> **Scope:** Customer App (`frontend/apps/customer`) — Unified Issue, Clothing Return & General Request Screen (`CUS-ISSUE-001`, `CUS-RETURN-001`, & inline `CUS-REFUND-001` destination selector) at pushed route `src/app/support/report.tsx`.

---

## Plain-English Overview (For Product Owner)

When a customer taps **Report order issue**, **+ New issue**, a Support topic, or **Report problem / Request return** on a delivered order, they land on the **Report Order Issue** screen (`/support/report`):

1. **Three Category-Aware Modes (Driven by Real Order Rules, Not Static Tabs):**
   - **Food / Meat (`CUS-ISSUE-001`):** Explains clearly that Food and Meat orders are not physically returned (`"Share clear photo evidence for review; eligible refunds are handled after verification"`), lets the customer pick affected item(s), select an issue category, describe the issue, attach photo evidence, and optionally nominate a refund destination.
   - **Clothing Return (`CUS-RETURN-001`):** Explains the strict 1-day return window and maximum 2 collection attempts (`"Attempt 1 of 2"`), lets the customer pick item(s) + return quantity, choose a return reason (`Size or fit`, `Damaged/defective`, `Wrong item/colour`), attach photos, and nominate a refund destination.
   - **General (`CUS-SUPPORT-001`):** Hides the order item selector & refund destination card, submitting a general Account/Payment/Other support ticket.
2. **Real-World Policy & Security Safeguards:**
   - **Delivered-Only Lock (SRS line 1504):** Order issues & clothing returns cannot be submitted for Cancelled or pre-delivery orders — if opened on a non-delivered order, the screen explains the restriction honestly and limits actions to General Support.
   - **Signed Media Upload Pipeline (`API Design §8.2`):** Photos upload to private backend object storage via short-lived signed URLs showing live **Uploading**, **Uploaded (✓)**, and **Upload failed (Retry)** boxes without losing form text.
   - **Immutable Refund Destinations (`CUS-REFUND-001`):** Saved UPI IDs / Bank Accounts appear masked (`a***@okicici`); adding a new UPI ID or Bank Account creates a **new** versioned record (`POST /customer/refund-destinations`) and never overwrites historical refund destinations.
   - **Honest Disclaimer:** Shows `"Submitting a request starts a review and does not guarantee approval or an immediate refund."` and removes Stitch's bottom `"Preview form & upload state"` test chips completely.

---

## Product-Owner Architecture Summary

| Decision Area | Planned Design | Why It Matters |
| :--- | :--- | :--- |
| **Dedicated Route (`/support/report`)** | Mount at `src/app/support/report.tsx` (params: `orderId?`, `flow?`, `topic?`) registered in `src/app/_layout.tsx`. | Connects cleanly from `Support & Help` (`CUS-SUPPORT-001`), `Order Details` (`CUS-ORDER-002`), and `Live Tracking` without breaking existing routes. |
| **Reuses `support.service.ts` + `orders.service.ts`** | Extends `src/features/support/` (planned in `CUS-SUPPORT-001`, wired in `tokenStorage.service.ts`) with returns, refund-evidence, refund-destinations, and signed upload endpoints. | Keeps one Bearer-token-wired API client for support, returns, and refund destinations, and reuses authoritative order data. |
| **Media Picker Dependency Flag** | `expo-image-picker` is **NOT** yet installed in `frontend/apps/customer/package.json`. Request explicit Product-Owner approval to add `expo-image-picker` (`~58.0.x`). | Required to capture camera/gallery evidence photos cleanly on iOS & Android (`AGENTS.md §17`). |
| **Backend-Authoritative Eligibility & Windows** | Screen validates flow eligibility (`DELIVERED` check, Food/Meat vs Clothing match, 1-day IST window, max 2 attempts) against server order/eligibility metadata — never trusts client device clock alone. | Prevents invalid returns on expired windows, exhausted attempts, or merchant-cancelled orders. |
| **No Prototype Switcher** | Excludes Stitch HTML's bottom `"Preview form & upload state"` chip bar completely. | Production UI reflects real upload progress, validation errors, and backend outcomes only. |

---

## Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    Support["Support & Help / Order Details"] -->|"router.push /support/report?orderId&flow"| Screen["Report Order Issue\n(/support/report)"]
    Screen -->|"Read Order Context"| OrdersSvc["orders.service.ts\nGET /customer/orders/{orderId}"]
    Screen -->|"List/Add Destinations"| SupportSvc["support.service.ts\nGET/POST /customer/refund-destinations"]
    Screen -->|"Add Photo (expo-image-picker)"| Upload["Signed Upload Flow (API §8.2)\nAuthorize -> PUT Signed URL -> Complete"]
    Screen -->|"Submit (Idempotency-Key)"| SubmitAPI{"Authoritative Submit"}
    SubmitAPI -->|"Food/Meat"| Evid["POST /customer/orders/{id}/refund-evidence"]
    SubmitAPI -->|"Clothing"| Ret["POST /customer/orders/{id}/returns"]
    SubmitAPI -->|"General"| Tkt["POST /customer/support/tickets"]
```

## Form & Upload State Diagram

```mermaid
stateDiagram-v2
    [*] --> LoadingContext: Load Order + Saved Destinations
    LoadingContext --> PolicyLocked: Non-Delivered Order (General Only)
    LoadingContext --> ReadyForm: Eligible Delivered Order / General Mode

    ReadyForm --> PickingMedia: Tap Add Photo
    PickingMedia --> UploadingPhoto: Upload Authorized -> PUT Signed URL
    UploadingPhoto --> UploadFailed: Network/Size/Type Error (Keep Retry)
    UploadFailed --> UploadingPhoto: Tap Retry Photo
    UploadingPhoto --> UploadedReady: Upload Completed -> fileAssetId Ready

    ReadyForm --> ValidationError: Missing Reason/Description/Photo
    UploadedReady --> Submitting: Tap Submit (Idempotency-Key)
    Submitting --> SubmitError: Network/4xx/5xx (Keep Form + Photos)
    SubmitError --> Submitting: Retry Safe Submit
    Submitting --> Submitted: 201 Created -> Reference Banner + Invalidate Caches
```

---

## 1. Scope & Objectives

Implement **Report Order Issue & Return/Refund (`CUS-ISSUE-001` / `CUS-RETURN-001` / inline `CUS-REFUND-001`)** in `frontend/apps/customer`:
- Add pushed route `src/app/support/report.tsx` registered in `src/app/_layout.tsx`.
- Build strict category-aware submission flows (`food`, `clothing`, `general`) sharing one clean form shell (`ReportIssueScreen.tsx`).
- Integrate signed evidence photo upload (`API Design §8.2`), immutable refund-destination selection/creation (`GET/POST /customer/refund-destinations`), idempotent form submission, and full form-preservation on error.

---

## 2. Repository Findings

1. **Package Dependencies (`frontend/apps/customer/package.json`):**
   - Already installed: `expo-image`, `@expo/vector-icons`, `react-native-safe-area-context`, `@lahm/ui`, `@lahm/tokens`.
   - **Missing (Requires Approval):** `expo-image-picker` is NOT currently in `package.json`. Required to select gallery photos or take camera photos for evidence upload (`API Design §8.2`).
2. **Existing Shared Inputs (`frontend/packages/ui/src/LahmInput/LahmInput.tsx`):**
   - Supports `label`, `hint`, `error`, `kind`, `multiline`, theme focus/error borders, and accessibility roles.
3. **Auth & Service Integration (`tokenStorage.service.ts`, `support.service.ts`, `orders.service.ts`):**
   - `orders.service.ts` already fetches customer orders & order details.
   - `support.service.ts` (`CUS-SUPPORT-001`) will already be Bearer-token wired inside `wireCustomerTokenProviders()`. Extend `support.service.ts` (and `supportQueryKeys`) for returns, refund-evidence, evidence uploads, and refund destinations rather than building an isolated client.
4. **Pending Downstream Detail Screen:** `CUS-RETURN-002` / `CUS-SUPPORT-002` (`/support/[ticketId]` or `/returns/[returnId]`) are not yet built, so `"Track request status"` on the post-submit banner needs a safe non-crashing navigation guard.

---

## 3. Stitch Project & Screen References

| Field | Value |
| :--- | :--- |
| **Stitch Project Name & ID** | `Lahm` (`6200892111371167617`) |
| **Stitch Screen Name** | `Lahm — Report Issue & Return/Refund` (`CUS-ISSUE-001` / `CUS-RETURN-001`) |
| **Canvas Size** | `390 × 884` (`MOBILE`, `DESIGN`) |
| **Local Design HTML Inspected** | `design_phase_outputs/ui_designs/customer/lahm_report_issue_return_refund.html` (lines 1–504, full) |
| **Uploaded Screenshot Inspected** | `media_1798265143586_f899c559.png` |
| **Stitch MCP Status** | **Unavailable in current session (`server name StitchMCP not found`).** Visual specs, all 3 category flows, all 6 form/upload states, and copy were verified directly from `lahm_report_issue_return_refund.html` and the uploaded screenshot per Stitch MCP §6. |

---

## 4. Relevant Requirements & Discrepancies

### Confirmed Business Rules
- **SRS `CUS-IMP-028` & `BISMILLAHIR` line 1504:**
  - Order issues and returns are **strictly limited to Delivered orders** (prohibited on Cancelled / Cancelled by Merchant orders).
  - **Clothing Return (`CUS-RETURN-001`):** 1-day return window from `deliveredAt` in `Asia/Kolkata` timezone (authoritative on backend, never extended by device clock), maximum **2** pickup/return attempts (`Attempt X of 2`), requires item(s) + quantity (`<= orderedQuantity`), reason, and photo evidence.
  - **Food / Meat Issue (`CUS-ISSUE-001`):** No physical return flow; collects affected item(s), issue reason, description, and photo evidence for refund case review.
- **Database Design (`refund_destinations`, `CUS-REFUND-001`):**
  - Stored separately from profile/addresses; existing destination rows referenced by refunds are **immutable / never overwritten** — adding or changing creates a new record (`POST /customer/refund-destinations`). Mask sensitive values (`a***@okicici`, `•••• 4321`) when displayed; never store raw account numbers/UPI strings in logs or local persistence.
- **Backend Evidence Security (`API Design §8.2`):** Must use signed upload authorization + direct upload + completion reference (`fileAssetId`), never arbitrary local `file://` URIs.

### Conflicts & Resolutions

| # | Conflict / Gap | Resolution |
| :---: | :--- | :--- |
| **1** | **Unrestricted Flow Switcher Tabs in Stitch Prototype:** Stitch allows clicking freely between `Food / Meat`, `Clothing Return`, and `General` on the same mock page. | When `orderId` is bound to an order, auto-select and lock the order-appropriate category (`Food/Meat` vs `Clothing Return`) when the order is `DELIVERED` & eligible; lock out invalid cross-category tabs (`Food` order cannot open `Clothing Return`) and lock out both order flows if order is non-delivered (allowing `General` only). When no `orderId` is passed and user picks `Food/Meat` or `Clothing Return`, display an eligible Delivered Order picker fetched from `orders.service.ts`. |
| **2** | **Generic Upload Endpoint Paths (`API Design §8.2`):** `API Design §8.2` specifies the 6-step signed upload workflow (`authorize -> upload -> complete -> fileAssetId`), without pinning exact customer upload URL strings in §5.2. | Isolate upload steps inside `evidenceUpload.service.ts` (`POST /api/v1/customer/uploads/authorize` & `/complete` or backend-confirmed routes) and flag exact endpoint paths & file limits (max photos, max MB, MIME types) for backend sign-off. |
| **3** | **Native `<select>` Control in Stitch HTML:** Stitch uses HTML `<select>` for Issue Category / Return Reason. React Native does not have a cross-platform `<select>` element. | Build an accessible `SelectReasonSheet` modal picker (matching `FilterSortSheet.tsx` & `@lahm/ui` sheet conventions) with `44–48dp` selectable radio options rather than installing an unapproved third-party picker or native `<select>`. |
| **4** | **Clothing Return Item Quantity (`return_items`):** Stitch sample card shows `Qty 1`. Orders may have multiple items or `quantity > 1`. | Allow toggling affected items cleanly and adjusting return quantity (`1..orderedQuantity`) in Clothing Return mode when `orderedQuantity > 1`. |
| **5** | **Prototype `"Preview form & upload state"` Chip Bar:** Stitch HTML includes 6 preview chips at the bottom + hardcoded `#LHM-4821` / `#LHM-4790` / `#SUP-2042` / `a***@okicici`. | **Mandatory Exclusion:** Never render preview chips or hardcoded fixtures in production. |

---

## 5. Screen Structure

1. **Sticky Header (`ReportIssueHeader`):**
   - `colors.surface`, bottom border `colors.outlineVariant`, horizontal padding `16px`, vertical padding `10px`.
   - `44×44` circular back button (`colors.surfaceContainerLow`, `arrow-back` `22px`) + Dynamic Title (`"Report Order Issue"` / `"Clothing Return Request"` / `"General Support"`, `headlineSm`) + Dynamic Subtitle (`"Order #{ref} • {outletName}"` or `"Account, payments & general help"`, `bodySm`).
2. **Scrollable Form (`KeyboardAvoidingView` + `ScrollView`, `padding: 16`, `gap: 18`, `keyboardShouldPersistTaps="handled"`):**
   - **Flow Switcher (`FlowSegmentedControl`):** `colors.surfaceContainerLow` segmented pill (`Food / Meat`, `Clothing Return`, `General`); disabled/locked states clearly explained when bound to a specific order's category or non-delivered status.
   - **Policy Notice Banner:** `colors.surfaceContainerLow` + `outlineVariant` 1px border + `information-circle-outline` (`primaryHover`/`primary`) + category-accurate policy copy (including return window/attempt status if Clothing Return).
   - **Order & Item Context (`AffectedItemsSelector`, hidden in `General` mode):**
     - If no `orderId` yet: clean Delivered Order picker card/dropdown sourced from real `orders.service.ts` history (filtered to `DELIVERED` orders matching flow category).
     - Order items list: each card (`surfaceContainerLow`, `radii.md`, `padding: 12`, active border `colors.primary` when selected) shows `56×56` `expo-image` thumbnail, product/variant name (`titleMd`), `"Qty {qty} • {price} • {outletName}"` (`bodySm` `tabularNums`, plus `"Attempt X of 2"` when Clothing Return), and checkmark / optional quantity stepper (`1..orderedQty` for multi-qty clothing returns).
   - **Issue Category / Return Reason Field (`ReasonPickerField`):**
     - Outlined `44px+` pressable field (`colors.surface`, `outlineVariant` border, `radii.default`) opening `SelectReasonSheet` modal with flow-appropriate options:
       - *Food/Meat:* Missing or wrong item, Packaging or quality concern, Delivery handover/delay, Payment/collection/refund.
       - *Clothing:* Size or fit does not match, Item arrived damaged or defective, Wrong item or colour delivered.
       - *General:* Account Issue, Payment Issue, Other.
   - **Description Field (`LahmInput multiline`):**
     - `"Describe the problem"` (`minHeight: 88`, placeholder `"Share what happened so our team can review your request..."`, inline validation error `role="alert"` below if invalid on submit).
   - **Photo Evidence Uploader (`EvidencePhotoUploader` — shown in `Food/Meat` & `Clothing Return`, optional in `General` if supported):**
     - Header row: `"Photo evidence"` (`labelSm`) + live right status (`"0 photos"` / `"Uploading photo..."` / `"1 photo uploaded"` / `"Upload failed"` / `"Required"`).
     - Horizontal strip of `80×80` tiles (`radii.default`, `gap: 12`):
       - **Uploaded tile:** `expo-image` preview, top-right teal check badge, and accessible top-left remove (`×`) button.
       - **Uploading tile:** `surfaceContainerLow` box + `ActivityIndicator` + `"Uploading"`.
       - **Failed tile:** `colors.error` outline notice box (`"Upload failed. Try again."` + `"Retry"` button retrying that exact local asset).
       - **Add Photo (`80×80` dashed outline button):** Opens camera / gallery action sheet via `expo-image-picker` (handling permission denial gracefully with Settings prompt!).
   - **Refund Destination Section (`RefundDestinationPicker` — shown ONLY in `Food/Meat` & `Clothing Return`):**
     - `surfaceContainerLow`, `radii.md`, `padding: 14`, header `"Refund destination"` + `"If eligible"`.
     - Subcopy: `"Select a saved destination or add a new UPI ID or bank account. Existing destinations used by past refunds are never overwritten."`
     - Radio cards for masked saved destinations (`Saved UPI ID` / `Saved Bank Account`, masked value in `monoMd` + `"Selected"` tag) + **`"Add new UPI ID or Bank Account"`** (`"Creates a new verified destination"`).
     - Selecting `"Add new..."` expands an inline form (`UPI ID` vs `Bank Account`, `Account holder name`, `UPI ID` or `Account number + IFSC`) with `"Save destination"` calling `POST /api/v1/customer/refund-destinations` cleanly.
   - **Feedback Banners (`LahmBanner`):** Offline warning, Upload-in-progress submit guard, `Submit failed` error banner (retaining all form data), or `Request submitted (#...)` success banner (`"Our team will review your request. You will be asked to confirm before the issue is closed."` + `"Track request status"`).
   - **Submit CTA & Disclaimer:** Full-width `<LahmButton variant="primary" loading={isSubmitting} ... />` (`"Submit issue"` / `"Submit return request"` / `"Submit request"`) + centered `bodySm` disclaimer: `"Submitting a request starts a review and does not guarantee approval or an immediate refund."`

---

## 6. Component Architecture & File Plan

| File Path | Action | Responsibility |
| :--- | :--- | :--- |
| `frontend/apps/customer/src/features/support/types/reportIssue.types.ts` | Create | Strict TS models: `ReportFlowMode` (`'food' \| 'clothing' \| 'general'`), `EvidencePhotoItem` (`localUri`, `status`: `'uploading' \| 'uploaded' \| 'failed'`, `fileAssetId?`, `errorMessage?`), `RefundDestinationItem`, `NewRefundDestinationPayload`, `SubmitIssuePayload`, `SubmitReturnPayload`, reason option tables, and validation helpers. |
| `frontend/apps/customer/src/features/support/services/evidenceUpload.service.ts` | Create | 3-step signed upload workflow (`API Design §8.2`): `authorizeEvidenceUpload`, `uploadEvidenceBinary`, `completeEvidenceUpload` reusing `supportApiClient` & Bearer token provider. |
| `frontend/apps/customer/src/features/support/services/support.service.ts` | Modify | Extend existing Support service (`tokenStorage.service.ts`-wired) with `fetchRefundDestinations()`, `createRefundDestination(payload, idempotencyKey)`, `submitOrderRefundEvidence(orderId, payload, idempotencyKey)`, and `submitClothingReturn(orderId, payload, idempotencyKey)`. |
| `frontend/apps/customer/src/features/support/hooks/useReportIssue.ts` | Create | Loads order context (`orders.service.ts`) + `refund-destinations`, enforces SRS flow eligibility (`DELIVERED`, category lock, window/attempts), manages `expo-image-picker` & per-photo upload retry state, manages inline refund destination creation, validates form, and submits idempotently while preserving form on errors. |
| `frontend/apps/customer/src/features/support/components/ReportIssueHeader.tsx` | Create | Dynamic sticky header adapting title/subtitle to selected flow & order reference. |
| `frontend/apps/customer/src/features/support/components/AffectedItemsSelector.tsx` | Create | Eligible order selector (when no `orderId` passed) + multi-item/quantity selector cards with `expo-image`. |
| `frontend/apps/customer/src/features/support/components/SelectReasonSheet.tsx` | Create | Accessible bottom-sheet selector replacing web `<select>` for Issue Category / Return Reason / Support Topic. |
| `frontend/apps/customer/src/features/support/components/EvidencePhotoUploader.tsx` | Create | Horizontal photo strip rendering uploaded, uploading, failed-retry, and dashed Add tiles (`expo-image` + `expo-image-picker`). |
| `frontend/apps/customer/src/features/support/components/RefundDestinationPicker.tsx` | Create | Masked saved destination radio cards + immutable inline `"Add new UPI ID or Bank Account"` creator (`CUS-REFUND-001`). |
| `frontend/apps/customer/src/features/support/screens/ReportIssueScreen.tsx` | Create | Top-level form screen orchestrating Guest gate, Loading, Ineligible-order banner, Form sections, Banners, Submit & Disclaimer. |
| `frontend/apps/customer/src/app/support/report.tsx` | Create | Expo Router screen reading `orderId?`, `flow?`, `topic?` params and mounting `<ReportIssueScreen />`. |
| `frontend/apps/customer/src/app/_layout.tsx` | Modify | Register `<Stack.Screen name="support/report" />`. |

*(Cross-screen note: Wire `SupportOrderHelpScreen` `+ New issue`, `Report order issue`, and topic rows to `/support/report`, plus `OrderDetailScreen` `Report problem / Request return` when present.)*

---

## 7. Design-System Specifications

- Semantic colors exclusively from `useLahmTheme()`: `surface`, `surfaceContainerLow`, `surfaceContainer`, `outlineVariant`, `primary`, `primaryHover`, `onPrimary`, `error`, `warning`, `onSurface`, `onSurfaceVariant`.
- Typography: `headlineSm`, `titleMd`, `labelLg`, `labelSm`, `bodyMd`, `bodySm`, `monoMd` (`FiraCode_500Medium` + `tabularNums` for `#LHM-*` and masked `a***@okicici`).
- Full Light & Dark Botanical compatibility.

---

## 8. Backend & API Dependencies

| Operation | Endpoint & Method | Contract & Notes |
| :--- | :--- | :--- |
| **Clothing Return Request** | `POST /api/v1/customer/orders/{orderId}/returns` | Headers: Bearer JWT + `Idempotency-Key`. Body: `{ items: [{ orderItemId, quantity }], reasonCode, description, evidenceAssetIds: string[], refundDestinationId? }`. Enforces 1-day IST window & max 2 attempts server-side. |
| **Food / Meat Issue & Evidence** | `POST /api/v1/customer/orders/{orderId}/refund-evidence` | Headers: Bearer JWT + `Idempotency-Key`. Body: `{ itemIds: string[], category, description, evidenceAssetIds: string[], refundDestinationId? }`. No physical return created. |
| **General Support Ticket** | `POST /api/v1/customer/support/tickets` | Headers: Bearer JWT + `Idempotency-Key`. Body: `{ category, subject, message, orderId?, attachmentAssetIds? }`. |
| **Signed Upload Flow (`§8.2`)** | Authorize / Signed PUT / Complete | Backend contracts for upload authorization & completion must return `{ uploadUrl, fileAssetId }` and enforce MIME type, max file size, and max photo count. |
| **Refund Destinations** | `GET /api/v1/customer/refund-destinations` & `POST /api/v1/customer/refund-destinations` | `GET` returns masked destinations (`id`, `destinationType`, `maskedValue`, `verificationStatus`, `isDefault`); `POST` creates an immutable new version (never updates existing row). |

---

## 9. Interaction & Navigation Specifications

- **Add Photo:** Requests media library or camera permission via `expo-image-picker` ONLY when tapped (`SRS line 3420`-consistent just-in-time permission); compresses/reads file metadata, calls `authorize -> upload -> complete`, supports individual photo removal and per-photo **Retry** on failure.
- **Submit:** Blocks submission with clear inline error if upload is still in progress (`"Wait for photo uploads to finish"`), if required description/items/photos are missing, or if `isOffline`. Preserves `Idempotency-Key` across failed retries so double-taps or network drops never create duplicate claims/returns.
- **Discard/Back Confirmation:** If user has unsaved text or uploaded photos and taps Back, prompt concise confirmation before discarding? Optional `Alert.alert` guard prevents accidental loss of uploaded evidence.

---

## 10. Application States Matrix

- **Guest (`!isAuthenticated`):** Redirect/prompt to `/auth/phone?context=account` with zero unauthenticated API calls.
- **Ineligible Order (`!DELIVERED`, expired 1-day clothing window, or 2/2 return attempts used):** Clear policy `LahmBanner` blocking return/refund-evidence submit while keeping General Support accessible.
- **Photo States:** Idle (`Add` dashed box), `Uploading` (`80×80` spinner), `Uploaded` (thumbnail + check + remove), `Upload failed` (error box + `Retry`).
- **Validation Errors:** Clear inline errors (`affected item`, `reason`, `description >= 10 chars`, `at least 1 photo` when required by flow).
- **Submit Failed / Offline / `401`:** Retains all form inputs & uploaded `fileAssetId`s cleanly; shows retryable error banner without wiping user work.
- **Submitted (`201`):** Displays reference (`#SUP-*` / `#RET-*` / `#REF-*`), invalidates support/order caches, disables duplicate resubmission, and offers `"Track request status"` (guarded until `CUS-SUPPORT-002` / `CUS-RETURN-002` exist).

---

## 11. Accessibility & Performance

- Minimum `44–48dp` targets on Back, Flow Tabs, Item Cards, Reason Selector, Photo Remove/Retry, Destination Radios, and Submit CTA.
- `accessibilityRole="radio"` / `"checkbox"` with `accessibilityState={{ selected / checked }}` on Flow Tabs, Affected Items, and Refund Destinations.
- `accessibilityLiveRegion="polite"` on upload status count, policy banner, validation summary, and submit result banner.
- Never log raw bank account numbers, IFSC codes, or full UPI IDs in console logs or error tracking (`AGENTS.md §10`).

---

## 12. Implementation Sequence

1. **Batch 0 (Approval-Gated Dependency):** Install SDK-58-matched `expo-image-picker` in `frontend/apps/customer` after Owner approval.
2. **Batch 1 — Types, Upload Service & Support Service Extension:** `reportIssue.types.ts`, `evidenceUpload.service.ts`, extend `support.service.ts` (`refund-destinations`, `returns`, `refund-evidence`).
3. **Batch 2 — Form & Upload Hook (`useReportIssue.ts`):** Order eligibility gating, multi-item/qty selection, upload queue & per-photo retry, immutable refund destination creation, and idempotent submit.
4. **Batch 3 — UI Components (`ReportIssueHeader`, `AffectedItemsSelector`, `SelectReasonSheet`, `EvidencePhotoUploader`, `RefundDestinationPicker`):** Light & Dark Botanical components using `@lahm/ui` (`LahmInput`, `LahmButton`, `LahmBanner`) & `@lahm/tokens`.
5. **Batch 4 — Screen, Route Wiring & Verification:** `ReportIssueScreen.tsx`, `app/support/report.tsx`, `app/_layout.tsx`, wiring from `SupportOrderHelpScreen` (`CUS-SUPPORT-001`), and `tsc --noEmit` + ESLint + Light/Dark Stitch comparison.

---

## 13. Testing Strategy

1. **Unit & Hook Tests:** Flow eligibility enforcement (non-delivered order locks out Food/Meat & Clothing Return; Food order cannot select Clothing Return), Clothing Return quantity bounds (`1..orderedQty`), photo upload retry without re-picking, immutable `POST /refund-destinations`, idempotent submission + form retention on network error.
2. **Workspace Checks:** `npx tsc --noEmit` and ESLint inside `frontend/apps/customer`.

---

## 14. Acceptance Criteria

1. `/support/report` supports Food/Meat Issue, Clothing Return, and General Support faithfully matching Stitch Light & Dark designs.
2. Zero prototype preview chips and zero hardcoded sample orders/UPI strings exist in code.
3. SRS Delivered-only, 1-day/2-attempt Clothing Return, no-physical-return Food/Meat, signed upload (`§8.2`), and immutable refund-destination rules are strictly enforced.
4. Failed uploads/submissions preserve user text and photos cleanly; `"Submitting a request starts a review..."` disclaimer renders verbatim.
5. TypeScript (`tsc --noEmit`) and ESLint pass with zero errors and zero `any`.

---

## 15. Risks & Unresolved Questions

1. **Exact Signed Upload URL Endpoints & Attachment Limits (`API Design §8.2`):** Backend paths for upload authorization/completion, max photo count, max MB size, and allowed MIME types are not yet finalized in `API Design §5.2`.
2. **Food/Meat Photo Requirement vs Optionality:** Confirm whether photo evidence is strictly mandatory on every `food` / `clothing` submission (Stitch shows `"Required"` on Missing Info) or varies by reason (e.g., `"Missing item"` where parcel photo is optional vs damaged).
3. **`expo-image-picker` Installation:** Requires Owner approval to install in `frontend/apps/customer` before Batch 3 photo picking runs on device.

---

## 16. Dependencies Requiring Approval

1. **Install `expo-image-picker` in `frontend/apps/customer`:** Needed for camera/gallery evidence picking (`package.json` currently lacks a media picker package).
2. **Signed Upload Endpoint Paths & Limits (`API Design §8.2`):** Confirm backend paths (`authorize` / `complete`), max photos, max MB, and allowed MIME formats.
3. **Mandatory vs Optional Photo Rule for Missing-Item Claims:** Confirm whether at least 1 photo is required for all `Food/Meat` and `Clothing Return` claims (matching Stitch) or waived for specific reason codes such as `"Missing item"`.
