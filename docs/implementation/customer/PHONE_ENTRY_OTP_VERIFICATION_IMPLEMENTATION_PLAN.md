# Lahm Customer Phone Number Entry (`CUS-AUTH-001`) & OTP Verification (`CUS-AUTH-002`) — Implementation Plan

> **Planning-Only Deliverable.** No application source files have been modified and no Stitch designs have been altered or regenerated. Approval is required before running the Execution Agent.

## Plain-English Overview (For Quick Review)

**What these two screens do:** When a guest customer taps **Place Order** in Cart (or signs in from Account), they go through a clean 2-step SMS verification flow:
1. **Step 1 — Phone Number Entry (`CUS-AUTH-001`):** Enter a 10-digit Indian mobile number (`IN +91`) and tap **Send OTP**, while seeing a reassuring banner that their shopping cart is safely preserved.
2. **Step 2 — OTP Verification (`CUS-AUTH-002`):** Enter the 6-digit SMS code (with auto-advance, paste/SMS autofill, 30-second resend timer, and 5-minute code expiry), tap **Verify & Continue**, and return seamlessly to complete checkout.

**Current state in the repo:** Neither screen or route exists yet (`src/app/auth/` is missing, `packages/api` has no auth endpoints wired, and `expo-secure-store` is installed but unused). Older `flow/authentication.md` describes a deleted Firebase Phone Auth prototype, whereas Lahm's approved design docs (`API & Integration Design`, `Database Design`, `SRS`) specify backend-managed SMS OTP.

**What we are building:** Both linked screens in **Light & Dark mode**, backed by `expo-secure-store` for token safety, enforcing all Lahm OTP rules (30s resend cooldown, 5 requests / 15 min, 5 wrong tries, no auto-merging of guest + account carts), and **zero fake OTPs or hardcoded cart summaries**.

---

## Architecture Summary (For Product Owner Review)

- **Auth Strategy Resolution (Critical):** `API & Integration Design §3.1`, `Database Design`, and `SRS OTP-001`–`OTP-011` take precedence over older `flow/authentication.md` (Firebase prototype deleted from git). We implement against the **documented backend SMS OTP endpoints** (`/api/v1/auth/otp/request`, `/api/v1/auth/otp/verify`, `/api/v1/auth/refresh`, `/api/v1/auth/logout`, `/api/v1/auth/me`) without adding Firebase reCAPTCHA hacks.
- **Backend enforces all limits:** Resend cooldown (30s), rolling cap (5 OTP requests / 15 min across all devices), attempt cap (5 wrong tries), and 5-minute TTL are all enforced authoritatively by the server; the client mirrors the 30s countdown and handles `429` / `401` / `422` errors honestly.
- **Zero-Data-Loss Cart Rule:**
  - The bottom assurance card reads the **real** guest cart (`useGuestCartStore`: `outletName` + `formatInrPrice(subtotal)`) and hides cleanly if empty.
  - On verified login, **NEVER auto-merge** guest and server carts! If both have items, route to `CUS-CART-002` (guarded until built); if user is missing `fullName`, route to `CUS-PROFILE-001` (guarded until built).
- **Secure Storage (`MAD-014`):** Access & refresh tokens are stored in **`expo-secure-store`** (never logged to console or stored in plain Zustand/AsyncStorage).

### Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    subgraph App["Customer App (Phone)"]
        PH["Step 1: Phone Entry (/auth/phone)"]
        OTP["Step 2: OTP Verification (/auth/otp)"]
        GUEST["Guest Cart (useGuestCartStore - Read-Only Assurance)"]
        SEC["Secure Token Store (expo-secure-store)"]
        HOME["Home Store (setAuthenticated + Query Invalidation)"]
        NEXT["Next Route: Profile (CUS-PROFILE-001) / Cart Choice (CUS-CART-002) / Cart"]
    end

    subgraph Shared["Shared Packages"]
        TOK["@lahm/tokens"]
        COMP["@lahm/ui (LahmText, LahmButton, LahmBanner)"]
        API["@lahm/api (Auth Client & Token Injection)"]
    end

    subgraph Backend["Lahm Backend (Not Live Yet)"]
        REQ["POST /api/v1/auth/otp/request"]
        VER["POST /api/v1/auth/otp/verify"]
        REF["POST /api/v1/auth/refresh & GET /auth/me"]
    end

    TOK --> COMP --> PH
    TOK --> COMP --> OTP
    GUEST --> PH
    GUEST --> OTP
    PH -->|"Request OTP"| API --> REQ
    OTP -->|"Verify 6 digits"| API --> VER
    VER -->|"Store JWTs"| SEC
    VER --> HOME --> NEXT
    SEC --> API --> REF
