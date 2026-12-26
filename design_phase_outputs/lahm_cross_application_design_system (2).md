# Lahm — Complete Cross-Application Design System

**Version:** 1.0  
**Scope:** Customer App (Mobile), Merchant App (Mobile), Delivery Partner App (Mobile), Admin Web (Desktop-first Web)  
**Launch Geography & Currency:** Chennai, Tamil Nadu, India (`PLT-005`) • INR (`₹`)  
**Initial Categories:** Food, Meat, Clothing (`PLT-002`, Grocery excluded)

> **Source-of-Truth Convention:** Items marked **Confirmed** trace directly to the Lahm Requirements & SRS, Screen Inventory, Architecture, Database, and API Design documents. Items marked **Design Recommendation** are proposed visual/interaction standards where the specifications leave presentation details open.

---

## 1. Design Foundations & Tokens

### 1.1 Brand Principles
1. **White-Dominant Clarity (Design Recommendation):** `#FFFFFF` dominates all primary canvases. `#F7F7F5` off-white separates secondary surfaces without heavy borders or drop shadows.
2. **Strategic Teal (Confirmed Brand Direction):** Green-leaning Primary Teal (`#07866F`) and Deep Teal (`#075C4B`) are reserved for primary actions, active navigation, brand identity, and key status highlights. Pale mint and pastel-green fills are strictly prohibited.
3. **Whitespace Over Chrome (Design Recommendation):** Prefer spacing, typographic hierarchy, and restrained `1px` `#D9DEDA` hairlines over nested outlined cards.
4. **Respectful Imagery (Confirmed — Screen Inventory §8):** Zero living-creature or animal illustrations/photographs. For the **Meat** category and butcher listings, use clean culinary herbs, spice pairings, and wrapped kraft/parchment parcels rather than raw meat or animal imagery.
5. **Honest Operational Copy (Confirmed — `PLT-006`, `PLT-008`):** Display variable delivery windows (e.g., `20–30 min`, `Same-day`, `Next-day`) rather than a 10-minute delivery guarantee. Support **COD** and **UPI** payment presentation without inventing loyalty points, wallets, or unconfirmed discounts.

### 1.2 Color Palette & Semantic Tokens

#### Core Brand & Neutral Tokens (Confirmed)
| Token | Hex | Usage |
| --- | --- | --- |
| `primary-teal` | `#07866F` | Primary CTAs, active tabs, cart badge fill, location pin, action links |
| `deep-teal` | `#075C4B` | Lahm header wordmark, pressed button states, high-emphasis hover |
| `off-white` | `#F7F7F5` | Search bars, category tiles, table headers, secondary surface fills |
| `primary-text` | `#252B28` | Headings, card titles, prices, table body text |
| `secondary-text` | `#858B87` | Inactive navigation icons, muted metadata |
| `neutral-border` | `#D9DEDA` | `1px` hairlines on headers, bottom nav, inputs, and table dividers |

#### Light & Dark Theme Semantic Tokens (Design Recommendation — WCAG AA Verified)
Light theme is the primary default. Dark theme is calibrated on deep botanical charcoal (`#111413`) rather than inverted light values.

| Semantic Token | Light Theme | Dark Theme | Purpose |
| --- | --- | --- | --- |
| `surface` | `#FFFFFF` | `#111413` | Primary screen/page background |
| `on-surface` | `#252B28` | `#E8ECEA` | Primary headings and body text |
| `surface-container-low` | `#F7F7F5` | `#181C1A` | Subtle card, search, and section backgrounds |
| `surface-container` | `#F1F1EF` | `#212724` | Hover states, inactive chips, skeleton fills |
| `surface-container-high` | `#E2E3E1` | `#2C3330` | Pressed neutral states |
| `on-surface-variant` | `#5D5F5D` | `#A8B0AC` | Supporting metadata, subtitles, form hints (`>= 4.5:1`) |
| `outline-variant` | `#D9DEDA` | `#2F3734` | Hairline dividers and input strokes |
| `primary` / `on-primary` | `#07866F` / `#FFFFFF` | `#2FB89D` / `#002B22` | Primary interactive fills and text |
| `success` / `on-success` | `#07866F` / `#FFFFFF` | `#2FB89D` / `#002B22` | Verified, Delivered, Approved states |
| `warning` / `on-warning` | `#9A5B00` / `#FFFFFF` | `#F5B841` / `#2B1900` | Awaiting response, 5-min countdown, Pending |
| `error` / `on-error` | `#BA1A1A` / `#FFFFFF` | `#FF897D` / `#410002` | Destructive actions, Disputed, Validation errors |
| `info` / `on-info` | `#1E5E7A` / `#FFFFFF` | `#6BC4E8` / `#002636` | Out for delivery, In-progress status |

