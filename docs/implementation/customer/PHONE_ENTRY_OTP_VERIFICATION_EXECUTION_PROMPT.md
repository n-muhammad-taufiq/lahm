# Execution Prompt: Implement Lahm Customer Phone Number Entry (`CUS-AUTH-001`) & OTP Verification (`CUS-AUTH-002`)

## Role & Mission
You are the **UI Execution Agent** implementing the 2-step **Customer Authentication Screens** in `frontend/apps/customer`:
1. **Phone Number Entry (`CUS-AUTH-001`, `/auth/phone`)**
2. **OTP Verification (`CUS-AUTH-002`, `/auth/otp`)**

**Read first before editing any file:**
1. `docs/implementation/customer/PHONE_ENTRY_OTP_VERIFICATION_IMPLEMENTATION_PLAN.md`
2. `AGENTS.md`
3. `design_phase_outputs/lahm_cross_application_design_system (2).md`
4. `frontend/apps/customer/MOBILE-DESIGN.md`
5. `frontend/apps/customer/src/features/cart/stores/useGuestCartStore.ts`
6. `frontend/apps/customer/src/features/home/stores/useCustomerHomeStore.ts`

## Stitch Design References (Read-Only)
- **Project:** `Lahm` (`6200892111371167617`)
- **Screen 1:** `Lahm — Phone Number Entry` (`node_13232657451202245153`, `390×884 MOBILE`) — `design_phase_outputs/ui_designs/customer/lahm_phone_number_entry.html`
- **Screen 2:** `Lahm — OTP Verification` (`node_1708425787038022414`, `390×884 MOBILE`) — `design_phase_outputs/ui_designs/customer/lahm_otp_verification.html`
- **Design System Asset:** `assets/canvas_node_node_262284660945929843`
- *MCP note:* If `StitchMCP` is online, make at most **1** read-only call per screen; if unavailable, rely on the two local HTML exports above and report honestly. **Do NOT modify or regenerate any Stitch screen.**

## Non-Negotiable Rules
1. **Strict TypeScript:** Zero `any`, zero `@ts-ignore`, zero unsafe casts.
2. **Auth Architecture (`API Design §3.1`, `MAD-014`):** Follow backend-managed SMS OTP (`/api/v1/auth/otp/request`, `/api/v1/auth/otp/verify`, `/api/v1/auth/refresh`, `/api/v1/auth/logout`, `/api/v1/auth/me`) — do **NOT** wire Firebase Phone Auth / reCAPTCHA (`flow/authentication.md` reflects the deleted v0 prototype). Store access & refresh tokens strictly in already-installed **`expo-secure-store`**; never log OTP codes, tokens, or full PII.
3. **Zero Fake Data / Zero Fake Success:**
   - **Never** hardcode `"Cedar & Hearth · Adyar (₹380)"` in the bottom cart card — derive dynamically from `useGuestCartStore` (`outletName` + `formatInrPrice(getGuestSubtotal(items))`) and hide when cart is empty!
   - **Never** navigate from `/auth/phone` to `/auth/otp` if `POST /auth/otp/request` fails, is offline, or `EXPO_PUBLIC_API_URL` is unset (`OTP-007`: never claim SMS was delivered without server confirmation).
   - **Never** simulate a fake valid OTP login!
4. **No Hardcoded Design Values:** Use `@lahm/tokens` and `useLahmTheme()` exclusively; reuse `LahmText`, `LahmButton`, `LahmBanner`, `formatInrPrice`. Full **Light & Dark** mode (system default).
5. **Strict Lahm OTP & Cart Rules (`OTP-001`–`OTP-010`, `CUS-001`, `CUS-F07`):**
   - Phone validation: India `+91`, strip non-digits, 10 digits `/^[6-9]\d{9}$/`, inline error below input (`accessibilityLiveRegion="polite"`). No fake international dropdown — clean `IN +91` badge (`48px` tall).
   - OTP boxes: 6 digits, `FiraCode_500Medium`, `tabularNums`, auto-advance, backspace to previous box when empty, 6-digit paste, SMS autofill (`textContentType="oneTimeCode"`, `autoComplete="sms-otp"`).
   - **30-second resend cooldown** calculated with `Date.now()` timestamps (survives brief app backgrounding); `"Code expires in 5 minutes."` helper; handles `429` rolling limit (5 req / 15 min) and 5-attempt lock errors cleanly.
   - **Offline:** Show error notice, queue nothing.
   - **Post-OTP Cart Rule:** Wire token getter into `setHomeAccessTokenProvider` & `setStorefrontAccessTokenProvider`, set `useCustomerHomeStore.setAuthenticated(true)`, invalidate auth queries. **NEVER auto-merge guest & server carts!** If `isNewUser`/missing `fullName` (`CUS-PROFILE-001`) or both carts non-empty (`CUS-CART-002`), show an honest guarded state until those screens are built.
