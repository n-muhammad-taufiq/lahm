# Lahm Customer Details (`CUS-PROFILE-001`) — Implementation Plan

> **Planning-Only Deliverable.** No application source files have been modified and no Stitch designs have been altered or regenerated. Approval is required before running the Execution Agent.

## Plain-English Overview (For Quick Review)

**What this screen does:** Right after a **brand-new customer** verifies their mobile number via OTP, they land on **Customer Details** (`"A little about you"`). They see their verified phone number (locked so it can't be accidentally changed), enter their **Full name**, tap **Continue**, and proceed directly back to complete checkout (with a reminder at the bottom that their cart is safely preserved).

**Current state in the repo:** Phone Entry and OTP Verification (`src/features/auth/`) are already implemented, and `OtpVerificationScreen.tsx` currently pauses on a guard when `outcome === 'needs_profile'` because `/auth/customer-details` (`CUS-PROFILE-001`) does not exist yet.

**What we are building:** The light-and-dark **Customer Details** screen (`CUS-PROFILE-001`), reusing `AuthHeader`, `CartPreservationBanner`, `LahmInput`, and `LahmButton`, connecting to `PATCH /api/v1/customer/profile`, enforcing Lahm's real full-name rules (including international scripts, spaces, and hyphens!), wiring OTP's `needs_profile` handoff straight to this screen, and guarding against auto-merging carts.

---

## Architecture Summary (For Product Owner Review)

- **Backend owns profile identity & phone immutability:** Verified mobile number comes from the server/session and is strictly **read-only** (`CUS-002`). Full name saves only via authenticated `PATCH /api/v1/customer/profile`.
- **Reuse existing Auth foundations (zero duplication):** Reuses `AuthHeader.tsx`, `CartPreservationBanner.tsx` (adding `'details'` variant), `tokenStorage.service.ts`, `usePhoneOtpFlowStore.ts`, `@lahm/ui` (`LahmInput`, `LahmButton`, `LahmText`, `LahmBanner`), and `@lahm/tokens`.
- **SRS Full-Name Validation Fix:** Stitch HTML's sample JS rejects non-Latin names (`!/[a-zA-Z]/`), **contradicting SRS `CUS-F01`/`CUS-F02`** which requires accepting spaces, hyphens, and **different writing systems** (trimmed **2–100 chars**). We enforce the confirmed SRS rule!
- **No Auto-Merge Cart Safety:** After saving the profile, if **both** the guest cart and a server cart have items, **never** auto-merge — pause cleanly for `CUS-CART-002` (until that screen is built).

### Architecture & Data-Flow Diagram

```mermaid
flowchart LR
    subgraph App["Customer App (Phone)"]
        OTP["OTP Verification (/auth/otp)"]
        PROF["Customer Details Screen (/auth/customer-details)"]
        STORE["Auth Flow Store (usePhoneOtpFlowStore)"]
        GUEST["Guest Cart (useGuestCartStore)"]
        SEC["Secure Token Store (expo-secure-store)"]
        NEXT["Next: Cart Choice (CUS-CART-002) or /cart or /"]
    end

    subgraph Shared["Shared Packages"]
        TOK["@lahm/tokens"]
        COMP["@lahm/ui (LahmInput, LahmButton, LahmBanner)"]
        API["@lahm/api (Auth Bearer Client)"]
    end

    subgraph Backend["Lahm Backend (Not Live Yet)"]
        GETP["GET /api/v1/customer/profile"]
        PATCHP["PATCH /api/v1/customer/profile"]
        CARTAPI["GET /api/v1/customer/cart"]
    end

    OTP -->|"outcome === needs_profile"| PROF
    TOK --> COMP --> PROF
    STORE --> PROF
    GUEST --> PROF
    SEC --> API
    PROF -->|"Save fullName"| API --> PATCHP
    PROF -->|"Hydrate if needed"| API --> GETP
    PROF -->|"Check server cart"| API --> CARTAPI
    PROF --> NEXT
```

### User-Flow Diagram

```mermaid
flowchart TD
    IN["From OTP Verification (when fullName missing / isNewUser)"] --> CHK{"Has Auth Session?"}
    CHK -->|"No token"| REDIR["Redirect / Prompt -> /auth/phone"]
    CHK -->|"Authenticated"| SCR["Customer Details Screen"]
    SCR --> BACK["Back Button (Return cleanly)"]
    SCR --> PH["Read-Only Verified Phone (+91 ••••••XXXX + Verified Badge)"]
    SCR --> NM["Full Name Input (Trimmed 2-100 chars, multi-script allowed)"]
    NM -->|"Invalid"| VAL["Inline Validation Error"]
    NM -->|"Continue (Valid)"| SAVE["PATCH /api/v1/customer/profile"]
    SAVE -->|"Offline / API Error"| ERR["Error Banner + Retry (Queue nothing)"]
    SAVE -->|"401 Session Expired"| EXP["Clear Session -> /auth/phone"]
    SAVE -->|"Success"| CARTCHK{"Both Guest & Server Carts Non-Empty?"}
    CARTCHK -->|"Yes"| CHOICE["Guard for CUS-CART-002 (No Auto-Merge)"]
    CARTCHK -->|"No"| DEST["Proceed to /cart (checkout) or / (account)"]
```

---

## 1. Scope & Objectives
- **Application:** Customer App (`frontend/apps/customer`).
- **Screen:** **Required Customer Details** (`CUS-PROFILE-001`, P0).
- **Route:** `/auth/customer-details` (`src/app/auth/customer-details.tsx` → `src/features/auth/screens/CustomerDetailsScreen.tsx`).
- **Entry Points:** `OtpVerificationScreen.tsx` when `outcome === 'needs_profile'` (new user or missing `fullName`), or direct authenticated resume if profile remains incomplete.
- **Exit Points:** Back arrow / Android back; **Continue** → guarded `CUS-CART-002` (if both guest & server carts non-empty), otherwise `/cart` (`context === 'checkout'`) or `/` (`context === 'account'`).
- **No Tab Bar:** Full-screen auth/onboarding stack flow.
- **Out of Scope:** `CUS-CART-002` (Guest/Account Cart Choice), phone-number editing (forbidden in v1 per `CUS-002`), email/address/date-of-birth fields (not in Stitch or `CUS-PROFILE-001`), Profile editing from Account tab (`CUS-ACCOUNT-001`).

---

## 2. Repository Findings (Verified Current State)

| Area | Verified Finding | Classification |
| --- | --- | --- |
| **Stack & SDK** | Expo `58.0.22`, React `19.3.0`, RN `0.88.1`, TS `~6.0.3`, NativeWind `^4.2.6`, Expo Router `~58.0.29` | Confirmed |
| **Existing Auth Module** | `src/features/auth/` already implements `AuthHeader`, `CartPreservationBanner`, `OtpCodeInput`, `PhoneEntryScreen`, `OtpVerificationScreen`, `auth.service.ts`, `tokenStorage.service.ts`, `usePhoneOtpFlowStore.ts`, `usePhoneOtpAuth.ts` | Confirmed (Reuse!) |
| **Pending Handoff Hook** | [OtpVerificationScreen.tsx](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/apps/customer/src/features/auth/screens/OtpVerificationScreen.tsx) lines 87–90 currently trap `outcome === 'needs_profile'` in a local guard notice | Confirmed (Wire to `/auth/customer-details`!) |
| **Shared UI Input** | [LahmInput.tsx](file:///c:/Users/afriq/Documents/company/project-lahm/frontend/packages/ui/src/LahmInput/LahmInput.tsx) supports `label`, `error`, `disabled`, `accessibilityLiveRegion`, `focusRingWidth`, and theme colors | Confirmed (Reuse!) |
| **Backend Status** | `backend/src/` is still the NestJS starter skeleton (zero live endpoints) | Confirmed |
| **Testing & Git** | `tsc --noEmit` & `expo lint` available; **no Jest/RNTL runner installed**. Preserve unrelated git deletions | Confirmed |

---

## 3. Stitch Project & Screen References (Read-Only)

| Reference | Identifier / Path | Retrieval Status |
| --- | --- | --- |
| **Stitch Project** | `Lahm` — Project ID: `6200892111371167617` | Verified earlier |
| **Stitch Screen** | `Lahm — Customer Details` — ID: `node_16544468173778926949` (`390×884`, `MOBILE`, `DESIGN`) | Verified earlier |
| **Stitch MCP Status** | `StitchMCP` not mounted in current restarted session | Reported honestly per Stitch MCP §6; verified via full 290-line [lahm_customer_details.html](file:///c:/Users/afriq/Documents/company/project-lahm/design_phase_outputs/ui_designs/customer/lahm_customer_details.html) + uploaded screenshot (`media_1797990439490_5ae0dc79.png`) |
| **Dark Mode Variant** | Not present in Stitch | Derive strictly from `@lahm/tokens` `darkTheme` |

---

## 4. Relevant Requirements & Conflicts

### Confirmed Rules (`SRS CUS-002`, `CUS-F01`, `CUS-F02`, `API §5.2`, `DB`)
- **Single Full Name field (`CUS-F01`/`CUS-F02`):** No First/Last Name split. Trim leading/trailing whitespace, reject whitespace-only, **minimum 2 characters, maximum 100 characters** (enforced client + backend; DB column `customer_profiles.full_name` is `varchar(160)`). **Must allow spaces, hyphens, and non-Latin writing systems.**
- **Immutable Verified Phone (`CUS-002`, `API §5.2`):** Verified phone number cannot be edited in v1.
- **No Auto-Merge (`CUS-F07`):** If guest cart AND account cart both have items after auth/profile completion, preserve both and direct to `CUS-CART-002`.
- **Offline (Revised):** Require active connection + server confirmation; queue nothing offline.

### Conflicts / Gaps Flagged
1. **Name Validation Regex Conflict (CRITICAL):** Stitch HTML (`lahm_customer_details.html` line 242) checks `!/[a-zA-Z]/.test(val)` (blocking Tamil/Arabic/Hindi script names), **contradicting confirmed SRS `CUS-F01`/`CUS-F02`** (*"Allow spaces, hyphens, different writing systems"*). **Resolution:** Follow confirmed SRS (`trimmed.length >= 2 && trimmed.length <= 100`, rejecting empty/whitespace-only, and allowing letters from any Unicode script — e.g., `/\p{L}/u` or pure trimmed length 2–100 + meaningful non-punctuation check!). Recommend checking `/\p{L}/u` in JS (Hermes supports ES2022+ Unicode property escapes — or fallback safely) so Tamil/Arabic/English names all pass cleanly while `"--"` fails!
2. **Hardcoded Cart Text in Stitch HTML:** Stitch hardcodes `"Cedar & Hearth · Adyar (₹380)"`. **Fix:** Extend `CartPreservationBanner` with `variant: 'details'` reading dynamic `useGuestCartStore` data (and auto-hidden when guest cart is empty!).
3. **Eyebrow Copy When Entered From Account:** Stitch eyebrow says `"Complete checkout profile"`. Adapt cleanly to `"Complete your profile"` when `context === 'account'`.
4. **Unbuilt `CUS-CART-002`:** Keep post-save guard if both guest & server carts are non-empty until `CUS-CART-002` is built.

---

## 5. Screen Structure (Matching Stitch `node_16544468173778926949`)

1. **Header (`AuthHeader` reused):** `44×44` circular back button (`surfaceContainerLow`), centered **`Lahm`** wordmark (`Satisfy_400Regular`, light `#075C4B` / dark `colors.primary`), `44px` right spacer.
2. **Heading Block:** Eyebrow `"Complete checkout profile"` (or `"Complete your profile"` when from Account, `labelSm`, `primaryHover`/`primary`), Title `"A little about you"` (`displayLgMobile`, `26/32`), Subtitle `"Add your full name so the outlet and delivery partner can identify your order."` (`bodyMd`, `onSurfaceVariant`).
3. **Non-Editable Verified Mobile Number:** Label `"Verified mobile number"` (`labelSm`, `onSurfaceVariant`), read-only container (`height: 48`, `surfaceContainerLow`, `1px` `outlineVariant`, `radii.default`) showing masked E.164 (`+91 ••••••4821`, `bodyMd`, `tabularNums`) on left and teal `verified` icon + `"Verified"` (`labelSm`, `primaryHover`/`primary`) on right.
4. **Required Full Name Form:**
   - `LahmInput` (`label="Full name"`, `placeholder="Enter your full name"`, `autoComplete="name"`, `textContentType="name"`, `autoCapitalize="words"`, `maxLength={100}`, `returnKeyType="done"`, inline `error` below input).
   - Conditional API submission `LahmBanner` (`tone="error"`) with **`Retry`** button (`"Could not save your details. Please try again."`).
   - Primary **`Continue`** `LahmButton` (`minHeight: 48`, `loading` `"Saving details..."` + duplicate-tap lock).
5. **Bottom Cart Assurance Card (`CartPreservationBanner` `variant="details"`):** Shown ONLY when `useGuestCartStore` has items (`"Your cart from {outletName} ({subtotal}) is preserved and will proceed straight to order placement."`).

---

## 6. Component Architecture

- **Reuse from `@lahm/ui`:** `LahmText`, `LahmInput`, `LahmButton`, `LahmBanner`, `LahmEmptyState`, `LahmSkeleton`, `useLahmTheme()`.
- **Reuse from `src/features/auth/`:** `AuthHeader`, `CartPreservationBanner` (add `'details'` variant), `usePhoneOtpFlowStore`, `tokenStorage.service.ts` (`getCachedAccessToken`, `clearAuthTokens`), `maskIndianPhoneE164`.
- **Extend / Add in `src/features/auth/` + `src/app/auth/`:**
  1. `types/auth.types.ts` — add `CustomerProfileUpdatePayload` (`{ fullName: string }`), `CustomerProfileResponse`, and `validateCustomerFullName(raw)` helper (trimmed 2–100 chars, multi-script safe!).
  2. `services/auth.service.ts` — add `fetchCustomerProfile()` (`GET /api/v1/customer/profile` + `/auth/me` fallback) and `updateCustomerProfile({ fullName })` (`PATCH /api/v1/customer/profile`).
  3. `hooks/useCustomerDetails.ts` — validates full name, handles offline refusal, submits profile update, handles `401` expired session cleanly, updates `usePhoneOtpFlowStore`, invalidates `['auth', 'me']`, `['customer', 'profile']`, and `['customer', 'cart']`, checks guest-vs-server cart conflict (`CUS-CART-002` guard).
  4. `screens/CustomerDetailsScreen.tsx` & `src/app/auth/customer-details.tsx`.
  5. Update `OtpVerificationScreen.tsx` lines 87–90 so `outcome === 'needs_profile'` pushes `/auth/customer-details` (while `needs_cart_choice` keeps its guard until `CUS-CART-002` is built!).

---

## 7. Design-System Specifications

| Element | Approved Token / Value |
| --- | --- |
| Surface / Card | `colors.surface` (`#FFFFFF` / `#111413`), `colors.surfaceContainerLow`, `1px` `colors.outlineVariant` |
| Wordmark / Eyebrow / Title | `brandWordmark` (`Satisfy`), `labelSm` (`primaryHover`/`primary`), `displayLgMobile` (`26/32`, `700`) |
| Read-only phone box | `height: 48`, `surfaceContainerLow`, `1px` `outlineVariant`, `radii.default`, `tabularNums` |
| `Full name` input | `LahmInput` (`height >= 48`, `radii.default`, `bodyMd`, focus `2px` `primary`, error `error`) |
| `Continue` CTA | `LahmButton` `primary`, `minHeight: 48`, `loading` + tap lock |
| Assurance card | `CartPreservationBanner` (`surfaceContainerLow`, `radii.md`, flat) |

---

## 8. Backend & API Dependencies

| Need | Documented Endpoint | Live? | Auth / Notes |
| --- | --- | --- | --- |
| Save full name | `PATCH /api/v1/customer/profile` | No | **Auth required**; body `{ fullName }` (trimmed 2–100 chars); phone immutable |
| Read profile (if needed) | `GET /api/v1/customer/profile` or `GET /api/v1/auth/me` | No | **Auth required**; hydrates `phoneE164` / `fullName` on direct resume |
| Check server cart | `GET /api/v1/customer/cart` | No | **Auth required**; detects `CUS-CART-002` conflict if guest cart also non-empty |

---

## 9. Interaction & Navigation Matrix

| Control | Behavior | Edge Case |
| --- | --- | --- |
| Back / Android back | `router.canGoBack() ? router.back() : router.replace(context === 'checkout' ? '/cart' : '/')` | Does not sign user out or lose cart |
| `Verified mobile number` box | Strictly read-only (`accessibilityState={{ disabled: true }}` / static `View`) | Never editable (`CUS-002`) |
| `Full name` input | Clears inline & submit errors on edit; `onSubmitEditing` triggers Save | Allows spaces, hyphens, Tamil/Arabic/Hindi/Latin scripts; enforces 2–100 trimmed chars |
| `Continue` / `Retry` | Offline → `LahmBanner` error, queues nothing! Valid → spinner + tap lock → `PATCH /customer/profile` → updates store & invalidates queries → checks cart conflict → navigates to `/cart` or `/` (or `CUS-CART-002` guard) | Handles `401` expired token (clears tokens → `/auth/phone`), `400`/`422` server validation |

---

## 10. Application States Covered
- Initial session / profile check (unauthenticated → `/auth/phone` redirect/empty state; profile load skeleton if fetching)
- Default clean form (pre-filled if profile already has a draft name)
- Client validation errors (empty/whitespace-only, `< 2` chars, `> 100` chars, punctuation-only)
- Submitting (`"Saving details..."` spinner + duplicate-tap guard)
- Submission failure (`LahmBanner` `tone="error"` + `Retry`)
- `401` expired/revoked session (clear tokens + prompt to re-verify via `/auth/phone`)
- Offline / backend unconfigured (error banner, queues nothing, no fake profile save!)
- Post-save cart conflict guard (`CUS-CART-002` not built yet — never auto-merges!)
- Light & Dark themes (system default + manual override)

---

## 11. Accessibility & Performance
- Every control `>= 44×44`; `LahmInput` binds `accessibilityLabel` & `accessibilityLiveRegion="polite"` on error.
- Verified phone box announces masked number + `"Verified, read only"`.
- `KeyboardAvoidingView` + `ScrollView` (`keyboardShouldPersistTaps="handled"`).
- No heavy dependencies added (`\p{L}` Unicode letter check verified cleanly in strict TS).

---

## 12. Implementation Sequence (5 Small Batches)

| Batch | Focus | Expected Files | Gate |
| --- | --- | --- | --- |
| **1** | Validation Helper & Profile API | `src/features/auth/types/auth.types.ts`, `services/auth.service.ts` | Multi-script 2–100 char validation, `PATCH /customer/profile`, zero `any` |
| **2** | Hook & Banner Variant | `hooks/useCustomerDetails.ts`, `components/CartPreservationBanner.tsx` (`'details'` variant) | Offline refusal, `401` recovery, post-save cart check |
| **3** | Screen & Route | `screens/CustomerDetailsScreen.tsx`, `src/app/auth/customer-details.tsx` | Reuses `AuthHeader`, `LahmInput`, `LahmButton`; Light & Dark |
| **4** | Wire OTP Handoff | `screens/OtpVerificationScreen.tsx` | `outcome === 'needs_profile'` pushes `/auth/customer-details` |
| **5** | Verify & Compare vs Stitch | `tsc --noEmit`, `expo lint`, Light/Dark check | 0 errors; SRS multi-script validation verified |

---

## 13. Testing Strategy & Acceptance Criteria
- **Static checks:** `npm --prefix frontend/apps/customer run build` (`tsc --noEmit`), `npm --prefix frontend/apps/customer run lint`, zero hardcoded hexes / `any` / hardcoded `"Cedar & Hearth"` or `"₹380"` / `/[a-zA-Z]/` Latin-only rejection. *(No Jest/RNTL runner installed yet.)*
- **Functional:** Phone box read-only; whitespace-only / 1-char / 101-char names fail inline; Tamil/Arabic/English/hyphenated names (2–100 chars) pass; offline/unconfigured/401/API failures behave honestly; OTP `needs_profile` opens `/auth/customer-details`; post-save never auto-merges guest + server carts.
- **Visual vs Stitch:** `AuthHeader`, eyebrow, `displayLgMobile` `"A little about you"`, read-only verified phone row with checkmark badge, `Full name` `LahmInput`, primary `Continue` `LahmButton`, and bottom dynamic cart card match Stitch `node_16544468173778926949` in Light & Dark mode.

---

## 14. Risks, Unresolved Questions & Decisions Requiring Approval
1. **Name Validation Fix (`CUS-F01` vs Stitch HTML):** Confirm using SRS multi-script rule (trimmed 2–100 chars, allowing Tamil/Arabic/Hindi/spaces/hyphens) instead of Stitch HTML's Latin-only `/[a-zA-Z]/` check *(confirmed by SRS!)*.
2. **OTP Handoff Wiring (Batch 4):** Confirm updating `OtpVerificationScreen.tsx` so `needs_profile` navigates directly to `/auth/customer-details` *(recommended)*.
3. **Unbuilt `CUS-CART-002`:** Keep post-save guard if both guest & server carts have items until Guest/Account Cart Choice is built *(recommended)*.
4. **Stitch MCP Outage:** Relied on verified ID (`node_16544468173778926949`) + full local HTML + uploaded screenshot while `StitchMCP` is unmounted.
