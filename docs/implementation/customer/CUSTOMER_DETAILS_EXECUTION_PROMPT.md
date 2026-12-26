# Execution Prompt: Implement Lahm Customer Details Screen (`CUS-PROFILE-001`)

## Role & Mission
You are the **UI Execution Agent** implementing **Required Customer Details (`CUS-PROFILE-001`, `/auth/customer-details`)** in `frontend/apps/customer`, extending the existing `src/features/auth/` module cleanly.

**Read first before editing any file:**
1. `docs/implementation/customer/CUSTOMER_DETAILS_IMPLEMENTATION_PLAN.md`
2. `AGENTS.md`
3. `design_phase_outputs/lahm_cross_application_design_system (2).md`
4. `frontend/apps/customer/src/features/auth/screens/OtpVerificationScreen.tsx`
5. `frontend/apps/customer/src/features/auth/components/CartPreservationBanner.tsx`
6. `frontend/apps/customer/src/features/auth/services/auth.service.ts`

## Stitch Design Reference (Read-Only)
- **Project:** `Lahm` (`6200892111371167617`)
- **Screen:** `Lahm — Customer Details` (`node_16544468173778926949`, `390×884 MOBILE`)
- **Local HTML Ref:** `design_phase_outputs/ui_designs/customer/lahm_customer_details.html`
- **Design System Asset:** `assets/canvas_node_node_262284660945929843`
- *MCP note:* If `StitchMCP` is online, make at most **1** read-only call; if unavailable, rely on local HTML and report honestly. **Do NOT modify or regenerate any Stitch screen.**

## Non-Negotiable Rules
1. **Strict TypeScript:** Zero `any`, zero `@ts-ignore`, zero unsafe casts.
2. **Reuse Existing Auth Foundations (Zero Duplication):** Reuse `AuthHeader`, `CartPreservationBanner` (extend `variant` to `'phone' | 'otp' | 'details'`), `tokenStorage.service.ts`, `usePhoneOtpFlowStore`, `maskIndianPhoneE164`, `LahmInput`, `LahmButton`, `LahmText`, `LahmBanner`.
3. **SRS Full-Name Validation (`CUS-F01`/`CUS-F02` — Fixes Stitch HTML Bug!):**
   - Single `Full name` field (no First/Last split).
   - Trim whitespace; reject whitespace-only; enforce **2 to 100 characters** (`trimmed.length >= 2 && trimmed.length <= 100`).
   - **MUST allow spaces, hyphens, and non-Latin writing systems (e.g., Tamil, Arabic, Hindi)!** Do NOT copy Stitch HTML's Latin-only `!/[a-zA-Z]/` check.
4. **Immutable Verified Phone (`CUS-002`):** Display masked verified mobile number (`+91 ••••••XXXX`) + teal `Verified` badge strictly **read-only**.
5. **Zero Fake Data / Zero Invented Endpoints:**
   - Never hardcode `"Cedar & Hearth · Adyar (₹380)"` — reuse `CartPreservationBanner` reading `useGuestCartStore` (auto-hidden when empty).
   - Only call documented endpoints: `PATCH /api/v1/customer/profile` (`{ fullName }`), optional `GET /api/v1/customer/profile` / `GET /api/v1/auth/me`, and `GET /api/v1/customer/cart` (post-save conflict check).
   - Offline / backend unconfigured / `401` expired session: handle honestly, queue nothing, never fake save success!
   - Post-save cart check: **NEVER auto-merge** guest & server carts — guard cleanly for `CUS-CART-002` if both have items!
6. **No Hardcoded Design Values:** `@lahm/tokens` & `useLahmTheme()` only; full **Light & Dark** mode; `44×44` min touch targets.
7. **Preserve Git State & Minimal Scope:** Do NOT revert unrelated pre-existing uncommitted deletions. Do NOT build `CUS-CART-002` or Account profile editing.

## Approved Visual Structure (Match Stitch `node_16544468173778926949`)
1. **Header (`AuthHeader`):** `44×44` circular back button, centered `Satisfy` `Lahm` wordmark, `44px` spacer.
2. **Heading:** Eyebrow `"Complete checkout profile"` (or `"Complete your profile"` for `account` context), `displayLgMobile` `"A little about you"`, subtitle `"Add your full name so the outlet and delivery partner can identify your order."`.
3. **Read-Only Verified Phone:** Label `"Verified mobile number"`, `surfaceContainerLow` + `1px` `outlineVariant` box (`height: 48`, `radii.default`) showing masked phone (`tabularNums`) + teal `verified` icon + `"Verified"`.
4. **Form:** `LahmInput` (`label="Full name"`, `placeholder="Enter your full name"`, `maxLength={100}`, inline validation error), error `LahmBanner` with `Retry` on save failure, primary `Continue` `LahmButton` (`minHeight: 48`, `loading` `"Saving details..."` + tap lock).
5. **Bottom Assurance Card (`CartPreservationBanner` `variant="details"`):** Shown ONLY when guest cart is non-empty.

## Implementation Batches (Execute Sequentially)
1. **Batch 1 — Validation & API:** Add `validateCustomerFullName` + profile types to `src/features/auth/types/auth.types.ts`; add `fetchCustomerProfile` & `updateCustomerProfile` to `src/features/auth/services/auth.service.ts`.
2. **Batch 2 — Hook & Banner:** Extend `CartPreservationBanner.tsx` (`'details'` variant); create `src/features/auth/hooks/useCustomerDetails.ts`.
3. **Batch 3 — Screen & Route:** Create `src/features/auth/screens/CustomerDetailsScreen.tsx` and `src/app/auth/customer-details.tsx` (handle unauthenticated guard, loading, validation, submit failure+Retry, 401 expiry, offline refusal, cart-conflict guard, Light & Dark).
4. **Batch 4 — Wire OTP Handoff:** Update `OtpVerificationScreen.tsx` so `outcome === 'needs_profile'` pushes `/auth/customer-details`.
5. **Batch 5 — Verify & Compare vs Stitch:** Run `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`) & `npm --prefix frontend/apps/customer run lint`; verify zero `any`, zero hardcoded hexes, zero `/[a-zA-Z]/` Latin-only check, zero hardcoded `"Cedar & Hearth"`; compare Light & Dark vs Stitch.

## Required Final Report
1. Summary of implemented behavior (validation fix, read-only phone, API/error/401 handling, OTP handoff, post-save cart check).
2. Exact list of files created/modified.
3. Exact commands executed & pass/fail results (`build`, `lint`, static checks).
4. Visual comparison vs Stitch (Light & Dark) and any deviations.
5. Unresolved dependencies (`CUS-CART-002`, live backend) and confirmation unrelated git deletions were untouched.