6. **Preserve Git State & Minimal Scope:** Do NOT revert unrelated pre-existing uncommitted deletions. Do NOT build `CUS-PROFILE-001` or `CUS-CART-002`.

## Approved Visual Structure
### Phone Number Entry (`/auth/phone`, `node_13232657451202245153`)
- Header: `44×44` circular back button (`surfaceContainerLow`), centered `Lahm` wordmark (`Satisfy_400Regular`, `28/32`, light `#075C4B` / dark `primary`), `44px` spacer.
- Stage eyebrow (`"Checkout verification • Step 1 of 2"` or context-aware `"Account sign-in • Step 1 of 2"`), `displayLgMobile` title `"Verify your mobile number"`, subtitle.
- `"Mobile number"` label + row (`IN +91` `48px` pill + `48px` numeric input, `tabularNums`) + inline validation error + request error `LahmBanner` + primary **`Send OTP`** `LahmButton` (`minHeight: 48`, `loading` + tap lock).
- Bottom cart assurance card (`surfaceContainerLow`, `radii.md`, `bag-outline` icon) shown ONLY when guest cart has items.

### OTP Verification (`/auth/otp`, `node_1708425787038022414`)
- Header: Same `44×44` circular back button + centered `Lahm` wordmark + `44px` spacer.
- Stage eyebrow (`"Checkout verification • Step 2 of 2"`), `displayLgMobile` title `"Enter verification code"`, subtitle `"Sent via SMS to +91 ••••••XXXX"` + `Change number` (`44×44` hit target → back to `/auth/phone`).
- `"6-digit verification code"` label + 6 `Fira Code` boxes (`height: 52`, `gap: 8`, `tabularNums`) + `"Code expires in 5 minutes."` + error `LahmBanner` + primary **`Verify & Continue`** `LahmButton` (`minHeight: 48`, `loading` + tap lock) + resend row (`"Resend code in 30s"` `tabularNums` / `"Did not receive the SMS?"` + **`Resend OTP`** button).
- Bottom dynamic cart assurance card (only when guest cart has items).

## Implementation Batches (Execute Sequentially)
1. **Batch 1 — Types, Token Store & Service (`src/features/auth/`):** `types/auth.types.ts`, `services/tokenStorage.service.ts` (`expo-secure-store` + Home/Storefront token wiring), `services/auth.service.ts`.
2. **Batch 2 — Auth Hook:** `hooks/usePhoneOtpAuth.ts` (timestamp-based 30s cooldown, offline refusal, error mapping, post-OTP checks).
3. **Batch 3 — Components (`src/features/auth/components/`):** `AuthHeader.tsx`, `CartPreservationBanner.tsx`, `OtpCodeInput.tsx`.
4. **Batch 4 — Screens & Routes:** `PhoneEntryScreen.tsx`, `OtpVerificationScreen.tsx`, `src/app/auth/phone.tsx`, `src/app/auth/otp.tsx`.
5. **Batch 5 — Entry Wiring *(if approved)*:** Wire guest `Place Order` (when Cart exists) or Account sign-in trigger to `/auth/phone`.
6. **Batch 6 — Verify & Compare vs Stitch:** Run `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`), `npm --prefix frontend/apps/customer run lint`; confirm zero `any`, zero hardcoded hexes, zero hardcoded `"Cedar & Hearth"`, zero logged tokens/OTPs, zero Firebase reCAPTCHA; compare Light & Dark vs Stitch HTMLs.

## Required Final Report
1. Summary of implemented behavior (auth API wiring, `expo-secure-store`, 30s cooldown, OTP UX, post-OTP routing guards).
2. Exact list of files created/modified.
3. Exact commands executed & pass/fail results (`build`, `lint`, static checks).
4. Visual comparison vs Stitch (Light & Dark) and any deviations.
5. Unresolved dependencies (`CUS-PROFILE-001`, `CUS-CART-002`, live backend) and confirmation unrelated git deletions were untouched.