```

### User-Flow Diagram

```mermaid
flowchart TD
    IN["From Cart Place Order (Guest) or Account Sign-In"] --> PH["Step 1: Phone Number Entry"]
    PH -->|"Invalid 10-digit IN number"| VAL["Inline Validation Error"]
    PH -->|"Send OTP (Valid)"| REQ["POST /auth/otp/request"]
    REQ -->|"429 / Network / Provider Fail"| PERR["Inline Error Banner (Never claim sent)"]
    REQ -->|"200 OK"| OTP["Step 2: OTP Verification (30s Cooldown Starts)"]
    OTP -->|"Change number / Back"| PH
    OTP -->|"Resend (After 30s)"| REQ
    OTP -->|"Enter 6 digits -> Verify & Continue"| VER["POST /auth/otp/verify"]
    VER -->|"Wrong / Expired / 5-Attempt Lock"| OERR["Inline Error Banner"]
    VER -->|"Success + Save Tokens"| CHK{"Profile & Cart Check"}
    CHK -->|"Needs Full Name"| PROF["Route to CUS-PROFILE-001 (Guarded)"]
    CHK -->|"Both Guest & Server Carts Non-Empty"| MERGE["Route to CUS-CART-002 (No Auto-Merge!)"]
    CHK -->|"Ready"| DONE["Return to Cart / Destination"]