### 1.3 Typography Scale
- **UI Font (`Manrope` — Confirmed):** Used across all four applications for headings, labels, body copy, buttons, and tables.
- **Logo Font (`Satisfy` — Design Recommendation):** Reserved **exclusively** for the **Lahm** signature wordmark. Never used for UI copy.
- **Monospace (`Fira Code` — Design Recommendation):** Used for order numbers (`#LHM-4821`), OTP inputs, settlement IDs, and tabular references.

| Token | Font Family | Size / Line Height | Weight | Usage |
| --- | --- | --- | --- | --- |
| `brand-wordmark` | `Satisfy` | `28px / 32px` | `400` | Lahm header wordmark only |
| `display-lg` / `-mobile` | `Manrope` | `34px / 40px` (`26px / 32px` mobile) | `700` | Hero / Admin page titles |
| `headline-lg` | `Manrope` | `24px / 30px` | `700` | Primary screen headings |
| `headline-sm` | `Manrope` | `19px / 26px` | `600` | Standardized section headings |
| `title-md` | `Manrope` | `15px / 20px` | `600` | Card headings, INR prices (`tabular-nums`) |
| `body-md` | `Manrope` | `14px / 20px` | `400` | Descriptions, form inputs, table cells |
| `body-sm` | `Manrope` | `12px / 16px` | `400` | Delivery windows, hints, secondary metadata |
| `label-lg` | `Manrope` | `15px / 20px` | `600` | Primary buttons, tab labels |
| `label-sm` | `Manrope` | `12px / 16px` | `600` | Badges, bottom nav labels, table headers |
| `mono-md` | `Fira Code` | `13px / 18px` | `500` | Order IDs, OTP codes, payout references |

### 1.4 Spacing, Grids, Radii & Elevation
- **Grid & Margins (Design Recommendation):**
  - **Mobile (390px baseline):** 4-column fluid grid, `16px` (`page-margin`) horizontal padding, `12px`–`16px` card gutters, `28px` section rhythm, minimum `44×44px` touch targets.
  - **Admin Web (1280px+ desktop-first):** 12-column responsive grid, `240px` left sidebar, `24px`–`32px` content padding, `16px`–`24px` panel gutters.
- **Spacing Tokens:** `gutter-xs: 4px`, `gutter-sm: 8px`, `gutter-md: 16px`, `gutter-lg: 24px`, `gutter-xl: 32px`, `page-margin: 16px`, `section: 28px`.
- **Corner Radii:** `sm: 6px` (checkboxes/chips), `DEFAULT: 8px` (buttons/inputs/thumbnails), `md: 12px` (cards/search/alerts), `lg: 16px` (modals/bottom sheets), `full: 9999px` (status pills/badges/switches).
- **Elevation:** Flat tonal layering (`surface` → `surface-container-low` → `surface-container`) with `1px` `#D9DEDA` hairlines. Shadows are omitted on standard cards and reserved strictly for floating modals and bottom sheets.

---

## 2. Reusable Component Library

All components below are implemented as reference specimens in `components/*.html` and share the token system above while keeping React Native (`ui-mobile`) and Web (`ui-web`) primitives separate (`MAD-008`, Screen Inventory §5).

| Component | Variants & States | Primary Use Across Apps |
| --- | --- | --- |
| **Buttons** (`button.html`) | `primary`, `secondary`, `tertiary`, `destructive`, `icon`, `with-icon` (Default, Hover, Pressed, Focused, Disabled, Loading) | Checkout CTA, Merchant Accept/Propose, Delivery OTP confirm, Admin Approve/Reject |
| **Inputs & Upload** (`input-field.html`) | `text`, `password`, `tel`/`numeric` (OTP), `with-icon`, `error`, `disabled`, file upload dropzone | `CUS-AUTH-001/002`, `CUS-LOC-002`, `MER-ONB-004`, `DLV-ONB-002`, `ADM-AUTH-001` |
| **Search** (`searchbar.html`) | `standard`, `with-suggestions` | `CUS-SEARCH-001`, `ADM-ORDER-001`, `ADM-MER-003` |
| **Selection Controls** (`select.html`) | Native & custom dropdowns, checkboxes, radio buttons, switches, date/time pickers | Service zone pickers, COD/UPI radio, Merchant `ordering_enabled` switch, Admin date filters |
| **Tabs & Chips** (`tabs.html`) | Underline horizontal tabs, segmented icon controls, category/filter chips | `MER-ORDER-001` queues, `CUS-ORDERS-001`, `ADM-DELIVERY-001` (Queue/Map toggle) |
| **Cards & Lists** (`card.html`) | Product card (`4:3` / `3:4`), Merchant card (`16:9`), Order card, Assignment Offer card, List item | `CUS-HOME-001`, `CUS-STORE-001`, `MER-ORDER-001`, `DLV-OFFER-001` |
| **Badges & Alerts** (`badge.html`) | Numeric badge, presence dot, semantic status pills (`success`, `warning`, `error`, `info`, `neutral`), inline banners, toasts | Cart count (`CUS-F07`), Order/Delivery/Deposit status, `CUS-005` unserviceable banner |
| **Modals & Sheets** (`modal.html`) | Confirmation dialog, Alert dialog with mandatory reason input, Bottom sheet, Empty/Loading/Error states | Single-outlet cart clear (`CUS-F07`), `CUS-CART-002` cart choice, Admin audited interventions |
| **Data Tables** (`table.html`) | Standard, Interactive (search + sort + pagination), Selectable (Admin Web only) | `ADM-ORDER-001`, `ADM-MER-001`, `ADM-DEPOSIT-001`, `ADM-SETTLE-001`, `ADM-AUDIT-001` |

