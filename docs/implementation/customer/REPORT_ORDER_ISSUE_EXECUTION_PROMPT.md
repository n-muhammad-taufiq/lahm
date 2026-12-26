# Execution Agent Prompt — Lahm Customer App: Report Order Issue & Return/Refund Screen (`CUS-ISSUE-001` / `CUS-RETURN-001`)

You are the **UI Execution Agent** for **Project Lahm**. Implement the **Report Order Issue & Return/Refund Screen** (`CUS-ISSUE-001` / `CUS-RETURN-001` + inline `CUS-REFUND-001` destination picker) in `frontend/apps/customer` at pushed route `src/app/support/report.tsx` (`/support/report`), strictly following:
- `docs/implementation/customer/REPORT_ORDER_ISSUE_IMPLEMENTATION_PLAN.md`
- `design_phase_outputs/ui_designs/customer/lahm_report_issue_return_refund.html`
- `AGENTS.md`, `@lahm/tokens`, and `@lahm/ui`

---

## Mandatory Design, Dependency & Engineering Rules

1. **Stitch & MCP Check:**
   - Project: `Lahm` (`6200892111371167617`) | Screen: `Lahm — Report Issue & Return/Refund`
   - Check Stitch MCP once if mounted; otherwise inspect `design_phase_outputs/ui_designs/customer/lahm_report_issue_return_refund.html` without modifying Stitch.
2. **Dependency Gate (`expo-image-picker`):**
   - `frontend/apps/customer/package.json` does NOT currently include `expo-image-picker`. Confirm Product Owner approval to run `npx expo install expo-image-picker` (Expo SDK 58 compatible) before adding it; never install an unrelated third-party UI/dropdown library.
3. **NO Prototype Switcher & NO Hardcoded Records:**
   - **DO NOT** render Stitch's bottom `"Preview form & upload state"` (`Ready | Missing info | Uploading photo | Upload failed | Submit failed | Submitted`) chip bar.
   - Never hardcode `#LHM-4821`, `#LHM-4790`, `#SUP-2042`, `a***@okicici`, or sample food/clothing thumbnails.
4. **Mandatory SRS & Financial Integrity Rules:**
   - **Delivered-Only Eligibility (`line 1504`):** Never allow submitting `Food/Meat` refund-evidence or `Clothing Return` for Cancelled or non-delivered orders. Enforce category matching (Food/Meat order -> `food` flow; Clothing order -> `clothing` flow; show clean policy notice + allow `general` only when ineligible).
   - **Clothing Return Bounds (`CUS-RETURN-001`):** Show 1-day window & max 2 attempts (`Attempt X of 2`), allow item & quantity selection (`1..orderedQty`), and disable submit cleanly if backend reports window expired or attempts exhausted.
   - **Food/Meat Policy (`CUS-ISSUE-001`):** Explicitly state no physical return is required.
   - **Signed Upload (`API Design §8.2`):** Never submit raw `file://` URIs directly as evidence; upload via `authorize -> binary PUT -> complete` returning `fileAssetId`.
   - **Immutable Refund Destinations (`CUS-REFUND-001`):** Fetch masked destinations via `GET /api/v1/customer/refund-destinations`; adding a new UPI ID or Bank Account creates a **new** destination via `POST /api/v1/customer/refund-destinations` (never overwrites existing rows, never logs raw bank/UPI values).
   - **Disclaimer:** Show `"Submitting a request starts a review and does not guarantee approval or an immediate refund."` cleanly below the submit CTA.
5. **Strict TypeScript (`any` forbidden), Light & Dark Botanical themes via `useLahmTheme()`, preserve unrelated git changes.**

---

## Implementation Sequence

### Batch 0 — Install Approved Media Picker
- With Owner confirmation, install Expo SDK 58-compatible `expo-image-picker` in `frontend/apps/customer` (`npx expo install expo-image-picker`).

### Batch 1 — Types, Upload Service & Support Service Extensions
1. Create `frontend/apps/customer/src/features/support/types/reportIssue.types.ts`:
   - `ReportFlowMode = 'food' | 'clothing' | 'general'`
   - `EvidencePhotoItem`: `{ localId, localUri, fileName, mimeType, fileSize?, status: 'uploading' | 'uploaded' | 'failed', fileAssetId?: string, errorMessage?: string }`
   - `RefundDestinationItem`: `{ id, destinationType: 'upi_id' | 'bank_account', maskedValue, verificationStatus, isDefault }`
   - `NewRefundDestinationPayload`, `SubmitRefundEvidencePayload`, `SubmitClothingReturnPayload`, `SubmitIssueResult` (`referenceCode`, `kind`, `message`)
   - Category-specific reason tables & policy copy constants.