```

---

## 1. Scope & Objectives
- **Application:** Customer App (`frontend/apps/customer`).
- **Screens (Combined 2-Step Auth Flow):**
  1. **Phone Number Entry** (`CUS-AUTH-001`, P0) — route `/auth/phone`
  2. **OTP Verification** (`CUS-AUTH-002`, P0) — route `/auth/otp`
- **Entry Points:** Cart & Checkout `Place Order` (when guest), Account tab sign-in (future).
- **Exit Points:** Back arrow / Android back (returns to Cart/previous without losing guest cart); `Change number` (returns from OTP to Phone Entry preserving phone input); Post-verify handoff (`CUS-PROFILE-001`, `CUS-CART-002`, or `/cart`, safely guarded where target screens aren't built yet).
- **No Tab Bar:** Full-screen auth stack flow.
- **Out of Scope:** `CUS-PROFILE-001` (Required Customer Details), `CUS-CART-002` (Guest/Account Cart Choice), phone-number editing (prohibited in v1 per `CUS-002`), Firebase reCAPTCHA webview, email/password login (not Customer launch scope).

---

## 2. Repository Findings (Verified Current State)

| Area | Verified Finding | Classification |
| --- | --- | --- |
| **Stack & SDK** | Expo `58.0.22`, React `19.3.0`, RN `0.88.1`, TS `~6.0.3`, NativeWind `^4.2.6`, Expo Router `~58.0.29` | Confirmed |
| **Secure Storage** | `expo-secure-store` (`~58.0.2`) is **installed** in `apps/customer/package.json` & listed in `app.json` plugins | Confirmed (Use!) |
| **Existing Auth Routes** | None — `src/app/auth/` does **not** exist yet | Confirmed |
| **Existing Auth API** | `frontend/packages/api/src/` only has `httpClient.ts` & `queryClient.ts` (no auth service yet; old Firebase files were deleted) | Confirmed |
| **Token Injection Hooks** | `homeDiscovery.service.ts` (`setHomeAccessTokenProvider`) & `storefront.service.ts` (`setStorefrontAccessTokenProvider`) & `useCustomerHomeStore.setAuthenticated` already expect a shared token provider! | Confirmed (Wire cleanly!) |
| **Guest Cart Store** | `useGuestCartStore` exposes `outletName`, `items`, `getGuestSubtotal` for the bottom assurance banner | Confirmed (Reuse!) |
| **Fonts** | `Satisfy_400Regular` (wordmark), `Manrope_400/500/600/700`, `FiraCode_500Medium` (`monoMd`) are loaded in `_layout.tsx` | Confirmed |
| **Backend Status** | `backend/src/` is still the NestJS starter skeleton (zero live endpoints) | Confirmed |
| **Testing & Git** | `tsc --noEmit` & `expo lint` available; **no Jest/RNTL runner installed**. Preserve unrelated git deletions | Confirmed |

---

## 3. Stitch Project & Screen References (Read-Only)

| Reference | Identifier / Path | Retrieval Status |
| --- | --- | --- |
| **Stitch Project** | `Lahm` — Project ID: `6200892111371167617` | Verified earlier |
| **Screen 1** | `Lahm — Phone Number Entry` — ID: `node_13232657451202245153` (`390×884`, `MOBILE`, `DESIGN`) | Verified earlier; [lahm_phone_number_entry.html](file:///c:/Users/afriq/Documents/company/project-lahm/design_phase_outputs/ui_designs/customer/lahm_phone_number_entry.html) inspected in full (257 lines) |
| **Screen 2** | `Lahm — OTP Verification` — ID: `node_1708425787038022414` (`390×884`, `MOBILE`, `DESIGN`) | Verified earlier; [lahm_otp_verification.html](file:///c:/Users/afriq/Documents/company/project-lahm/design_phase_outputs/ui_designs/customer/lahm_otp_verification.html) inspected in full (334 lines) |
| **Stitch MCP Status** | `StitchMCP` not mounted in current restarted session | Reported honestly per Stitch MCP §6; verified via full local HTMLs + uploaded screenshot (`media_1797990128784_844a0f97.png`) |
| **Dark Mode Variants** | Not present in Stitch | Derive strictly from `@lahm/tokens` `darkTheme` |

---

## 4. Relevant Requirements & Conflicts

### Confirmed Rules (`SRS CUS-001/002`, `CUS-F01`, `OTP-001`–`OTP-011`, `API §3.1`, `MAD-014`)
- **Unified Login/Register (`CUS-001`):** Single mobile-number flow; no separate Sign Up vs Log In entry screens.
- **Immutable Phone (`CUS-002`):** Verified phone number cannot be changed after account creation in v1.
- **OTP Policy (`OTP-001`–`OTP-010`, `API §3.1`):**
  - **5-minute** OTP validity (`OTP-002`)
  - **30-second** resend cooldown (`OTP-003`)
  - Max **5 OTP requests per phone per rolling 15-minute window** (`OTP-004`, `OTP-008`, enforced across all devices `OTP-009`)
  - Max **5 incorrect verification attempts** per issued OTP (`OTP-005`, `OTP-010`)
  - New OTP immediately invalidates prior OTP (`OTP-006`)
  - **Never claim OTP delivered unless API confirms** (`OTP-007`) — show honest delay/error notice on failure
  - IP-based rate limiting (`OTP-011`) **deferred**
- **No Auto-Merge (`CUS-F07`, `MAD`):** Guest cart preserved locally; if account cart also has items post-OTP, never auto-merge — route to `CUS-CART-002` for explicit choice.
- **Security (`AGENTS.md §10`, `MAD-014`):** Store tokens in `expo-secure-store`; never log OTP codes, raw tokens, or full phone PII; handle session expiry & revocation (`POST /auth/refresh`, `POST /auth/logout`).

### Conflicts / Gaps Flagged
1. **Firebase Phone Auth (`flow/authentication.md`) vs Backend SMS OTP (`API Design §3.1` / `DB` / `SRS`):** `flow/authentication.md` reflects deleted v0 Firebase OTP files, while all approved Design Phase outputs (`API`, `DB`, `SRS`) specify provider-neutral server SMS OTP (`/auth/otp/request`, `/auth/otp/verify`, `otp_challenges`, `auth_sessions`). **Resolution:** Implement the approved `API Design §3.1` REST contract and keep `auth.service.ts` clean (do NOT wire Firebase SDK/reCAPTCHA).
2. **Hardcoded Cart Text in Stitch HTML:** Both Stitch HTML files hardcode `"Cedar & Hearth · Adyar (₹380)"` in the bottom cart card. **Fix:** Bind dynamically to `useGuestCartStore` (`outletName` + `getGuestSubtotal`) and hide/adapt cleanly when entered with an empty cart!
3. **Country Code `<select>` (`IN +91`):** Stitch renders an HTML `<select>` with only `IN +91`. On React Native, use a clean native `IN +91` selector pill (non-editable `+91` launch indicator matching Chennai/India launch `PLT-003`/`PLT-005`, without a broken fake dropdown!).
4. **Unbuilt Post-OTP Destinations:** `CUS-PROFILE-001` (Required Customer Details) and `CUS-CART-002` (Guest/Account Cart Choice) do not exist yet — wire clean navigation checks/guards and state flags for both!
5. **Unverified Return Context:** If user enters `/auth/phone` from Account rather than Cart, `Checkout verification • Step 1 of 2` eyebrow copy should adapt cleanly (e.g., `params.context === 'account' ? 'Account sign-in • Step 1 of 2' : 'Checkout verification • Step 1 of 2'`).

---

## 5. Screen Structure

### Screen 1: Phone Number Entry (`/auth/phone`, Stitch `node_13232657451202245153`)
1. **Header (`surface`, no bottom divider in Stitch):** Left `44×44` circular back button (`surfaceContainerLow`, `arrow_back`), Centered **`Lahm`** wordmark (`brandWordmark`, `Satisfy_400Regular`, light `#075C4B` / dark `colors.primary`), Right `44px` spacer.
2. **Stage & Heading:** Eyebrow `"Checkout verification • Step 1 of 2"` (`labelSm`, `primaryHover`/`primary`), Title `"Verify your mobile number"` (`displayLgMobile`, `26/32`), Subtitle `"We will send a one-time verification code (OTP) by SMS so you can place your order."` (`bodyMd`, `onSurfaceVariant`).
3. **Phone Form:**
   - Label `"Mobile number"` (`labelSm`, `onSurface`).
   - Row (`gap: 8`): Country pill (`IN +91`, `height: 48`, `surfaceContainerLow`, `1px` `outlineVariant`, `radii.default`) + 10-digit numeric input (`flex: 1`, `height: 48`, `surfaceContainerLow`, `1px` `outlineVariant`, focused `2px` `colors.primary`, error `colors.error`, `tabularNums`, placeholder `"10-digit mobile number"`).
   - Inline validation error (`bodySm`, `colors.error`, `accessibilityLiveRegion="polite"`).
   - Request / 429 rate-limit / offline error banner (`LahmBanner` `tone="error"` / `"warning"`).
   - Primary **`Send OTP`** `LahmButton` (`minHeight: 48`, `loading` `"Sending OTP..."` + tap lock).