---

## 3. Application-Specific Design Guidelines

### 3.1 Customer App (`CUS-*`, Mobile)
- **Navigation (Confirmed):** 3-tab bottom bar (**Home**, **Orders**, **Account**); nested stacks for Discovery, Storefront, Cart/Checkout, Tracking, and Support. Guest browsing is enabled; OTP auth triggers at checkout (`CUS-001`).
- **Unserviceable Address (`CUS-005`, `CUS-006`):** Display a top-of-screen warning banner when the selected address is outside Chennai service zones. **Never** place a separate "Change Address" button inside the banner—users change addresses via the header location control. Keep browsing enabled; disable final order placement.
- **Cart Rules (`CUS-F07`):** Strictly one outlet per cart. Attempting to add from another outlet triggers a confirmation dialog. Preserve unavailable/price-changed items visibly in the cart rather than silently removing them.

### 3.2 Merchant App (`MER-*`, Mobile)
- **Role & Outlet Context (Confirmed — `PLT-009`, API §4):** Separate **Owner** (parent merchant + canonical catalogue `MER-CAT-001` + memberships `MER-MEMBER-001`) from **Outlet Manager** (restricted to assigned outlet). Always display an explicit active outlet bar (`MER-OUTLET-001`).
- **Order Urgency (`MER-ORDER-001`):** Highlight the **5-minute response deadline** on incoming orders using the `warning` badge token. Provide clear `Accept`, `Propose Changes` (`MER-ORDER-003`), and `Reject (with reason)` actions.
- **Ordering Toggle (`MER-OUTLET-003`):** Present `ordering_enabled` as an explicit switch distinct from account suspension.

### 3.3 Delivery Partner App (`DLV-*`, Mobile)
- **Single Active Delivery (Confirmed — `MAD` §3.3, DB §6.7):** The Active Task view (`DLV-TASK-001`) is the single source of task navigation. Never expose manual reassignment controls; Admin-initiated transfers (`DLV-TRANSFER-001–003`) explicitly show the outgoing partner's recorded handover location.
- **Task-Oriented Footer:** Pin one prominent primary action button at the bottom of the active task (`Arrived at Outlet` → `Confirm Pickup` → `Verify Delivery OTP`).
- **Collections & Deposits (`DLV-COLL-001`, `DLV-DEPOSIT-001`):** Display **COD** and **UPI** outstanding balances in separate cards; never treat a screenshot as verified UPI proof.

### 3.4 Admin Web (`ADM-*`, Desktop-First Web)
- **Layout:** Persistent `240px` left sidebar grouped by Operations (Dashboard, Orders, Deliveries), Onboarding & Directory (Merchants, Outlets, Partners, Customers), Finance (Deposits, Refunds, Returns, Settlements, Payouts), and Platform (Service Areas, Support, Audit Log, Settings).
- **Audited Controls (Confirmed — API §5.5):** Every sensitive action (order cancel/status correction, account suspension, deposit dispute resolution, refund approval) opens a confirmation modal requiring a **reason** and records an `admin_audit_logs` entry.
- **5-Minute Customer-Unavailable Timer (`ADM-DELIVERY-003`):** Surface the live 5-minute countdown clearly inside Delivery Details before enabling `Resume` or `Cancel & Return to Merchant`.

---

## 4. Interaction, Resilience & Validation Patterns

1. **Interactive States:** Every tappable/clickable control defines Default, Hover (web), Pressed (`deep-teal` or `surface-container-high`), Focused (`2px` `#07866F` ring), Selected, and Disabled (`cursor-not-allowed`, accessible contrast).
2. **Form Validation:** Validate inline below the input (`role="alert"`, `error` token). Enforce confirmed rules (e.g., Full Name 2–100 chars trimmed; 30s OTP resend cooldown; 5 requests / 15-min rolling window).
3. **Loading & Skeletons:** Show tonal `#F7F7F5` / `#F1F1EF` skeleton placeholders matching card/table geometry during initial loads; show inline button spinners and disable duplicate taps during mutations (paired with backend idempotency keys).
4. **Empty & Error States:** Every list/queue defines an empty state with a single next action and a network/API error banner with an explicit **Retry** button.
5. **Offline & Reconnect (`MAD` §10):** Display a non-blocking offline banner; never queue business-critical mutations (order placement, merchant accept, delivery OTP) silently offline—resync authoritative state via REST on reconnect.