2. Create `frontend/apps/customer/src/features/support/services/evidenceUpload.service.ts`:
   - Use `supportApiClient` & Bearer token provider from `support.service.ts`.
   - Implement `uploadOrderEvidencePhoto(params: { orderId?: string; purpose: 'return_evidence' | 'refund_evidence' | 'support_attachment'; file: { uri, name, type, size? } }): Promise<{ fileAssetId: string }>` executing the 3-step §8.2 flow (`POST /api/v1/customer/uploads/authorize` -> `fetch(uploadUrl, { method: 'PUT', ... })` -> `POST /api/v1/customer/uploads/complete`).
3. Extend `frontend/apps/customer/src/features/support/services/support.service.ts`:
   - Add `fetchRefundDestinations()`, `createRefundDestination(payload, idempotencyKey)`, `submitOrderRefundEvidence(orderId, payload, idempotencyKey)`, and `submitClothingReturn(orderId, payload, idempotencyKey)`.

### Batch 2 — `useReportIssue` Hook
Create `frontend/apps/customer/src/features/support/hooks/useReportIssue.ts`:
- Read `isAuthenticated`, `isOffline` from `useCustomerHomeStore`.
- Load target order via `fetchCustomerOrderDetail(orderId)` (or eligible Delivered orders via `fetchCustomerOrdersPage` when no `orderId` is passed) + `fetchRefundDestinations()` when authenticated & online.
- Derive authoritative flow eligibility (`canUseFoodIssue`, `canUseClothingReturn`, `eligibilityMessage`, default flow).
- Manage affected items & return quantities (`1..orderedQty`), reason selection, description, photo evidence state (pick via `expo-image-picker`, upload immediately, per-photo `retryPhotoUpload(localId)`, `removePhoto(localId)`), inline refund destination creation, validation errors, `Idempotency-Key` preservation across submit retries, cache invalidation (`['customer', 'support']`, `['customer', 'orders']`), and `401` session cleanup.

### Batch 3 — UI Components
Create under `frontend/apps/customer/src/features/support/components/`:
1. `ReportIssueHeader.tsx`: Sticky header with `←` circular back button, flow-aware title (`Report Order Issue` / `Clothing Return Request` / `General Support`), and subtitle (`Order #ref • Outlet` or general subtitle).
2. `AffectedItemsSelector.tsx`: Selectable order item cards (`surfaceContainerLow`, `primary` active border, `56×56` `expo-image`, checkmark, optional quantity stepper for multi-qty clothing returns, `"Attempt X of 2"` metadata) + clean Delivered Order selector when no `orderId` is bound yet.
3. `SelectReasonSheet.tsx`: Accessible modal bottom sheet (`FilterSortSheet` pattern) replacing HTML `<select>`.
4. `EvidencePhotoUploader.tsx`: Horizontal strip of `80×80` tiles rendering Uploaded (thumbnail + check + remove), Uploading (spinner + `"Uploading"`), Upload failed (`colors.error` outline + `"Retry"`), and dashed `"Add"` tile, with live header status text.
5. `RefundDestinationPicker.tsx`: `surfaceContainerLow` `"Refund destination"` (`"If eligible"`) card with masked saved radio cards (`monoMd` + `"Selected"`) and inline `"Add new UPI ID or Bank Account"` creator form using `<LahmInput />` (never mutating existing destinations).

### Batch 4 — Screen, Route Registration & Cross-Screen Wiring
1. Create `frontend/apps/customer/src/features/support/screens/ReportIssueScreen.tsx` & `frontend/apps/customer/src/app/support/report.tsx`:
   - Handle Guest gate, Loading, Order Eligibility Banner, Form (`KeyboardAvoidingView`), Submit Failed `LahmBanner` (form preserved!), Submitted Confirmation `LahmBanner` (`"Our team will review your request..."` + guarded `"Track request status"`), Submit CTA, and disclaimer.
2. Update `frontend/apps/customer/src/app/_layout.tsx` to register `<Stack.Screen name="support/report" />`.
3. Update `SupportOrderHelpScreen.tsx` (`CUS-SUPPORT-001`) action triggers (`+ New issue`, `Report order issue`, topic rows) to navigate cleanly to `/support/report` where appropriate (preserving `OrderDetailScreen` `"Report issue / Request return"` hook if already present).
4. Run `npx tsc --noEmit` and ESLint in `frontend/apps/customer`, compare visually (Light & Dark) against `lahm_report_issue_return_refund.html`, and report changed files, validation output, and backend endpoint assumptions honestly.