4. **Bottom Cart Assurance Card (only when guest cart has `items.length > 0`):** `surfaceContainerLow`, `radii.md`, `bag-outline` (`primaryHover`/`primary`), dynamic text: `` `Your cart from ${outletName} (${formatInrPrice(subtotal)}) is preserved and will continue straight to order placement after verification.` ``

### Screen 2: OTP Verification (`/auth/otp`, Stitch `node_1708425787038022414`)
1. **Header:** Identical `44×44` back button, centered **`Lahm`** wordmark, `44px` spacer.
2. **Stage & Heading:** Eyebrow `"Checkout verification • Step 2 of 2"` (`labelSm`, `primaryHover`/`primary`), Title `"Enter verification code"` (`displayLgMobile`), Row with `"Sent via SMS to "` + masked E.164 (`+91 ••••••4821`, `tabularNums`, `labelLg`/`labelSm`) + **`Change number`** teal link (`44px` min hit target via `hitSlop`, goes back to `/auth/phone`).
3. **6-Digit OTP Input:**
   - Label `"6-digit verification code"` (`labelSm`).
   - 6 equal boxes (`flex: 1`, `height: 52`, `gap: 8`, `surfaceContainerLow`, `1px` `outlineVariant`, focused `2px` `colors.primary`, `FiraCode_500Medium`, centered, `tabularNums`). Handles single digit entry + auto-advance, backspace back-step, 6-digit paste, and OS SMS autofill (`textContentType="oneTimeCode"`, `autoComplete="sms-otp"`).
   - Caption `"Code expires in 5 minutes."` (`bodySm`, `onSurfaceVariant` — highlights warning/error if 5-min expiry elapses while open!).
   - Inline error `LahmBanner` (`tone="error"`, `accessibilityLiveRegion="polite"`): incomplete 6 digits, wrong code, expired code, attempts exhausted, network/backend unconfigured error.
   - Primary **`Verify & Continue`** `LahmButton` (`minHeight: 48`, `loading` `"Verifying..."` + tap lock).
   - **Resend Row:** Left countdown `"Resend code in {N}s"` (`tabularNums`, switches to `"Did not receive the SMS?"` at `0`); Right **`Resend OTP`** button (`disabled` during 30s cooldown, `loading` while resending, resets 30s cooldown & clears OTP boxes on confirmed success).
4. **Bottom Cart Assurance Card (only when guest cart has `items.length > 0`):** Dynamic `` `After verification, your cart from ${outletName} (${formatInrPrice(subtotal)}) continues directly to checkout.` ``

---

## 6. Component Architecture

- **Reuse from `@lahm/ui`:** `LahmText`, `LahmButton`, `LahmBanner`, `useLahmTheme()`.
- **Reuse from Customer App:** `useGuestCartStore`, `useCustomerHomeStore`, `formatInrPrice`, `@lahm/api` (`createLahmApiClient`, `requestApiData`, `LahmApiError`, `isApiConfigured`).
- **New Auth Foundations (`src/features/auth/` + routes `src/app/auth/`):**
  1. `types/auth.types.ts` — strict TS (`OtpRequestPayload`, `OtpRequestResponse`, `OtpVerifyPayload`, `AuthSessionResponse`, `AuthUser`, `OtpPurpose`, zero `any`).
  2. `services/tokenStorage.service.ts` — `expo-secure-store` wrapper (`saveTokens`, `getAccessToken`, `getRefreshToken`, `clearTokens`) + single token-wiring helper calling `setHomeAccessTokenProvider`, `setStorefrontAccessTokenProvider`, and `useCustomerHomeStore.setAuthenticated`!
  3. `services/auth.service.ts` — documented endpoints (`/auth/otp/request`, `/auth/otp/verify`, `/auth/refresh`, `/auth/logout`, `/auth/me`) + E.164 formatter (`+91XXXXXXXXXX`) + phone masker (`+91 ••••••4821`).
  4. `hooks/usePhoneOtpAuth.ts` — manages draft phone number, 30s resend cooldown timestamp (survives brief re-renders cleanly), 5-min expiry tracking, attempt/rate-limit error mapping, `Send OTP` & `Verify & Continue` & `Resend OTP` mutations, offline refusal, and post-verify decision flags (`requiresProfileCompletion`, `requiresCartChoice`).
  5. `components/AuthHeader.tsx` — `44×44` circular back button + centered `Satisfy` `Lahm` wordmark.
  6. `components/CartPreservationBanner.tsx` — dynamic guest cart assurance card (auto-hidden when cart empty).
  7. `components/OtpCodeInput.tsx` — accessible 6-box `Fira Code` OTP input with paste, SMS autofill, backspace navigation, and focus ring.
  8. `screens/PhoneEntryScreen.tsx` & `screens/OtpVerificationScreen.tsx` + routes `src/app/auth/phone.tsx` & `src/app/auth/otp.tsx`.

---

## 7. Design-System Specifications

| Element | Approved Token / Value |
| --- | --- |
| Surface / Dividers | `colors.surface` (`#FFFFFF` / `#111413`), `1px` `colors.outlineVariant` |
| Back button | `44×44` circle, `colors.surfaceContainerLow`, `radii.full` |
| `Lahm` wordmark | `LahmText` `brandWordmark` (`Satisfy_400Regular`, `28/32`), light `#075C4B`, dark `colors.primary` |
| Eyebrow | `labelSm` (`12/16`, `600`), light `colors.primaryHover`, dark `colors.primary` |
| Page headline | `displayLgMobile` (`26/32`, `700`, `colors.onSurface`) |
| Body / Helper | `bodyMd` (`14/20`, `onSurfaceVariant`) / `bodySm` (`12/16`, `onSurfaceVariant`) |
| Country pill & Phone input | `height: 48`, `colors.surfaceContainerLow`, `1px` `colors.outlineVariant` (`2px` `colors.primary` focus / `colors.error` error), `radii.default` (`8`), `tabularNums` |
| 6 OTP boxes | `height: 52`, `colors.surfaceContainerLow`, `1px` `outlineVariant`, `FiraCode_500Medium` (`monoMd`/`titleMd`), `tabularNums`, `radii.default` (`8`) |
| Primary CTAs | `LahmButton` `variant="primary"`, `minHeight: 48`, `loading` + disabled tap lock |
| Assurance card | `colors.surfaceContainerLow`, `radii.md` (`12`), flat (zero shadow) |

---

## 8. Backend & API Dependencies

| Need | Documented Endpoint (`API §3.1`) | Live? | Rules / Notes |
| --- | --- | --- | --- |
| Request OTP | `POST /api/v1/auth/otp/request` | No | Body: `{ phoneE164, purpose }` → `{ expiresInSeconds?, resendCooldownSeconds? }`; handles `429` rolling limit (5/15m) & SMS failures |
| Verify OTP | `POST /api/v1/auth/otp/verify` | No | Body: `{ phoneE164, code, purpose, deviceId?, deviceLabel? }` → `{ accessToken, refreshToken, user, isNewUser, hasServerCart? }` |
| Refresh session | `POST /api/v1/auth/refresh` | No | Rotates refresh token stored in `expo-secure-store` |
| Logout | `POST /api/v1/auth/logout` | No | Revokes current session & clears `expo-secure-store` |
| Profile / Identity | `GET /api/v1/auth/me` | No | Hydrates auth identity + role context on app bootstrap |

---

## 9. Interaction & Navigation Matrix

| Control | Behavior | Edge Case |
| --- | --- | --- |
| Back button / Android back | Pops to Cart/previous (from OTP, returns to Phone keeping entered digits!) | Never discards guest cart |
| Phone input | Strips non-digits, caps at 10 digits, validates `/^[6-9]\d{9}$/` on submit, clears error on edit | Shows inline error & focuses input if invalid |
| `Send OTP` | Offline → `LahmBanner` error, queues nothing! Valid → disables button + spinner → calls `/auth/otp/request` → navigates to `/auth/otp?phone=...` ONLY on confirmed server response | Never navigates on 429 / network / backend-unconfigured error (`OTP-007`) |
| `Change number` (OTP) | Pops back to `/auth/phone` | `minHeight: 44` hitSlop |
| 6-box OTP input | Auto-advances, Backspace back-steps, paste fills up to 6 digits, SMS `oneTimeCode` fills cleanly | Keyboard `number-pad` |
| `Resend OTP` | Enabled after 30s (`0`s); calls `/auth/otp/request`, clears old boxes, restarts 30s cooldown (`OTP-006` invalidates old OTP!) | Shows 429 message if 5/15m limit reached |
| `Verify & Continue` | Requires 6 digits; offline → error banner, queues nothing; calls `/auth/otp/verify` → stores tokens in `expo-secure-store` → updates auth state & invalidates queries → routes cleanly (or shows guarded notice until `CUS-PROFILE-001`/`CUS-CART-002` exist!) | Handles wrong code, expired 5-min code, 5-attempt lockout, backend unconfigured |

---

## 10. Application States Covered
- Default clean form (Phone & OTP)
- Client validation error (invalid 10-digit IN mobile / `< 6` OTP digits)
- Loading / in-flight (`Send OTP`, `Verify & Continue`, `Resend OTP` — duplicate-tap locked)
- 30s resend cooldown active (`tabularNums` countdown, `Resend OTP` disabled) vs ready
- OTP expired (5-min server error or local timer warning + Resend prompt)
- Rate limit reached (`429` — 5 requests / 15 min) & incorrect attempts exhausted (5 tries)
- SMS delivery uncertainty / server error (`OTP-007` — never fake "Code sent!")
- Offline (`LahmBanner` error; queues nothing)
- Backend unconfigured (`EXPO_PUBLIC_API_URL` unset — honest error notice, zero fake login bypass!)
- Empty guest cart vs populated guest cart (dynamic outlet + subtotal assurance card)
- Light & Dark themes (system default + manual override)

---

## 11. Accessibility & Performance
- Every interactive control `>= 44×44` (`back`, `Change number`, `Resend OTP`, CTAs).
- OTP boxes grouped with `accessibilityLabel="Digit {i} of 6"`, paste & `oneTimeCode` autofill support.
- `accessibilityLiveRegion="polite"` on inline validation, rate-limit errors, and SMS expiry warnings.
- `KeyboardAvoidingView` + `ScrollView` (`keyboardShouldPersistTaps="handled"`).
- Timer cleanup on unmount (`clearInterval`) using timestamp diff (`Date.now()`) so backgrounding the app doesn't freeze the 30s countdown!

---

## 12. Implementation Sequence (6 Small Batches)

| Batch | Focus | Expected Files | Gate |
| --- | --- | --- | --- |
| **1** | Auth Types, SecureStore & Service | `src/features/auth/types/auth.types.ts`, `services/tokenStorage.service.ts`, `services/auth.service.ts` | Zero `any`, zero Firebase reCAPTCHA, zero logged secrets |
| **2** | Auth Hook | `src/features/auth/hooks/usePhoneOtpAuth.ts` | Timestamp-based 30s cooldown, offline refusal, error mapping, post-OTP routing check |
| **3** | Shared Auth Components | `AuthHeader.tsx`, `CartPreservationBanner.tsx`, `OtpCodeInput.tsx` | `@lahm/tokens`/`@lahm/ui` only; `44×44`; `Fira Code` + `Satisfy`; dynamic cart text |
| **4** | Phone Entry & OTP Screens + Routes | `PhoneEntryScreen.tsx`, `OtpVerificationScreen.tsx`, `src/app/auth/phone.tsx`, `src/app/auth/otp.tsx` | All §10 states wired; Light & Dark mode |
| **5** | Wire Entry Points *(if approved)* | Update Cart `Place Order` (guest) / Account sign-in button to push `/auth/phone` | Clean guest-to-auth transition |
| **6** | Verify & Compare vs Stitch | `tsc --noEmit`, `expo lint`, Light/Dark check | 0 errors; honest gap report |

---

## 13. Testing Strategy & Acceptance Criteria
- **Static checks:** `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`), `npm --prefix frontend/apps/customer run lint`, zero hardcoded hexes / `any` / hardcoded `"Cedar & Hearth"` or `"₹380"` / logged tokens / fake OTP simulation. *(No Jest/RNTL runner installed yet.)*
- **Functional:** Invalid `<10` or non-`[6-9]` Indian mobile blocks submit inline; `Send OTP` never navigates on API/offline/unconfigured failure; 30s cooldown counts down accurately even across app backgrounding; OTP paste/backspace/autofill work; `Verify & Continue` saves tokens to `expo-secure-store`, updates auth state, never auto-merges carts, and guards unbuilt post-OTP screens honestly.
- **Visual vs Stitch:** Header (`44×44` back + centered `Satisfy` wordmark), eyebrow/display headline, `IN +91` + phone box, 6 `Fira Code` OTP boxes, 30s resend row, primary CTAs, and dynamic bottom cart card match Stitch `node_13232657451202245153` & `node_1708425787038022414` in Light & Dark mode.

---

## 14. Risks, Unresolved Questions & Decisions Requiring Approval
1. **Confirm Auth Contract (`API Design §3.1` vs `flow/authentication.md`):** Confirm implementing backend-managed SMS OTP (`/api/v1/auth/otp/request` & `/verify`) with `expo-secure-store` rather than the deleted v0 Firebase Phone Auth (`flow/authentication.md`) *(recommended — matches all approved Design Phase docs)*.
2. **Post-OTP Unbuilt Screens (`CUS-PROFILE-001` & `CUS-CART-002`):** Confirm guarding new-user profile completion and guest-vs-account cart conflict with honest placeholder/blocked notices until those two screens are built (**never** auto-merge carts!).
3. **Wire Entry Points (Batch 5):** Confirm wiring Account tab's sign-in trigger (or Cart's guest `Place Order` once Cart exists) to `router.push('/auth/phone')`.
4. **Stitch MCP Outage:** Confirm proceeding with the full local HTML exports + uploaded screenshot while `StitchMCP` is offline in the current session.
5. **No Automated Test Runner Yet:** Remains a separate task.
