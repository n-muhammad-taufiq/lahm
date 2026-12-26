# Lahm – Database Design

This document defines the recommended relational database design for Lahm's complete platform: Customer App, Merchant App, Delivery Partner App and Admin Web.

**Status:** Logical database design validation completed — ready for user approval; not an approved physical schema or migration set.

It is a production-oriented logical design baseline for PostgreSQL, aligned with the already agreed Lahm requirements and the separate Mobile Application Architecture Design. It is not a migration script and must not be treated as an approved physical schema until the remaining design-stage decisions and implementation mappings are validated.

**Existing technology context:** PostgreSQL and TypeORM are the current database technologies. PostgreSQL is the recommended system of record. The schema below is expressed in PostgreSQL-compatible terms; TypeORM entity mappings and migrations will be designed later.

**Scope boundary:** This document defines entities, relationships, constraints, indexes, data ownership, transaction rules and lifecycle. Detailed REST endpoints are a later deliverable.

## 1. Source of truth and decision status

Requirements are the source of truth. Important decisions are labelled:

- **Confirmed:** Explicitly established in the current requirements or later recorded decision update.
- **Recommended:** Technical recommendation for a robust implementation; requires review.
- **Proposed:** Candidate design choice requiring approval.
- **Unresolved:** Business or technical input is still required.
- **Deferred:** Deliberately outside current launch scope.
- **Superseded:** An earlier decision that must not be implemented as current.

### Payment-method correction

The earlier PLT-008 rule that COD was the only first-launch payment method is **Superseded**. The latest Phase 1 validation records **COD + UPI** as the current confirmed payment-method baseline.

The source documents conflict on the UPI collection arrangement: the SRS records partner-owned UPI account/QR collection as a provisional proposal, while an earlier product discussion records a Lahm-provided QR. Neither model is approved for production activation until qualified Indian legal/accounting advisers and the relevant bank/payment provider validate it. The schema therefore remains provider-neutral and records payment method, collection, reference, deposit, verification and reconciliation facts without hard-coding either QR model.

## 2. Database design principles

1. PostgreSQL is the authoritative store for business and financial state.
2. All money values use fixed-precision numeric types, never floating point.
3. Store timestamps as `timestamptz`; store instants in UTC and render in the relevant local timezone (initially Asia/Kolkata).
4. Use UUID primary keys for externally referenced business records unless a later operational reason justifies another key.
5. Use foreign keys, unique constraints, check constraints and transactions for integrity; application validation alone is insufficient.
6. Preserve immutable snapshots of what the customer ordered and what was charged.
7. Preserve append-only histories for important state transitions, financial events and administrative changes.
8. Keep current-state columns for efficient reads, with corresponding history/event records for auditability.
9. Enforce tenant-like ownership boundaries for merchants/outlets and delivery partners in backend queries and, where useful, PostgreSQL row-level security as defence in depth.
10. Do not use soft deletion for financial, order, audit or legal evidence records where history must remain.
11. Avoid storing derived values redundantly unless they are deliberate snapshots or maintained aggregates with a clear consistency strategy.
12. Do not store payment secrets, raw OTPs or unnecessary sensitive personal data.

## 3. Recommended database architecture

**Recommended:** One PostgreSQL database using a modular schema/domain ownership approach (initially one database, not microservices or separate databases).

Logical domains:

1. Identity and access
2. Customer
3. Merchant and outlet
4. Catalogue and inventory
5. Cart and checkout
6. Orders and fulfilment
7. Delivery
8. Payments and collections
9. Refunds, returns and financial ledger
10. Settlements and payouts
11. Support
12. Notifications and asynchronous delivery
13. Serviceability and platform configuration
14. Audit and operational controls

The domain boundaries are logical ownership boundaries. They do not require separate PostgreSQL schemas or services on day one. A modular monolith can use PostgreSQL schemas or clear TypeORM module ownership; the physical schema namespace decision can be finalized during implementation planning.

## 4. Entity inventory

| Domain | Core entities |
| --- | --- |
| Identity & access | users, admin_memberships, auth_sessions, otp_challenges |
| Customer | customer_profiles, customer_addresses |
| Merchant | merchant_accounts, merchant_memberships, merchant_outlets, merchant_documents |
| Delivery partner | delivery_partners, delivery_partner_documents |
| Serviceability | service_areas, outlet_service_areas |
| Catalogue | product_categories, products, product_media, product_variant_attributes, product_variants, product_variant_attribute_values, product_customization_groups, product_customization_options, outlet_products, outlet_product_variants, outlet_product_variant_price_history, outlet_customization_group_settings, outlet_customization_option_settings |
| Inventory | inventory_balances, inventory_movements, inventory_reservations |
| Cart & checkout | carts, cart_items, cart_item_customization_selections, cart_item_price_acknowledgements, checkout_quotes |
| Orders | orders, order_items, order_item_customization_snapshots, order_item_fulfilment_states, order_amount_revisions, order_status_history, fulfilment_proposals, fulfilment_proposal_items |
| Delivery | deliveries, delivery_assignments, delivery_partner_active_assignments, delivery_transfers, delivery_events, delivery_location_updates |
| Payment | order_payments, payment_transactions, payment_collections |
| Partner deposits | partner_deposits, partner_deposit_components, partner_deposit_verification_events, partner_collection_balances |
| Refunds & returns | refund_cases, refund_destinations, refund_responsibility_allocations, return_requests, return_items, return_evidence, return_status_history |
| Financial ledger | financial_accounts, journal_entries, journal_lines, financial_adjustments, financial_adjustment_disputes, refund_responsibility_allocations, delivery_earnings |
| Settlement & payout | merchant_payout_instruments, merchant_settlements, merchant_settlement_lines, merchant_settlement_payment_attempts, partner_payout_instruments, partner_payouts, partner_payout_lines, partner_payout_payment_attempts |
| Support | support_tickets, support_ticket_status_history, support_messages, support_attachments |
| Notifications | device_push_tokens, notifications, notification_deliveries, outbox_events |
| Platform & audit | platform_settings, admin_audit_logs, idempotency_records, media_assets |

This is the recommended baseline inventory. Validation against the already approved requirements baseline may add or remove entities where a confirmed workflow requires them. Do not create speculative tables for deferred features.

## 5. Common conventions

### 5.1 Common columns

For mutable operational tables, use as applicable:

- `id uuid primary key`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`
- `created_by_user_id uuid null references users(id)` where actor attribution is relevant
- `deleted_at timestamptz null` only for records whose business lifecycle permits soft deletion

Do not mechanically add soft-delete columns to every table. Financial entries, order snapshots, audit records and status histories must be retained.

### 5.2 Money and quantities

- Money: `numeric(12,2)` in INR for current launch; consider a currency code on financial aggregates if multi-currency is a genuine future requirement.
- Rates/percentages: `numeric(9,4)` or a precision appropriate to the approved calculation.
- Quantities: `numeric(12,3)` if fractional weight-based quantities are supported; otherwise integer. Whether meat is sold by fractional weight and the required unit model must be confirmed before finalizing product quantity precision.
- Never use `real` or `double precision` for money.

### 5.3 Status modelling

Use PostgreSQL enums only for small, stable state sets. Use lookup/configuration tables or constrained text values where administrators may need to add values without a schema migration. Every state transition must be validated by the backend and recorded in its history table.

### 5.4 Foreign keys and deletion

Use `ON DELETE RESTRICT` for records referenced by orders, payments, refunds, settlements, ledger entries and audit history. Use cascading deletes only for disposable dependent data where deletion is explicitly permitted, never for historical business records.

## 6. Detailed entity definitions

The following definitions are logical schema specifications. Nullability and constraints are intentional; exact naming can be aligned with the codebase later.

### 6.1 Identity and access

#### users

Purpose: One authenticated identity across the platform.

| Column | Type | Null? | Notes |
| --- | --- | --- | --- |
| id | uuid | No | PK |
| phone_e164 | varchar(20) | Yes | Unique when present; normalized international format |
| email | citext | Yes | Unique when present if email login/contact is supported |
| account_status | varchar(24) | No | pending, active, suspended, deactivated |
| phone_verified_at | timestamptz | Yes |  |
| email_verified_at | timestamptz | Yes |  |
| last_authenticated_at | timestamptz | Yes |  |
| created_at / updated_at | timestamptz | No |  |

For customer accounts, the verified phone number is immutable in the initial release. Do not expose a customer phone-number update operation; account recovery for lost-number access remains an unresolved support/security policy.

Constraints: at least one supported login identifier must exist for an active account; unique partial indexes on non-null normalized phone/email. The exact identifier policy for merchant/admin accounts remains to be confirmed.

#### admin_memberships (recommended)

Purpose: Explicitly identify users authorized to access the Admin Web. Do not infer Admin access merely from the existence of a user record or from a client-supplied role.

Columns: `id uuid PK`, `user_id uuid NOT NULL UNIQUE FK users`, `admin_role varchar(32) NOT NULL` (initially platform_admin; finer-grained roles remain deferred unless required), `status varchar(20) NOT NULL` (active, suspended), `created_by_user_id uuid NULL FK users`, `created_at timestamptz NOT NULL`, `updated_at timestamptz NOT NULL`.

Only an active Admin membership grants Admin API access. Provisioning, suspension and recovery must be restricted and audited. The initial single unrestricted Admin operating model can use one role value without preventing a later permission model.

#### auth_sessions

Purpose: Track revocable device/session credentials.

Columns: `id uuid PK`, `user_id uuid NOT NULL FK users RESTRICT`, `token_hash text NOT NULL UNIQUE`, `device_id text NULL`, `device_label text NULL`, `app_type varchar(24) NOT NULL`, `expires_at timestamptz NOT NULL`, `revoked_at timestamptz NULL`, `last_used_at timestamptz NULL`, timestamps.

Store only hashed refresh/session secrets, never raw tokens. Index `(user_id, revoked_at, expires_at)`.

#### otp_challenges

Purpose: Track OTP issuance and verification attempts without storing reusable plaintext OTPs.

Columns: `id uuid PK`, `user_id uuid NULL FK users`, `phone_e164 varchar(20) NOT NULL`, `purpose varchar(32) NOT NULL`, `code_hash text NOT NULL`, `expires_at timestamptz NOT NULL`, `verified_at timestamptz NULL`, `invalidated_at timestamptz NULL`, `attempt_count integer NOT NULL DEFAULT 0`, `send_count integer NOT NULL DEFAULT 1`, `created_at timestamptz NOT NULL`.

Apply rate limits and retention. OTP expiry is 5 minutes; enforce a 30-second resend cooldown, no more than 5 OTP requests per phone within a 15-minute window, and no more than 5 incorrect attempts per challenge. Apply the request cap across any rolling 15-minute window. Do not log OTP values. When a new OTP is issued for the same phone/purpose, mark every previous still-valid challenge as invalidated in the same transaction; only the latest non-expired, non-invalidated challenge may verify.

#### customer_profiles

Purpose: Customer-specific profile data.

Columns: `id uuid PK`, `user_id uuid NOT NULL UNIQUE FK users`, `full_name varchar(160) NOT NULL`, `created_at`, `updated_at`.

#### customer_addresses

Purpose: Saved customer delivery addresses.

Columns: `id uuid PK`, `customer_id uuid NOT NULL FK customer_profiles`, `label varchar(60) NULL`, `recipient_name varchar(160) NOT NULL`, `phone_e164 varchar(20) NOT NULL`, `address_line_1 varchar(240) NOT NULL`, `address_line_2 varchar(240) NULL`, `landmark varchar(160) NULL`, `locality varchar(120) NOT NULL`, `city varchar(100) NOT NULL`, `state varchar(100) NOT NULL`, `postal_code varchar(20) NOT NULL`, `country_code char(2) NOT NULL`, `latitude numeric(10,7) NULL`, `longitude numeric(10,7) NULL`, `delivery_instructions text NULL`, `is_default boolean NOT NULL DEFAULT false`, timestamps, `deleted_at timestamptz NULL`.

Indexes: `(customer_id, deleted_at)`; partial unique default address per customer. Validate coordinates and serviceability in backend.

### 6.2 Merchant and outlet

#### merchant_accounts

Purpose: Parent merchant/business identity that may own multiple outlets.

Columns: `id uuid PK`, `legal_name varchar(200) NOT NULL`, `display_name varchar(160) NOT NULL`, `merchant_category varchar(32) NOT NULL` (food, meat, clothing), `registration_status varchar(24) NOT NULL` (draft, pending, approved, rejected, suspended), `approved_at timestamptz NULL`, `approved_by_user_id uuid NULL FK users`, `rejection_reason text NULL`, `primary_contact_phone varchar(20) NOT NULL`, `primary_contact_email citext NULL`, timestamps, `deleted_at timestamptz NULL`.

Indexes: `(registration_status, created_at)`, `(merchant_category, registration_status)`. Preserve account history; do not hard-delete merchants with transactions.

#### merchant_memberships

Purpose: Bind a user to a merchant and optionally a specific outlet.

Columns: `id uuid PK`, `merchant_id uuid NOT NULL FK merchant_accounts`, `user_id uuid NOT NULL FK users`, `outlet_id uuid NULL FK merchant_outlets`, `membership_role varchar(24) NOT NULL` (owner, outlet_manager), `status varchar(20) NOT NULL`, `created_at`, `updated_at`.

Rules:

- Define a composite unique key `(id, merchant_id)` on merchant_outlets and enforce `(outlet_id, merchant_id)` against it for outlet-scoped memberships; a simple FK on outlet_id alone does not prove that the outlet belongs to the same merchant_id.
- Owner membership is merchant-scoped (`outlet_id IS NULL`).
- Outlet Manager membership is outlet-scoped (`outlet_id IS NOT NULL`) and the outlet must belong to the same merchant.
- Recommended partial unique index permits only one active Outlet Manager per outlet, matching the current one-manager-per-outlet operating rule.
- Enforce membership scope and merchant/outlet consistency in backend transactions; a composite FK or trigger may be used if required.

#### merchant_outlets

Purpose: Physical/operational store branch.

Columns: `id uuid PK`, `merchant_id uuid NOT NULL FK merchant_accounts`, `name varchar(160) NOT NULL`, `outlet_code varchar(40) NULL`, `phone varchar(20) NULL`, `address_line_1 varchar(240) NOT NULL`, `address_line_2 varchar(240) NULL`, `landmark varchar(160) NULL`, `locality varchar(120) NOT NULL`, `city varchar(100) NOT NULL`, `state varchar(100) NOT NULL`, `postal_code varchar(20) NOT NULL`, `country_code char(2) NOT NULL`, `latitude numeric(10,7) NOT NULL`, `longitude numeric(10,7) NOT NULL`, `operational_status varchar(24) NOT NULL` (active, inactive, suspended), `ordering_enabled boolean NOT NULL DEFAULT true`, `created_at`, `updated_at`, `deleted_at timestamptz NULL`.

Constraints: unique `(merchant_id, outlet_code)` where code is not null. Also define a composite unique key `(id, merchant_id)` so orders and memberships can enforce that their outlet belongs to the referenced merchant using composite foreign keys. Index merchant and status. An outlet may be individually disabled for ordering without suspending the parent merchant.

#### merchant_documents

Purpose: Compliance and onboarding evidence.

Columns: `id uuid PK`, `merchant_id uuid NOT NULL FK merchant_accounts`, `outlet_id uuid NULL FK merchant_outlets`, `document_type varchar(40) NOT NULL`, `document_number_encrypted text NULL`, `file_asset_id uuid NOT NULL FK media_assets`, `verification_status varchar(24) NOT NULL`, `submitted_at timestamptz NOT NULL`, `reviewed_at timestamptz NULL`, `reviewed_by_user_id uuid NULL FK users`, `rejection_reason text NULL`, timestamps.

When `outlet_id` is present, enforce `(outlet_id, merchant_id)` as a composite FK to `merchant_outlets(id, merchant_id)` so an outlet-specific document cannot be attached to another merchant. Document requirements vary by merchant category (for example GST, FSSAI for restaurants, halal certification for restaurants). Exact checklist, expiry tracking and document-number requirements remain unresolved. Restrict document access and avoid exposing raw identifiers.

### 6.3 Delivery partner

#### delivery_partners

Purpose: Delivery partner operational profile.

Columns: `id uuid PK`, `user_id uuid NOT NULL UNIQUE FK users`, `full_name varchar(160) NOT NULL`, `phone_e164 varchar(20) NOT NULL`, `approval_status varchar(24) NOT NULL`, `availability_status varchar(20) NOT NULL` (offline, online, suspended), `approved_at timestamptz NULL`, `approved_by_user_id uuid NULL FK users`, `current_latitude numeric(10,7) NULL`, `current_longitude numeric(10,7) NULL`, `location_updated_at timestamptz NULL`, timestamps.

The partner `phone_e164` must match the verified account phone unless a separate verified operational contact is explicitly supported; do not allow an independently writable duplicate to drift from the user identity. The latest location columns are an optional operational cache, not the permanent tracking history. Index approval/availability and location strategy according to the chosen geo-query implementation. The active-delivery guard table is the authoritative uniqueness control for current assignment; any current-partner field retained on this profile must be treated only as a transactionally maintained projection.

#### delivery_partner_documents

Purpose: Partner onboarding and verification documents.

Columns: `id uuid PK`, `delivery_partner_id uuid NOT NULL FK delivery_partners`, `document_type varchar(40) NOT NULL`, `file_asset_id uuid NOT NULL FK media_assets`, `document_number_encrypted text NULL`, `verification_status varchar(24) NOT NULL`, `submitted_at timestamptz NOT NULL`, `reviewed_at timestamptz NULL`, `reviewed_by_user_id uuid NULL FK users`, `rejection_reason text NULL`, timestamps.

Bank details should be held in a separately protected payout-instrument table, not embedded in a general profile or document record. Exact verification requirements remain open.

#### partner_payout_instruments (recommended)

Purpose: Protected payout destination details.

Columns: `id uuid PK`, `delivery_partner_id uuid NOT NULL FK delivery_partners`, `instrument_type varchar(20) NOT NULL`, `account_holder_name varchar(160) NOT NULL`, `account_number_encrypted text NULL`, `ifsc_encrypted text NULL`, `upi_id_encrypted text NULL`, `verification_status varchar(24) NOT NULL`, `verified_at timestamptz NULL`, `is_active boolean NOT NULL DEFAULT true`, timestamps.

Define unique key `(id, delivery_partner_id)` for payout-instrument ownership. Add a CHECK constraint requiring the encrypted fields appropriate to `instrument_type` (bank account requires account number and IFSC; UPI requires UPI ID). Treat each payout-instrument row as an immutable verified version: when destination details change, create a new row and deactivate the previous row rather than overwriting its encrypted details. Restrict access and encrypt sensitive fields with managed keys.

#### merchant_payout_instruments (recommended)

Purpose: Protected payout destination details for merchant accounts, equivalent to partner payout instruments.

Columns: `id uuid PK`, `merchant_id uuid NOT NULL FK merchant_accounts`, `instrument_type varchar(20) NOT NULL`, `account_holder_name varchar(160) NOT NULL`, `account_number_encrypted text NULL`, `ifsc_encrypted text NULL`, `upi_id_encrypted text NULL`, `verification_status varchar(24) NOT NULL`, `verified_at timestamptz NULL`, `is_active boolean NOT NULL DEFAULT true`, timestamps.

Define unique key `(id, merchant_id)` for payout-instrument ownership. Add a CHECK constraint requiring the encrypted fields appropriate to `instrument_type` (bank account requires account number and IFSC; UPI requires UPI ID). Treat each payout-instrument row as an immutable verified version: when destination details change, create a new row and deactivate the previous row rather than overwriting its encrypted details. Restrict access and encrypt sensitive fields with managed keys. A generalized payout-instrument table may replace the two role-specific tables only if it preserves strict ownership and authorization boundaries.

### 6.4 Serviceability and catalogue

#### service_areas

Purpose: Admin-managed service zones.

Columns: `id uuid PK`, `name varchar(120) NOT NULL`, `city varchar(100) NOT NULL`, `state varchar(100) NOT NULL`, `country_code char(2) NOT NULL`, `boundary geometry(MultiPolygon, 4326) NULL` (if PostGIS is selected), `is_enabled boolean NOT NULL DEFAULT true`, `created_at`, `updated_at`.

**Recommended:** PostGIS for polygon-based serviceability and spatial queries if the final mapping/provider design requires it. Otherwise use a well-defined geospatial service and persist canonical service-area geometry/identifiers. Exact initial Chennai zones remain unresolved.

#### outlet_service_areas

Purpose: Many-to-many link between outlets and service zones.

Columns: `outlet_id uuid FK merchant_outlets`, `service_area_id uuid FK service_areas`, `is_enabled boolean NOT NULL DEFAULT true`, `created_at`; composite PK `(outlet_id, service_area_id)`.

#### product_categories

Purpose: Hierarchical product categorization.

Columns: `id uuid PK`, `parent_id uuid NULL FK product_categories`, `name varchar(120) NOT NULL`, `slug varchar(140) NOT NULL UNIQUE`, `is_active boolean NOT NULL DEFAULT true`, `sort_order integer NOT NULL DEFAULT 0`, timestamps.

#### products

Purpose: Canonical product identity independent of an outlet's price and stock.

Columns: `id uuid PK`, `merchant_id uuid NOT NULL FK merchant_accounts`, `category_id uuid NOT NULL FK product_categories`, `name varchar(200) NOT NULL`, `description text NULL`, `product_type varchar(24) NOT NULL`, `base_unit varchar(24) NOT NULL`, `is_active boolean NOT NULL DEFAULT true`, timestamps, `deleted_at timestamptz NULL`.

Define a composite unique key `(id, merchant_id)`. A product belongs to one parent merchant and may be listed by that merchant's multiple outlets; it must not be a globally shared mutable product across unrelated merchants. A product is not itself the sellable outlet offer. Avoid placing outlet-specific price/stock on this table.

#### product_media

Purpose: Product image/media association.

Columns: `id uuid PK`, `product_id uuid NOT NULL FK products`, `file_asset_id uuid NOT NULL FK media_assets`, `sort_order integer NOT NULL DEFAULT 0`, `created_at timestamptz NOT NULL`.

#### product_variant_attributes

Purpose: Define the structured attributes that distinguish sellable variants of one canonical product (for example size, colour, pack weight or cut).

Columns: `id uuid PK`, `product_id uuid NOT NULL FK products`, `attribute_code varchar(60) NOT NULL`, `display_name varchar(100) NOT NULL`, `sort_order integer NOT NULL DEFAULT 0`, `created_at timestamptz NOT NULL`. Unique `(product_id, attribute_code)` and composite unique `(id, product_id)`.

#### product_variants

Purpose: Canonical sellable configurations under a parent product. A simple product receives one default variant automatically; merchants must not be forced to configure variants when they sell a single configuration.

Columns: `id uuid PK`, `product_id uuid NOT NULL FK products`, `sku varchar(80) NULL`, `display_name varchar(160) NOT NULL`, `configuration_hash char(64) NOT NULL`, `is_default boolean NOT NULL DEFAULT false`, `is_active boolean NOT NULL DEFAULT true`, `created_at timestamptz NOT NULL`, `updated_at timestamptz NOT NULL`. Define composite unique `(id, product_id)`, unique non-null SKU per product, unique `(product_id, configuration_hash)` to prevent duplicate attribute combinations, and a partial unique index allowing at most one default variant per product. The backend generates the deterministic hash from the normalized attribute/value set; the default variant uses a stable default configuration key. Product creation must create a default variant in the same transaction. A product must not be published until it has at least one active variant.

#### product_variant_attribute_values

Purpose: Store normalized attribute values for each product variant.

Columns: `product_variant_id uuid NOT NULL`, `product_id uuid NOT NULL`, `attribute_id uuid NOT NULL`, `attribute_value varchar(160) NOT NULL`, `created_at timestamptz NOT NULL`. Composite FK `(product_variant_id, product_id)` to `product_variants(id, product_id)` and `(attribute_id, product_id)` to `product_variant_attributes(id, product_id)`. Primary/unique key `(product_variant_id, attribute_id)`. This prevents a variant from using an attribute defined for another product.

#### product_customization_groups

Purpose: Define optional or required customer choices that modify a selected variant at order time (for example toppings, extras, preparation choices or garment personalization).

Columns: `id uuid PK`, `product_id uuid NOT NULL FK products`, `group_name varchar(120) NOT NULL`, `selection_mode varchar(16) NOT NULL` (single, multiple), `min_selections integer NOT NULL DEFAULT 0`, `max_selections integer NOT NULL DEFAULT 1`, `sort_order integer NOT NULL DEFAULT 0`, `is_active boolean NOT NULL DEFAULT true`, timestamps. Define composite unique `(id, product_id)`; require min >= 0, max >= min, and max >= 1. For single selection, max_selections must equal 1. Required groups use min_selections >= 1. Group selection limits are enforced by the backend in the same transaction that validates the cart/checkout; a simple row CHECK cannot enforce counts across selected option rows.

#### product_customization_options

Purpose: Define the choices within a product customization group.

Columns: `id uuid PK`, `product_id uuid NOT NULL`, `group_id uuid NOT NULL`, `option_name varchar(120) NOT NULL`, `price_adjustment numeric(12,2) NOT NULL DEFAULT 0`, `is_active boolean NOT NULL DEFAULT true`, `sort_order integer NOT NULL DEFAULT 0`, timestamps. Composite FK `(group_id, product_id)` to `product_customization_groups(id, product_id)`; define composite unique `(id, product_id)`. Price adjustment may be zero, positive or negative; final permitted pricing and tax treatment is calculated by the backend and snapshotted at checkout.

#### outlet_product_variants

Purpose: Outlet-specific sellable variant configuration. The canonical product/variant definition is shared across that merchant's outlets, while each outlet independently controls listing, price, quantity rules, stock and availability.

Columns: `id uuid PK`, `outlet_product_id uuid NOT NULL`, `product_id uuid NOT NULL`, `outlet_id uuid NOT NULL`, `product_variant_id uuid NOT NULL`, `selling_price numeric(12,2) NOT NULL`, `price_version bigint NOT NULL DEFAULT 1`, `sale_unit varchar(24) NOT NULL`, `min_order_quantity numeric(12,3) NOT NULL DEFAULT 1`, `max_order_quantity numeric(12,3) NULL`, `order_quantity_step numeric(12,3) NOT NULL DEFAULT 1`, `is_available boolean NOT NULL DEFAULT true`, `created_at timestamptz NOT NULL`, `updated_at timestamptz NOT NULL`, `deleted_at timestamptz NULL`. Define composite unique `(id, outlet_id, product_id)`; composite FKs to the matching `outlet_products(id, outlet_id, product_id)` and `product_variants(id, product_id)`; unique `(outlet_product_id, product_variant_id)` for active rows. Check price >= 0, min > 0, step > 0 and max >= min when present. The backend validates that requested quantities align with the configured step and precision.

Use variant-specific sale units and quantity steps to support both fixed packs (for example a 500 g pack sold as one pack) and measured quantities (for example kilograms sold in configured increments). Do not assume fractional-weight selling is enabled for every meat product; the merchant's product configuration determines the sale unit and quantity rules.

#### outlet_product_variant_price_history

Purpose: Preserve outlet-specific variant price changes so the Customer App can show the previous/current price and the backend can identify each exact price revision.

Columns: `id uuid PK`, `outlet_product_variant_id uuid NOT NULL FK outlet_product_variants`, `price_version bigint NOT NULL`, `previous_price numeric(12,2) NOT NULL`, `new_price numeric(12,2) NOT NULL`, `changed_by_user_id uuid NOT NULL FK users`, `changed_at timestamptz NOT NULL`. Unique `(outlet_product_variant_id, price_version)`; check previous/new prices >= 0 and previous_price <> new_price. Every price change increments the variant's price_version and inserts the history row in the same transaction. The history is outlet-specific and never changes historical order prices.

#### outlet_customization_group_settings

Purpose: Outlet-level enablement and ordering of canonical customization groups without changing the parent product definition.

Columns: `id uuid PK`, `outlet_product_id uuid NOT NULL`, `product_id uuid NOT NULL`, `group_id uuid NOT NULL`, `is_enabled boolean NOT NULL DEFAULT true`, `sort_order integer NULL`, timestamps. Composite FKs `(outlet_product_id, product_id)` to `outlet_products(id, product_id)` and `(group_id, product_id)` to `product_customization_groups(id, product_id)`. Unique `(outlet_product_id, group_id)`. If no outlet override row exists, the active canonical group is enabled by default.

#### outlet_customization_option_settings

Purpose: Outlet-level availability and optional price override for a canonical customization option.

Columns: `id uuid PK`, `outlet_product_id uuid NOT NULL`, `product_id uuid NOT NULL`, `option_id uuid NOT NULL`, `is_available boolean NOT NULL DEFAULT true`, `price_adjustment_override numeric(12,2) NULL`, timestamps. Composite FKs `(outlet_product_id, product_id)` to `outlet_products(id, product_id)` and `(option_id, product_id)` to `product_customization_options(id, product_id)`. Unique `(outlet_product_id, option_id)`. When override is NULL, use the canonical option adjustment; otherwise use the outlet override. The backend must reject selections from disabled groups or unavailable options.

#### cart_item_customization_selections

Purpose: Persist a customer's selected customization options for an authenticated cart item.

Columns: `id uuid PK`, `cart_item_id uuid NOT NULL FK cart_items`, `product_id uuid NOT NULL`, `customization_option_id uuid NOT NULL`, `selection_quantity numeric(12,3) NOT NULL DEFAULT 1`, `created_at timestamptz NOT NULL`, `updated_at timestamptz NOT NULL`. Composite FK `(customization_option_id, product_id)` to `product_customization_options(id, product_id)`; ensure the cart item's selected variant belongs to the same product through a composite FK or transactional ownership check. Unique `(cart_item_id, customization_option_id)`; selection quantity > 0. Apply group min/max and single/multiple rules on every cart mutation and checkout. Guest carts store the same identifiers and selections locally; the backend revalidates every identifier after authentication and before quote/order creation. Client-stored prices are never authoritative.

#### cart_item_price_acknowledgements

Purpose: Audit the customer's acknowledgement of an outlet variant price increase. An acknowledgement applies only to the exact cart line and price version shown to the customer.

Columns: `id uuid PK`, `cart_item_id uuid NOT NULL FK cart_items`, `outlet_product_variant_id uuid NOT NULL FK outlet_product_variants`, `price_version bigint NOT NULL`, `acknowledged_price numeric(12,2) NOT NULL`, `acknowledged_at timestamptz NOT NULL`. Composite FK `(outlet_product_variant_id, price_version)` to `outlet_product_variant_price_history(outlet_product_variant_id, price_version)`; composite FK from `(cart_item_id, outlet_product_variant_id)` to the matching cart item key. Unique `(cart_item_id, price_version)`; acknowledged price must be >= 0. On acknowledgement, insert this audit row and update the cart item's last-confirmed price/version atomically. If the price increases again, a new price version requires a new acknowledgement. Price decreases update the cart item's last-confirmed price/version automatically without an acknowledgement.

#### order_item_customization_snapshots

Purpose: Immutable record of the exact customization choices and price adjustments accepted for an order item.

Columns: `id uuid PK`, `order_item_id uuid NOT NULL FK order_items`, `source_option_id uuid NULL FK product_customization_options`, `group_name_snapshot varchar(120) NOT NULL`, `option_name_snapshot varchar(120) NOT NULL`, `selection_quantity numeric(12,3) NOT NULL`, `unit_price_adjustment_snapshot numeric(12,2) NOT NULL`, `total_price_adjustment_snapshot numeric(12,2) NOT NULL`, `created_at timestamptz NOT NULL`. Keep snapshot names and amounts even if the source option is later deactivated; never recalculate historical orders from the live catalogue.

**Product and customization rules**

- Product variants represent distinct sellable configurations with their own price/stock identity (such as clothing size/colour combinations or meat pack sizes). Customization options represent choices applied to a selected variant (such as food add-ons or preparation choices); do not model every add-on as a separate product variant.
- A simple product has one automatically created default variant and may have no customization groups.
- Product owners manage canonical product details, variant definitions, variant attributes and customization groups/options. An Outlet Manager may link an existing parent product to the assigned outlet and manage only permitted outlet-level variant price, stock, availability and outlet customization settings. Outlet Managers cannot create or edit canonical products, variants or customization definitions.
- All outlet settings and inventory are scoped to the selected outlet. Backend authorization must enforce these boundaries; hiding controls in the Merchant App is not sufficient.
- Order creation stores the selected variant and every customization as immutable snapshots. The order's item price breakdown must be reproducible from the base variant price, selected option adjustments, quantity, tax and applicable approved charges.
- The server validates that the selected variant belongs to the listed product/outlet, each option belongs to that product, every group is enabled, every option is available, selection counts satisfy group rules, and quantity satisfies the variant's unit/step/min/max rules.

#### outlet_products

Purpose: Outlet-specific sellable listing, price and availability.

Columns: `id uuid PK`, `merchant_id uuid NOT NULL`, `outlet_id uuid NOT NULL`, `product_id uuid NOT NULL`, `outlet_sku varchar(80) NULL`, `is_available boolean NOT NULL DEFAULT true`, `availability_note text NULL`, `created_at`, `updated_at`, `deleted_at timestamptz NULL`. Define composite unique keys `(id, outlet_id, product_id)`, `(id, product_id)` and `(id, merchant_id, product_id)` for variant, customization and ownership references.

Constraints: enforce `(outlet_id, merchant_id)` as a composite FK to `merchant_outlets(id, merchant_id)` and `(product_id, merchant_id)` as a composite FK to `products(id, merchant_id)`. This prevents an outlet from listing another merchant's product. Unique `(outlet_id, product_id)` for active listings (or unique SKU per outlet where supplied). The listing-level availability toggle disables all variants at that outlet; individual variant availability remains independently configurable in `outlet_product_variants`. Price and quantity rules belong to outlet_product_variants, not this parent listing.

#### inventory_balances

**Inventory adjustment and concurrency rules**

- All inventory is tracked per outlet-specific sellable variant. One outlet's stock must never affect another outlet, even when both list the same parent product.
- Available quantity is derived as on-hand quantity minus reserved quantity; clients cannot set available stock directly.
- Manual stock receipt/adjustment records must include the signed quantity change, before and after on-hand/reserved balances, reason, actor, timestamp and an idempotency key. A retry with the same key must not apply the change twice.
- A downward adjustment must not reduce on-hand quantity below active reserved quantity. If the physical count is below the reserved amount, reject the adjustment and require affected orders/reservations to be resolved first; never silently invalidate a customer's reservation.
- Perform the balance update and append-only movement insert in one transaction. Lock the inventory balance row (or use an atomic conditional update with version checking); reject stale writes and insufficient available stock. Use a consistent lock order across reserve, release, consume and adjustment operations.
- Every reservation, partial release, full release and consumption must update the balance, reservation aggregate and movement history atomically. A retry must be idempotent.
- Low-stock alerts are deferred and must not be added to the initial-release scope.
- The exact merchant role permission for stock adjustments remains unresolved in the SRS permission matrix. Enforce outlet scoping now; do not grant access to other outlets.

Purpose: Current stock balance per outlet-specific sellable variant.

Columns: `outlet_product_variant_id uuid PK/FK outlet_product_variants`, `on_hand_quantity numeric(12,3) NOT NULL`, `reserved_quantity numeric(12,3) NOT NULL DEFAULT 0`, `updated_at timestamptz NOT NULL`, `version bigint NOT NULL DEFAULT 1`. Each outlet variant has its own balance; never share stock between outlets or between distinct variants.

Constraints: on-hand >= 0; reserved >= 0; reserved <= on-hand. Available quantity is `on_hand_quantity - reserved_quantity`; do not maintain an independently writable available quantity.

#### inventory_movements

Purpose: Append-only stock movement ledger per outlet-specific sellable variant.

Columns: `id uuid PK`, `outlet_product_variant_id uuid NOT NULL FK outlet_product_variants`, `movement_type varchar(24) NOT NULL` (receipt, reservation, reservation_release, partial_release, sale, adjustment, return_restock), `on_hand_delta numeric(12,3) NOT NULL DEFAULT 0`, `reserved_delta numeric(12,3) NOT NULL DEFAULT 0`, `on_hand_before numeric(12,3) NOT NULL`, `on_hand_after numeric(12,3) NOT NULL`, `reserved_before numeric(12,3) NOT NULL`, `reserved_after numeric(12,3) NOT NULL`, `reference_type varchar(32) NULL`, `reference_id uuid NULL`, `idempotency_key varchar(128) NULL UNIQUE`, `reason text NULL`, `actor_user_id uuid NULL FK users`, `created_at timestamptz NOT NULL`.

Check that each after value equals its before value plus the corresponding delta; all balances remain non-negative and reserved_after <= on_hand_after. Reservation/release/partial-release movements change reserved quantity; receipts and manual adjustments change on-hand quantity; sale/return movements change on-hand and reserved quantities as appropriate. Index `(outlet_product_variant_id, created_at)` and reference fields. Do not update/delete historical movement rows; corrections are compensating movements. Manual adjustments require a reason and preserve before/after balances, actor and timestamp. The unique idempotency key prevents a retried adjustment or stock operation from being applied twice.

#### inventory_reservations

Purpose: Track stock reserved for order items at the exact outlet-specific variant level.

Columns: `id uuid PK`, `order_item_id uuid NOT NULL UNIQUE FK order_items`, `outlet_product_variant_id uuid NOT NULL FK outlet_product_variants`, `quantity_reserved numeric(12,3) NOT NULL CHECK (quantity_reserved > 0)`, `quantity_released numeric(12,3) NOT NULL DEFAULT 0`, `quantity_consumed numeric(12,3) NOT NULL DEFAULT 0`, `status varchar(24) NOT NULL` (reserved, partially_released, consumed, released, expired), `reserved_at timestamptz NOT NULL`, `expires_at timestamptz NULL`, `released_at timestamptz NULL`, `consumed_at timestamptz NULL`, `updated_at timestamptz NOT NULL`.

Checks: released and consumed quantities must be >= 0 and their sum must not exceed quantity_reserved. Remaining reserved quantity is `quantity_reserved - quantity_released - quantity_consumed`; it must reconcile with the outlet variant's reserved balance. Keep one reservation aggregate per order item; record every reserve/release/consume transition in inventory_movements so partial quantity releases are auditable. A partial-fulfilment proposal releases only the unavailable quantity after the customer's approval; if the customer rejects or times out, cancel the entire order and release all remaining reservations. Reservation creation, balance update and movement insert must occur in one transaction with row locking or an atomic conditional update. Use a consistent lock order (variant balance, then reservation/order rows) across reserve, release, consume and adjustment paths to reduce deadlocks. Set `expires_at` from the configured merchant-response deadline when one exists; exact timeout duration remains unresolved. An expiry worker must re-check and transition the order state in the same transaction before releasing stock; it must never release stock solely because a timestamp passed.

### 6.5 Cart and checkout

#### carts

Purpose: Authenticated server-side cart. Guest carts remain local on the device until authentication.

Columns: `id uuid PK`, `customer_id uuid NOT NULL FK customer_profiles`, `merchant_id uuid NOT NULL`, `outlet_id uuid NOT NULL`, `status varchar(20) NOT NULL` (active, converted, abandoned), `version bigint NOT NULL DEFAULT 1`, `last_activity_at timestamptz NOT NULL`, timestamps.

Enforce composite FK `(outlet_id, merchant_id)` to `merchant_outlets(id, merchant_id)`. Define unique keys `(id, outlet_id)`, `(id, merchant_id, outlet_id)` and `(id, customer_id, merchant_id, outlet_id)` to support composite foreign keys from cart_items and checkout_quotes. Enforce one active cart per customer with a partial unique index. The one-outlet-per-cart rule is enforced by storing merchant_id/outlet_id on the cart and requiring every item variant to belong to that exact outlet and product. Create the active cart lazily when the customer first adds an item; after successful order placement, mark the old cart converted and remove all its items in the same transaction, leaving no active cart until the next add. Do not apply inactivity expiry to the local guest cart; it remains on the device until app uninstall or app-data clearing, as specified.

#### checkout_quotes (recommended)

Purpose: Preserve the server-generated, short-lived checkout quote referenced by order creation. The quote is a backend calculation snapshot, not a client-supplied total.

Columns: `id uuid PK`, `customer_id uuid NOT NULL FK customer_profiles`, `cart_id uuid NOT NULL`, `cart_version bigint NOT NULL`, `merchant_id uuid NOT NULL`, `outlet_id uuid NOT NULL`, `delivery_address_id uuid NOT NULL FK customer_addresses`, `delivery_address_snapshot jsonb NOT NULL`, `items_snapshot jsonb NOT NULL`, `amount_breakdown jsonb NOT NULL`, `payment_method varchar(16) NOT NULL` (COD, UPI), `expires_at timestamptz NOT NULL`, `consumed_at timestamptz NULL`, `created_at timestamptz NOT NULL`.

Define unique keys `(id, customer_id, merchant_id, outlet_id)` on checkout_quotes, `(id, customer_id, merchant_id, outlet_id)` on carts, and `(id, customer_id)` on customer_addresses. Enforce composite foreign keys from checkout_quotes `(cart_id, customer_id, merchant_id, outlet_id)` to carts and `(delivery_address_id, customer_id)` to customer_addresses. Add `CHECK (expires_at > created_at)`. The quote must be bound to the authenticated customer, cart ID/version, selected outlet, address/serviceability result, item/quantity/price snapshots, charges and selected payment method. Order creation must revalidate critical stock, outlet and serviceability conditions in its transaction; a quote is not a stock reservation unless the requirements explicitly add that behaviour. A quote may be consumed only once. Retain consumed quotes long enough for order audit and troubleshooting; expire unused quotes under a defined retention policy.

#### cart_items

Purpose: Customer-selected quantities.

Columns: `id uuid PK`, `cart_id uuid NOT NULL`, `cart_merchant_id uuid NOT NULL`, `cart_outlet_id uuid NOT NULL`, `product_id uuid NOT NULL`, `outlet_product_variant_id uuid NOT NULL`, `configuration_hash char(64) NOT NULL`, `quantity numeric(12,3) NOT NULL CHECK (quantity > 0)`, `last_confirmed_unit_price numeric(12,2) NOT NULL`, `last_confirmed_price_version bigint NOT NULL`, `added_at timestamptz NOT NULL`, `updated_at timestamptz NOT NULL`. Define composite unique keys on `carts(id, merchant_id, outlet_id)` and `outlet_product_variants(id, outlet_id, product_id)`; use composite FKs `(cart_id, cart_merchant_id, cart_outlet_id) → carts(id, merchant_id, outlet_id)` and `(outlet_product_variant_id, cart_outlet_id, product_id) → outlet_product_variants(id, outlet_id, product_id)`. This enforces one outlet per cart and binds the selected variant to the selected product and outlet.

Define unique `(id, product_id)` on cart_items so customization selections can be constrained to the same product. Use unique `(cart_id, configuration_hash)`, where the backend deterministically hashes the selected outlet variant plus sorted customization option IDs and selection quantities. This allows the same variant with different customizations to be separate cart lines while identical configurations can be consolidated. Store customization selections in `cart_item_customization_selections` and enforce `(cart_item_id, product_id)` against that composite key. The last-confirmed price/version is a comparison baseline, not an authoritative price; checkout always recalculates from backend catalogue data. A price decrease updates the baseline automatically; a price increase requires acknowledgement for the current price version before order placement. Stock shortage must not silently reduce cart quantity: retain the selected quantity, show the latest available amount and block checkout until the customer reduces it. An unavailable item remains visible but is excluded from order items and total; checkout may continue with other available items. The entire cart is cleared only after successful order placement, including unavailable lines, in line with the latest recorded decision.

**Additional cart, quote and reconciliation constraints**

- Add unique keys `cart_items(id, product_id)` and `cart_items(id, outlet_product_variant_id)`. The first supports the customization-selection composite FK; the second supports the exact variant FK from `cart_item_price_acknowledgements`.
- The authenticated cart's composite ownership chain is: cart `(merchant_id, outlet_id)` belongs to the same merchant/outlet; every cart item references a variant from that exact outlet and product; every customization option belongs to the same canonical product.
- The checkout quote must reference the cart using the full composite key `(cart_id, customer_id, merchant_id, outlet_id)` → `carts(id, customer_id, merchant_id, outlet_id)`. The quote's `(outlet_id, merchant_id)` must also reference the same merchant/outlet pair. Keep the composite quote key `(id, customer_id, merchant_id, outlet_id)` for the order FK.
- Every authenticated cart mutation increments `carts.version`. Mutations include the expected version; if it is stale, do not overwrite the newer cart. Return a conflict and the latest server cart so all devices converge. Apply cart mutations transactionally and make retries idempotent.
- Guest cart is local persistent app data, not a server `carts` row. Each guest line stores Product ID, Merchant ID, Outlet ID, selected variant/customization IDs and quantities. Local prices, stock and availability are informational only and are revalidated by the backend after authentication and before quote/order creation.
- If both guest and account carts contain items at login, preserve both while the customer chooses. Never merge automatically. Choosing the guest cart replaces the account cart only after explicit confirmation and successful server validation; choosing the account cart leaves it unchanged and clears the guest cart locally only after the choice is confirmed. If interrupted, preserve both and ask again.
- When adding from a different outlet, require the confirmed choice: clear the current cart and add the new item, or keep the current cart and cancel. The old cart must remain unchanged if the customer cancels or the replacement operation fails.
- A checkout quote is tied to the exact cart version. Any cart mutation, price acknowledgement change, address change or other quote input change requires a new quote. A quote is not an inventory reservation; stock is reserved only in the atomic order-placement transaction.
- On successful order placement, convert the active cart and clear all its item rows (including unavailable lines excluded from the order) in the same transaction as order creation and stock reservation. If order placement fails or its outcome is not confirmed, preserve the cart unchanged.

### 6.6 Orders and fulfilment

#### orders

Purpose: Order aggregate and immutable commercial snapshot.

Columns:

| Column | Type | Null? | Notes |
| --- | --- | --- | --- |
| id | uuid | No | PK |
| order_number | varchar(32) | No | Unique human-readable identifier |
| customer_id | uuid | No | FK customer_profiles |
| merchant_id | uuid | No | FK merchant_accounts |
| outlet_id | uuid | No | FK merchant_outlets; enforce that outlet belongs to merchant |
| checkout_quote_id | uuid | No | Unique FK checkout_quotes; a quote can create at most one order |
| customer_name_snapshot | varchar(160) | No | Customer name displayed for this order; immutable |
| customer_phone_snapshot | varchar(20) | No | Verified phone used for this order; immutable |
| merchant_name_snapshot | varchar(200) | No | Merchant/store identity at order time; immutable |
| outlet_name_snapshot | varchar(200) | No | Selected outlet name at order time; immutable |
| outlet_address_snapshot | jsonb | No | Selected outlet address and contact phone at order time; immutable |
| delivery_address_snapshot | jsonb | No | Immutable checkout address snapshot |
| order_status | varchar(32) | No | Current lifecycle status; backend-owned |
| version | bigint | No | Optimistic concurrency version for state transitions |
| merchant_response_deadline | timestamptz | No | Server-calculated from the Admin-configured merchant response timeout; exact duration and initial default remain unresolved |
| item_subtotal | numeric(12,2) | No | Snapshot |
| tax_total | numeric(12,2) | No | Snapshot; tax rules unresolved |
| delivery_fee | numeric(12,2) | No | Snapshot |
| discount_total | numeric(12,2) | No | 0 unless discount feature approved |
| grand_total | numeric(12,2) | No | Snapshot |
| currency_code | char(3) | No | INR for initial launch |
| customer_note | text | Yes | No customer free-text note field in the initial release; cart-item notes/special instructions are deferred |
| accepted_at | timestamptz | Yes |  |
| preparation_time_estimate_minutes | integer | Yes | Merchant-provided estimate at acceptance; not revised by merchant after acceptance |
| estimated_ready_at | timestamptz | Yes | Server-calculated from accepted_at and the original estimate |
| ready_at | timestamptz | Yes |  |
| completed_at | timestamptz | Yes |  |
| cancelled_at | timestamptz | Yes |  |
| cancellation_reason_code | varchar(40) | Yes | Required for merchant-initiated cancellation; preserve exact selected category |
| cancellation_reason_text | text | Yes | Required when reason code is OTHER; optional explanatory text where allowed |
| cancelled_by_user_id | uuid | Yes | FK users; NULL for system timeout cancellation |
| cancellation_actor_type | varchar(24) | Yes | customer, merchant, admin, system |
| created_at / updated_at | timestamptz | No |  |

Enforce `(checkout_quote_id, customer_id, merchant_id, outlet_id)` as a composite FK to `checkout_quotes(id, customer_id, merchant_id, outlet_id)`, in addition to the unique quote reference; this prevents an order from consuming another customer's or outlet's quote. Payment method and payment status are owned by the related `order_payments` aggregate, not duplicated as independently writable columns on `orders`. The order response may expose them by joining the payment aggregate. Constraints: enforce that `(outlet_id, merchant_id)` references the same merchant/outlet pair using a composite foreign key; a simple FK on outlet_id and a separate FK on merchant_id are insufficient. All monetary totals >= 0; grand total must reconcile with components according to the finalized tax/discount/fee model. Keep order rows after cancellation/completion. Index `(customer_id, created_at DESC)`, `(outlet_id, order_status, created_at)`, `(merchant_id, created_at DESC)`, `(order_status, created_at)`, and unique order_number.

#### order_items

Purpose: Immutable line-item snapshot of what was ordered.

Columns: `id uuid PK`, `order_id uuid NOT NULL FK orders`, `outlet_id uuid NOT NULL FK merchant_outlets`, `outlet_product_variant_id uuid NOT NULL FK outlet_product_variants`, `product_id uuid NOT NULL FK products`, `product_name_snapshot varchar(200) NOT NULL`, `variant_name_snapshot varchar(160) NOT NULL`, `variant_attributes_snapshot jsonb NOT NULL DEFAULT '{}'`, `sku_snapshot varchar(80) NULL`, `unit_snapshot varchar(24) NOT NULL`, `quantity numeric(12,3) NOT NULL CHECK (quantity > 0)`, `unit_price numeric(12,2) NOT NULL CHECK (unit_price >= 0)`, `tax_rate_snapshot numeric(9,4) NULL`, `tax_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0)`, `line_total numeric(12,2) NOT NULL CHECK (line_total >= 0)`, `item_snapshot jsonb NOT NULL DEFAULT '{}'`, `created_at timestamptz NOT NULL`. `unit_price` is the selected outlet variant's base unit price; customization price adjustments are stored separately in `order_item_customization_snapshots` and included in the reproducible line total.

Historical snapshots must remain valid even if the product/listing is later renamed or deactivated. Keep product and variant references NOT NULL with RESTRICT deletion; retain canonical catalogue rows and use soft deactivation rather than deleting referenced products/variants. Define unique keys `(id, outlet_id)` on orders and `(id, outlet_id, product_id)` on outlet_product_variants. Enforce `(order_id, outlet_id)` from order_items to orders and `(outlet_product_variant_id, outlet_id, product_id)` from order_items to outlet_product_variants using composite foreign keys. Enforce the same ownership invariant transactionally in order creation. Never trust a client-supplied variant identifier without checking that it belongs to the ordered outlet and product.

#### order_item_fulfilment_states

Purpose: Mutable current fulfilment projection for each immutable order item. Preserve the original ordered quantity in `order_items.quantity`; never overwrite it when a partial-fulfilment proposal is accepted.

Columns: `order_item_id uuid PK/FK order_items`, `ordered_quantity numeric(12,3) NOT NULL`, `fulfillable_quantity numeric(12,3) NOT NULL`, `unavailable_quantity numeric(12,3) NOT NULL DEFAULT 0`, `updated_at timestamptz NOT NULL`. Checks: ordered_quantity > 0; fulfillable_quantity >= 0; unavailable_quantity >= 0; fulfillable_quantity + unavailable_quantity = ordered_quantity. Create at order placement with fulfillable_quantity = ordered_quantity and unavailable_quantity = 0. Update only after the customer accepts a valid fulfilment proposal; this state is a projection, while the proposal tables retain the full history.

#### order_amount_revisions

Purpose: Preserve every approved change to the order's payable amount, including partial fulfilment, without losing the original order quote or the prior amount breakdown.

Columns: `id uuid PK`, `order_id uuid NOT NULL FK orders`, `revision_number integer NOT NULL`, `source_fulfilment_proposal_id uuid NULL UNIQUE FK fulfilment_proposals`, `previous_amount_breakdown jsonb NOT NULL`, `new_amount_breakdown jsonb NOT NULL`, `changed_by_user_id uuid NULL FK users`, `reason text NOT NULL`, `created_at timestamptz NOT NULL`. Unique `(order_id, revision_number)`. Insert the revision and update current order totals in the same transaction only after customer approval. The server calculates the proposed breakdown; never accept client-supplied totals. Exact tax, delivery-fee, commission and refund recalculation rules for partial fulfilment remain unresolved and must not be hardcoded.

**Order lifecycle, cancellation and snapshot rules**

- At order placement, create the order, order items, initial order_item_fulfilment_states, payment expectation, stock reservations, initial order_status_history row and outbox event in one transaction. The checkout quote can be consumed only once. Any failure rolls back all business writes.
- The merchant response deadline is calculated from an Admin-configurable setting. The initial default is proposed as 5 minutes; Admin can change it. If no accept/reject response arrives before the deadline, automatically cancel the order, release all stock, record the system cancellation reason `MERCHANT_NO_RESPONSE`, and notify the customer in-app and by push. For UPI-paid orders, create the refund case automatically for Admin review; for COD, do not create a refund.
- Customers may cancel directly only before merchant acceptance. On that cancellation, release all reservations and notify the customer. Automatically create a refund case for a UPI-paid order; do not create a refund for COD. After merchant acceptance, customer-initiated cancellation is not available in the initial release.
- Merchant rejection must preserve the rejection reason and notify the customer immediately. Merchant cancellation after acceptance is allowed without waiting for Admin approval, but requires a predefined reason: `ITEM_UNAVAILABLE`, `EQUIPMENT_OPERATIONAL_ISSUE`, `STORE_UNABLE_TO_FULFIL`, `INCORRECT_ORDER_DETAILS`, or `OTHER`; OTHER requires explanatory text. Store actor, reason code and text in the order and status history; notify the customer in-app and by push. For UPI-paid orders, automatically create a refund case for Admin review; for COD, do not create a refund.
- Admin may review merchant cancellations and determine responsibility for compensation/deductions. If a delivery partner accepted the delivery and started travelling to the outlet before a merchant-responsible cancellation, compensation may be due; if another party caused the cancellation, Admin must determine responsibility. Record any approved compensation as linked financial adjustments/earnings in the financial model; do not hardcode the rate or automatically penalize every merchant cancellation.
- Merchant order progression after acceptance is Accepted → Preparing → Ready for Pickup. Delivery assignment begins only at Ready for Pickup. At acceptance, the merchant supplies the original preparation-time estimate; store the duration and server-calculated estimated-ready timestamp. The merchant does not revise the estimate after acceptance. Lahm determines when it is exceeded and displays the delay message to the customer.
- Order snapshots must preserve the customer name/verified phone, merchant/store name, outlet name/address/contact details, delivery address and item configuration as they were at order time. Later profile, catalogue or address edits must not rewrite historical order details.
- `order_items.quantity` is the original ordered quantity and remains immutable. The current approved fulfilment quantity belongs in `order_item_fulfilment_states`. A partial-fulfilment proposal is not applied until the customer approves it. On approval, update the fulfilment projection, release the unavailable quantity, revise the order amount and record an order_amount_revisions row atomically. If rejected or timed out, cancel the whole order and release all remaining reservations.
- `order_items.line_total` is the pre-tax line subtotal: base variant price × ordered quantity plus selected customization adjustments. `tax_amount` is stored separately. `orders.item_subtotal` reconciles to line subtotals; `tax_total`, `delivery_fee`, any approved discounts and `grand_total` reconcile according to the final tax/fee policy. Discounts remain deferred for the initial release.
- Every state transition checks the prior state, actor, role, order ownership and current version. Update the order projection, append order_status_history and insert the relevant outbox event in one transaction. Use idempotency keys for retries; delayed or duplicate commands must not transition an order twice.

#### order_status_history

Purpose: Append-only order lifecycle history.

Columns: `id uuid PK`, `order_id uuid NOT NULL FK orders`, `from_status varchar(32) NULL`, `to_status varchar(32) NOT NULL`, `changed_by_user_id uuid NULL FK users`, `actor_type varchar(24) NOT NULL` (customer, merchant, partner, admin, system), `reason_code varchar(40) NULL`, `reason text NULL`, `metadata jsonb NOT NULL DEFAULT '{}'`, `created_at timestamptz NOT NULL`.

Index `(order_id, created_at)`. Current status update and history insert must be in one transaction.

**Status-history and refund-event linkage**

- Define unique `order_status_history(id, order_id)` in addition to the primary key.
- `refund_cases.source_order_status_history_id` is unique when present and must use a composite FK `(source_order_status_history_id, order_id)` → `order_status_history(id, order_id)`. This ties an automatically created cancellation/timeout refund case to the exact order event and prevents duplicate refund cases when the cancellation command or outbox delivery is retried.
- Create an automatic refund case only when the order was actually paid through UPI and the confirmed cancellation rule requires one. COD cancellations create no refund case. Admin still reviews/approves and manually executes the refund.

#### fulfilment_proposals and fulfilment_proposal_items

Purpose: Record merchant partial-fulfilment proposals and the customer's decision.

`fulfilment_proposals`: `id uuid PK`, `order_id uuid NOT NULL FK orders`, `proposed_by_user_id uuid NOT NULL FK users`, `status varchar(20) NOT NULL` (pending, accepted, rejected, expired, cancelled), `proposed_amount_breakdown jsonb NULL` (server-calculated preview; not applied until customer approval), `response_deadline timestamptz NULL`, `responded_at timestamptz NULL`, `created_at timestamptz NOT NULL`.

`fulfilment_proposal_items`: `id uuid PK`, `proposal_id uuid NOT NULL FK fulfilment_proposals`, `order_item_id uuid NOT NULL FK order_items`, `original_quantity_snapshot numeric(12,3) NOT NULL`, `proposed_quantity numeric(12,3) NOT NULL`, `unavailable_quantity numeric(12,3) NOT NULL`, `reason text NULL`. Unique `(proposal_id, order_item_id)`; check proposed_quantity >= 0, unavailable_quantity >= 0, proposed_quantity + unavailable_quantity = original_quantity_snapshot. A proposal can only reduce quantities; it cannot increase the originally ordered quantity.

The customer response timeout duration is unresolved and must be configurable. Enforce one pending proposal per order. On approval, atomically mark the proposal accepted, update order_item_fulfilment_states, release only the unavailable quantity from inventory reservations, update current order totals and insert an order_amount_revisions row. On rejection or timeout, cancel the entire order and release all remaining reservations. Do not apply the proposed amount breakdown before customer approval. All actions must be idempotent and recorded in order_status_history.

**Order relationship and lifecycle integrity constraints**

- Define unique keys `order_items(id, order_id)` and `order_items(id, outlet_product_variant_id)`. This allows child records to prove that an order item and its selected variant belong to the same order/variant.
- Add `order_id uuid NOT NULL` to `fulfilment_proposal_items`. Define unique `fulfilment_proposals(id, order_id)`; enforce composite FKs `(proposal_id, order_id)` → `fulfilment_proposals(id, order_id)` and `(order_item_id, order_id)` → `order_items(id, order_id)`. A proposal must never alter an item from another order.
- Define unique `fulfilment_proposals(id, order_id)` and enforce `order_amount_revisions(source_fulfilment_proposal_id, order_id)` → `fulfilment_proposals(id, order_id)` when the source proposal is present. This prevents a revision from citing another order's proposal.
- Enforce `inventory_reservations(order_item_id, outlet_product_variant_id)` against the matching `order_items(id, outlet_product_variant_id)` key, so stock can only be reserved/released for the exact variant ordered.
- Merchant rejection/cancellation and system timeout must record the correct actor type and reason code in `order_status_history`. Merchant cancellation reason codes are restricted to the confirmed set; OTHER requires text. Status-history inserts are append-only and committed atomically with the current order state.
- Customer/merchant/system cancellation that requires a UPI refund creates the corresponding refund case in the same transaction or through a transactional outbox with a unique source-event reference. COD cancellation creates no customer refund case. Refund execution remains Admin-reviewed/manual under the confirmed first-release workflow.

### 6.7 Delivery

#### deliveries

Purpose: Delivery execution record associated with an order.

Columns: `id uuid PK`, `order_id uuid NOT NULL UNIQUE FK orders`, `status varchar(32) NOT NULL`, `assigned_partner_id uuid NULL FK delivery_partners` (transactionally maintained projection of the accepted assignment/active-assignment guard), `pickup_address_snapshot jsonb NOT NULL`, `dropoff_address_snapshot jsonb NOT NULL`, `pickup_latitude numeric(10,7) NOT NULL`, `pickup_longitude numeric(10,7) NOT NULL`, `dropoff_latitude numeric(10,7) NOT NULL`, `dropoff_longitude numeric(10,7) NOT NULL`, `route_distance_meters integer NULL`, `estimated_duration_seconds integer NULL`, `picked_up_at timestamptz NULL`, `delivered_at timestamptz NULL`, `return_required boolean NOT NULL DEFAULT false`, `return_started_at timestamptz NULL`, `returned_to_outlet_at timestamptz NULL`, `return_received_at timestamptz NULL`, `return_reason_code varchar(40) NULL`, `created_at`, `updated_at`.

Keep delivery address snapshots independent of later customer address edits. Road-route distance provider and authoritative calculation rules are external integration decisions.

#### delivery_assignments

Purpose: Preserve every partner offer/assignment attempt and its result.

Columns: `id uuid PK`, `delivery_id uuid NOT NULL FK deliveries`, `delivery_partner_id uuid NOT NULL FK delivery_partners`, `search_round integer NOT NULL`, `search_radius_km numeric(5,2) NOT NULL`, `status varchar(20) NOT NULL` (offered, accepted, declined, expired, cancelled, completed, transferred), `offered_at timestamptz NOT NULL`, `responded_at timestamptz NULL`, `offer_expires_at timestamptz NULL`, `partner_location_at_offer jsonb NOT NULL` (immutable initial location snapshot), `distance_to_pickup_meters integer NULL`, `created_at timestamptz NOT NULL`.

For merchant cancellation after partner allocation, preserve the partner's initial location/distance snapshot and record the partner's location/distance travelled at cancellation in the delivery event/financial adjustment evidence. The approved compensation formula remains a business rule and must not be inferred from these fields.

Define unique key `(id, delivery_id, delivery_partner_id)` on delivery_assignments. Index `(delivery_id, created_at)`, `(delivery_partner_id, status, created_at)`. Enforce at most one active accepted assignment per delivery and at most one active delivery per partner using the dedicated `delivery_partner_active_assignments` guard table, whose partner primary key and unique delivery/assignment keys provide enforceable database uniqueness. The current search progression is 5 km, then 7 km, then 10 km maximum; preserve actual search round/radius for audit. Allocation begins when the merchant marks the order Ready for Pickup. The active-assignment guard row is created on acceptance and is the database-enforced source for the one-active-delivery-per-partner invariant.

#### delivery_partner_active_assignments (recommended integrity guard)

Purpose: Enforce the one-active-delivery-per-partner and one-active-partner-per-delivery rules with database uniqueness, without relying on a cross-table partial unique index.

Columns: `delivery_partner_id uuid PRIMARY KEY FK delivery_partners`, `delivery_id uuid NOT NULL UNIQUE FK deliveries`, `assignment_id uuid NOT NULL UNIQUE FK delivery_assignments`, `activated_at timestamptz NOT NULL`.

Create this row in the same transaction that accepts an assignment. Enforce composite FK `(assignment_id, delivery_id, delivery_partner_id)` to `delivery_assignments(id, delivery_id, delivery_partner_id)`. The primary key prevents a partner from holding two active deliveries; the unique delivery_id prevents two active partners from owning the same delivery. Remove or transition the guard row only when the delivery is completed/cancelled or an Admin-controlled transfer has completed the required handover. A transfer must not release the outgoing partner's active guard before the incoming partner has accepted and the handover is confirmed.

#### delivery_transfers (recommended)

Purpose: Explicitly record an Admin-controlled transfer of an already accepted active delivery from one partner to another. A transfer is not an automatic reassignment.

Columns: `id uuid PK`, `delivery_id uuid NOT NULL FK deliveries`, `outgoing_assignment_id uuid NOT NULL FK delivery_assignments`, `incoming_assignment_id uuid NULL FK delivery_assignments`, `outgoing_partner_id uuid NOT NULL FK delivery_partners`, `incoming_partner_id uuid NOT NULL FK delivery_partners`, `handover_latitude numeric(10,7) NOT NULL`, `handover_longitude numeric(10,7) NOT NULL`, `handover_location_snapshot jsonb NULL`, `initiated_by_user_id uuid NOT NULL FK users`, `status varchar(24) NOT NULL` (pending_acceptance, accepted, handover_confirmed, received, cancelled), `reason text NOT NULL`, `initiated_at timestamptz NOT NULL`, `accepted_at timestamptz NULL`, `handed_over_at timestamptz NULL`, `received_at timestamptz NULL`, `created_at timestamptz NOT NULL`, `updated_at timestamptz NOT NULL`.

Define composite foreign keys from `(outgoing_assignment_id, delivery_id, outgoing_partner_id)` and, when populated, `(incoming_assignment_id, delivery_id, incoming_partner_id)` to `delivery_assignments(id, delivery_id, delivery_partner_id)`. Add `CHECK (outgoing_partner_id <> incoming_partner_id)`. The handover coordinates are a snapshot of the outgoing partner's approved/current location when Admin initiates the transfer. The incoming partner must travel to that handover location; do not substitute the merchant outlet or customer location. Enforce at most one pending transfer per delivery with a partial unique index on `delivery_id` while status is `pending_acceptance`, `accepted` or `handover_confirmed`. Update assignment/delivery ownership only through a transaction that validates both partners, active-delivery limits and handover state. Record every transition in `delivery_events`. Exact acceptance and timeout policy remains unresolved.

#### delivery_events

Purpose: Append-only delivery status and exception history.

Columns: `id uuid PK`, `delivery_id uuid NOT NULL FK deliveries`, `assignment_id uuid NULL FK delivery_assignments`, `event_type varchar(40) NOT NULL`, `from_status varchar(32) NULL`, `to_status varchar(32) NULL`, `actor_user_id uuid NULL FK users`, `reason_code varchar(40) NULL`, `metadata jsonb NOT NULL DEFAULT '{}'`, `created_at timestamptz NOT NULL`.

Index `(delivery_id, created_at)`.

#### delivery_location_updates

Purpose: Time-series partner location updates during permitted delivery activity.

Columns: `id bigserial PK`, `delivery_id uuid NOT NULL FK deliveries`, `delivery_partner_id uuid NOT NULL FK delivery_partners`, `latitude numeric(10,7) NOT NULL`, `longitude numeric(10,7) NOT NULL`, `accuracy_meters numeric(8,2) NULL`, `recorded_at timestamptz NOT NULL`, `received_at timestamptz NOT NULL DEFAULT now()`.

High-volume table: partition by time if volume warrants it; index `(delivery_id, recorded_at DESC)`. Define strict retention and access controls. Do not collect continuous background location unless explicitly justified and approved.

### 6.8 Payments, collections and partner deposits

#### order_payments

Purpose: Payment aggregate for the amount due on an order.

Columns: `id uuid PK`, `order_id uuid NOT NULL UNIQUE FK orders`, `method varchar(16) NOT NULL` (COD, UPI), `amount_due numeric(12,2) NOT NULL`, `amount_collected numeric(12,2) NOT NULL DEFAULT 0`, `currency_code char(3) NOT NULL DEFAULT 'INR'`, `status varchar(24) NOT NULL`, `fully_collected_at timestamptz NULL`, `created_at`, `updated_at`.

Define unique key `(id, order_id, method)` on order_payments. Use exactly one payment aggregate per order for the current single-method checkout baseline. Support multiple transaction attempts/collection records under that aggregate, but do not assume split tender or multiple customer payment methods per order. Add `CHECK (amount_due >= 0)` and `CHECK (amount_collected >= 0 AND amount_collected <= amount_due)`. The order-creation transaction must set amount_due equal to the immutable order grand_total. Treat amount_collected as a transactionally maintained projection of confirmed collection records, not an independently editable balance.

#### payment_transactions

Purpose: Record provider or internal payment attempts and results.

Columns: `id uuid PK`, `order_payment_id uuid NOT NULL FK order_payments`, `provider varchar(40) NULL`, `provider_reference varchar(160) NULL`, `transaction_type varchar(24) NOT NULL` (collection, refund, reversal), `status varchar(24) NOT NULL`, `amount numeric(12,2) NOT NULL`, `currency_code char(3) NOT NULL DEFAULT 'INR'`, `idempotency_key varchar(120) NULL`, `payment_collection_id uuid NULL FK payment_collections`, `refund_case_id uuid NULL FK refund_cases`, `initiated_at timestamptz NOT NULL`, `completed_at timestamptz NULL`, `raw_reference_metadata jsonb NULL`, timestamps.

Unique provider reference where supplied. If a transaction-level idempotency key is retained here, scope its uniqueness by `(order_payment_id, transaction_type, idempotency_key)` with a partial unique index for non-null keys; the global request idempotency record remains authoritative for API retries. Never store credentials, full bank details or sensitive payment authentication data in metadata.

#### payment_collections

Purpose: Record money collected from a customer and the collection context.

Columns: `id uuid PK`, `order_payment_id uuid NOT NULL FK order_payments`, `order_id uuid NOT NULL FK orders`, `delivery_id uuid NULL FK deliveries`, `collected_by_partner_id uuid NULL FK delivery_partners`, `method varchar(16) NOT NULL` (COD, UPI), `amount numeric(12,2) NOT NULL CHECK (amount > 0)`, `status varchar(24) NOT NULL` (reported, confirmed, disputed, reversed), `collected_at timestamptz NULL`, `external_reference varchar(160) NULL`, `evidence_asset_id uuid NULL FK media_assets`, `collection_mode varchar(32) NULL` (provider-neutral; final UPI collection model not approved), `verification_method varchar(32) NULL`, `verified_by_user_id uuid NULL FK users`, `verified_at timestamptz NULL`, `verification_notes text NULL`, `created_at timestamptz NOT NULL`.

When `delivery_id` and `collected_by_partner_id` are supplied, validate that the partner is the accepted/authorized partner for that delivery at the time of collection; do not accept a client-supplied partner identity as authority. A collection record is evidence of an asserted/verified collection, not proof by itself. Verification rules differ by method and must be finalized after compliance review. Because order_id and method are repeated for efficient reconciliation, define a composite FK from `payment_collections(order_payment_id, order_id, method)` to `order_payments(id, order_id, method)`. This prevents a collection from referencing another order or recording a method different from the order's selected payment method.

#### partner_deposits

Purpose: Record accumulated amounts a delivery partner reports depositing to Lahm.

Columns: `id uuid PK`, `delivery_partner_id uuid NOT NULL FK delivery_partners`, `deposit_reference varchar(120) NULL`, `submitted_amount numeric(12,2) NOT NULL CHECK (submitted_amount >= 0)`, `verified_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (verified_amount BETWEEN 0 AND submitted_amount)`, `status varchar(24) NOT NULL` (submitted, verified, partially_verified, disputed, resolved), `submitted_at timestamptz NOT NULL`, `reviewed_at timestamptz NULL`, `reviewed_by_user_id uuid NULL FK users`, `discrepancy_reason text NULL`, `evidence_asset_id uuid NULL FK media_assets`, `resolved_at timestamptz NULL`, `resolved_by_user_id uuid NULL FK users`, `resolution_reason text NULL`, timestamps.

Only verified amounts reduce the partner's outstanding balance. Maintain separate outstanding COD and UPI balances by reconciling confirmed `payment_collections.method` against verified `partner_deposit_components.method`; do not collapse them into one undifferentiated balance. A disputed amount remains outstanding until Admin resolves it and records any adjustment. Overdue balances are visible to Admin but do not automatically block new assignments.

#### partner_deposit_components

#### partner_deposit_verification_events

Purpose: Append-only audit history for every Admin verification or dispute-resolution action on a partner deposit. The current status and verified amounts on the parent/component rows are projections; this table preserves every prior decision.

Columns: `id uuid PK`, `partner_deposit_id uuid NOT NULL FK partner_deposits`, `partner_deposit_component_id uuid NULL FK partner_deposit_components`, `event_type varchar(24) NOT NULL` (verified, partially_verified, disputed, dispute_resolved, adjustment), `method varchar(16) NULL` (COD, UPI; required for component-specific events), `submitted_amount_snapshot numeric(12,2) NOT NULL`, `verified_amount_before numeric(12,2) NOT NULL`, `verified_amount_after numeric(12,2) NOT NULL`, `balance_adjustment_amount numeric(12,2) NOT NULL DEFAULT 0`, `reason text NULL`, `evidence_asset_id uuid NULL FK media_assets`, `actor_user_id uuid NOT NULL FK users`, `created_at timestamptz NOT NULL`. Events are append-only. The verification transaction updates the component, deposit aggregate, method-specific collection balance and event row atomically. A disputed portion remains outstanding until an explicit resolution event updates the verified amount/approved balance adjustment.

Purpose: Preserve the separate COD and UPI breakdown of combined deposits.

Columns: `id uuid PK`, `partner_deposit_id uuid NOT NULL FK partner_deposits`, `method varchar(16) NOT NULL` (COD, UPI), `submitted_amount numeric(12,2) NOT NULL`, `verified_amount numeric(12,2) NOT NULL DEFAULT 0`.

Unique `(partner_deposit_id, method)`; require submitted_amount >= 0 and verified_amount BETWEEN 0 AND submitted_amount. Sum of components must reconcile to deposit submitted/verified totals using transactional validation. Because this is an aggregate cross-row invariant, enforce it in the deposit submission/verification transaction (or a deferred constraint trigger), not with a simple row-level CHECK.

#### partner_collection_balances

Purpose: Fast, method-separated operational projection of each delivery partner's outstanding COD and UPI collections and daily deposit deadline. This is a projection, not the accounting source of truth.

Columns: `id uuid PK`, `delivery_partner_id uuid NOT NULL FK delivery_partners`, `method varchar(16) NOT NULL` (COD, UPI), `outstanding_amount numeric(12,2) NOT NULL DEFAULT 0`, `oldest_unsettled_collection_at timestamptz NULL`, `next_deposit_due_at timestamptz NULL`, `overdue_since timestamptz NULL`, `last_verified_deposit_at timestamptz NULL`, `updated_at timestamptz NOT NULL`. Unique `(delivery_partner_id, method)`; check outstanding_amount >= 0.

Maintain this projection from confirmed collection records minus verified deposit components for the same partner and method. Only verified deposit amounts reduce the outstanding amount. The deposit deadline is end of the applicable working day, or the following morning where same-day deposit is impractical. Exact cutoff, working-day/holiday calendar and deadline calculation are configurable decisions still to finalize. Overdue balances must be visible to Admin; overdue status must not automatically block delivery assignments. Reconcile this projection against the underlying collection/deposit records and journal postings.

#### deposit_verification_events

Purpose: Audit deposit review and dispute resolution.

Columns: `id uuid PK`, `partner_deposit_id uuid NOT NULL FK partner_deposits`, `event_type varchar(24) NOT NULL`, `submitted_amount numeric(12,2) NULL`, `verified_amount numeric(12,2) NULL`, `method varchar(16) NULL` (COD, UPI when the event is method-specific), `verified_amount_before numeric(12,2) NULL`, `verified_amount_after numeric(12,2) NULL`, `resolution_adjustment_amount numeric(12,2) NULL`, `reason text NULL`, `actor_user_id uuid NOT NULL FK users`, `created_at timestamptz NOT NULL`.

### 6.9 Refunds, returns and financial accountability

#### refund_cases

Purpose: Track a requested/approved refund independently from payment-provider execution.

Columns: `id uuid PK`, `order_id uuid NOT NULL FK orders`, `customer_id uuid NOT NULL FK customer_profiles`, `requested_by_user_id uuid NULL FK users`, `reason_code varchar(40) NOT NULL`, `reason text NULL`, `status varchar(24) NOT NULL` (requested, under_review, approved, rejected, processing, partially_refunded, refunded, failed), `requested_amount numeric(12,2) NOT NULL`, `approved_amount numeric(12,2) NULL`, `refunded_amount numeric(12,2) NOT NULL DEFAULT 0`, `refund_destination_id uuid NULL FK refund_destinations` (for approved manual refund destination where required), `decision_by_user_id uuid NULL FK users`, `decision_at timestamptz NULL`, `source_order_status_history_id uuid NULL UNIQUE FK order_status_history` (for system-created cancellation/timeout refund cases), `created_at`, `updated_at`.

Define unique key `(id, customer_id)` on orders and refund_destinations, and enforce `(order_id, customer_id)` from refund_cases to orders plus `(refund_destination_id, customer_id)` from refund_cases to refund_destinations. This prevents a refund case from using another customer's nominated bank/UPI destination. Allow multiple refund cases per order only if the business rules permit separate partial claims; otherwise enforce a controlled aggregate. Require `requested_amount > 0`, `approved_amount >= 0` when set, and `refunded_amount >= 0`; the approval/execution transaction must prevent approved/refunded totals from exceeding the order's refundable amount and reconcile each refund to its payment transactions. COD and UPI refund execution differ and must be represented in linked payment transactions.

#### refund_destinations (recommended)

Purpose: Store the customer's nominated bank account or UPI ID for refunds that require a customer-provided destination. Keep this separate from customer profile and ordinary address data.

Columns: `id uuid PK`, `customer_id uuid NOT NULL FK customer_profiles`, `destination_type varchar(16) NOT NULL` (bank_account, upi_id), `account_holder_name varchar(160) NULL`, `account_number_encrypted text NULL`, `ifsc_encrypted text NULL`, `upi_id_encrypted text NULL`, `verification_status varchar(24) NOT NULL`, `is_default boolean NOT NULL DEFAULT false`, `verified_at timestamptz NULL`, `created_at timestamptz NOT NULL`, `updated_at timestamptz NOT NULL`, `deleted_at timestamptz NULL`.

Define unique key `(id, customer_id)` for composite ownership references. Treat each destination row as an immutable version; changes create a new destination record and retain the previous record for historical refund audit. Add a CHECK constraint requiring the appropriate encrypted fields for `destination_type` (bank account requires account number and IFSC; UPI requires UPI ID) and forbidding unrelated destination fields. Encrypt sensitive values using managed keys, expose only masked values to the customer and restrict full-value access to the authorized refund workflow. Record destination changes and verification events. Do not store bank/UPI details in generic refund notes or JSON metadata.

#### refund_responsibility_allocations

Purpose: Store the confirmed responsibility split for each approved refund.

Columns: `id uuid PK`, `refund_case_id uuid NOT NULL FK refund_cases`, `responsible_party_type varchar(16) NOT NULL` (merchant, partner, platform), `merchant_id uuid NULL FK merchant_accounts`, `delivery_partner_id uuid NULL FK delivery_partners`, `amount numeric(12,2) NOT NULL CHECK (amount >= 0)`, `recovered_amount numeric(12,2) NOT NULL DEFAULT 0`, `status varchar(20) NOT NULL`, `created_at timestamptz NOT NULL`.

Exactly one responsible party reference must match party type, enforced with a CHECK constraint. The sum of approved allocations must equal the approved refund amount. The total responsibility shares are 100% of the allocated refund; enforce this aggregate rule in the refund-approval transaction because a row-level CHECK cannot validate a sum across rows. If responsibility is later reversed, record a compensating financial adjustment; never overwrite the original allocation.

#### return_requests

Purpose: Customer clothing-return request workflow.

Columns: `id uuid PK`, `order_id uuid NOT NULL FK orders`, `customer_id uuid NOT NULL FK customer_profiles`, `merchant_id uuid NOT NULL FK merchant_accounts`, `status varchar(24) NOT NULL`, `reason_code varchar(40) NOT NULL`, `reason text NULL`, `requested_at timestamptz NOT NULL`, `merchant_decided_at timestamptz NULL`, `merchant_decided_by_user_id uuid NULL FK users`, `customer_cancelled_at timestamptz NULL`, timestamps.

Define unique key `(id, customer_id, merchant_id)` on orders and enforce `(order_id, customer_id, merchant_id)` from return_requests to orders. This prevents a return request from combining one customer's identity or a different merchant with another order. Enforce the one-day return window and maximum two delivery/collection attempts in backend logic with transactional counters/history. The return-request window is one day from delivery completion under the confirmed requirement. Apply the exact inclusive/exclusive boundary consistently using the order's `delivered_at` instant and the platform's Asia/Kolkata presentation timezone; do not extend the window based on client device time.

#### return_items

Purpose: Items and quantities included in a clothing return.

Columns: `id uuid PK`, `return_request_id uuid NOT NULL FK return_requests`, `order_id uuid NOT NULL FK orders`, `order_item_id uuid NOT NULL FK order_items`, `quantity numeric(12,3) NOT NULL CHECK (quantity > 0)`, `merchant_decision varchar(20) NOT NULL`.

Define unique keys `(id, order_id)` on return_requests and order_items; enforce `(return_request_id, order_id)` and `(order_item_id, order_id)` composite foreign keys so a return cannot include an item from another order. The transaction must also ensure cumulative returned quantity does not exceed the purchased quantity.

#### return_evidence

Purpose: Evidence photos/files associated with a return or refund claim.

Columns: `id uuid PK`, `return_request_id uuid NULL FK return_requests`, `refund_case_id uuid NULL FK refund_cases`, `file_asset_id uuid NOT NULL FK media_assets`, `uploaded_by_user_id uuid NOT NULL FK users`, `created_at timestamptz NOT NULL`.

Require exactly one parent (return request or refund case) with a CHECK constraint. Apply access and retention controls.

#### return_status_history

Purpose: Append-only return lifecycle and attempt history.

Columns: `id uuid PK`, `return_request_id uuid NOT NULL FK return_requests`, `from_status varchar(24) NULL`, `to_status varchar(24) NOT NULL`, `actor_user_id uuid NULL FK users`, `event_type varchar(32) NOT NULL`, `attempt_number smallint NULL`, `reason text NULL`, `created_at timestamptz NOT NULL`.

Enforce `attempt_number BETWEEN 1 AND 2` when a delivery/collection attempt is recorded; the transactional return workflow must prevent a third attempt. Validate the one-day request window against the order's delivered_at timestamp using the approved timezone/boundary rule.

### 6.10 Financial ledger, adjustments and settlements

#### delivery_earnings

Purpose: Preserve the earning calculation for each completed/eligible delivery before it is included in a weekly partner payout.

Columns: `id uuid PK`, `delivery_id uuid NOT NULL UNIQUE FK deliveries`, `delivery_partner_id uuid NOT NULL FK delivery_partners`, `earning_distance_meters_snapshot integer NOT NULL`, `minimum_base_earning_snapshot numeric(12,2) NOT NULL`, `distance_earning_amount numeric(12,2) NOT NULL`, `total_earning_amount numeric(12,2) NOT NULL`, `rate_configuration_snapshot jsonb NOT NULL`, `status varchar(20) NOT NULL` (pending, accrued, adjusted, reversed), `calculated_at timestamptz NOT NULL`, `created_at timestamptz NOT NULL`.

The initial earnings distance is the same road-route distance between the ordering outlet and customer address used for the customer delivery charge; do not use the partner's actual GPS-tracked travel distance for the initial earnings calculation. Each eligible delivery receives an Admin-configurable minimum base earning plus the applicable distance-based amount. Snapshot the rate configuration and distance used. Exact rate slabs, base amount, rounding and exception/return/failed-delivery compensation remain unresolved and must not be hardcoded. COD/UPI collections are liabilities to Lahm and are not partner earnings.

#### financial_accounts

Purpose: Ledger accounts for platform, merchant and partner balances.

Columns: `id uuid PK`, `account_code varchar(60) NOT NULL UNIQUE`, `owner_type varchar(16) NOT NULL` (platform, merchant, partner), `merchant_id uuid NULL FK merchant_accounts`, `delivery_partner_id uuid NULL FK delivery_partners`, `account_type varchar(32) NOT NULL`, `currency_code char(3) NOT NULL DEFAULT 'INR'`, `is_active boolean NOT NULL DEFAULT true`, `created_at timestamptz NOT NULL`.

Exactly one owner reference is required for merchant/partner accounts; platform accounts have neither. Add a CHECK constraint matching `owner_type` to the required nullable owner FK columns and enforce owner-specific uniqueness with partial unique indexes: `(merchant_id, account_type)` where owner_type='merchant'; `(delivery_partner_id, account_type)` where owner_type='partner'; and `(account_type)` where owner_type='platform'. This avoids PostgreSQL NULL-distinct uniqueness allowing duplicate platform accounts. Account model and accounting treatment require finance review.

#### journal_entries

Purpose: Immutable financial transaction header.

Columns: `id uuid PK`, `entry_number varchar(40) NOT NULL UNIQUE`, `source_type varchar(40) NOT NULL`, `source_id uuid NOT NULL`, `description text NOT NULL`, `status varchar(16) NOT NULL` (draft, posted), `entry_type varchar(40) NOT NULL`, `idempotency_key varchar(160) NOT NULL UNIQUE`, `reversal_of_entry_id uuid NULL FK journal_entries`, `effective_at timestamptz NOT NULL`, `created_by_user_id uuid NULL FK users`, `created_at timestamptz NOT NULL`.

#### journal_lines

Purpose: Debit/credit postings for a journal entry.

Columns: `id uuid PK`, `journal_entry_id uuid NOT NULL FK journal_entries`, `financial_account_id uuid NOT NULL FK financial_accounts`, `direction varchar(8) NOT NULL` (debit, credit), `amount numeric(12,2) NOT NULL CHECK (amount > 0)`, `currency_code char(3) NOT NULL`, `created_at timestamptz NOT NULL`.

A journal entry must balance (total debits = total credits per currency). Enforce posting through a single database transaction and a controlled service; use a deferred constraint trigger or posting procedure if database-level enforcement is needed. Posted journal lines are immutable; corrections use reversing entries.

#### financial_adjustments

Purpose: Track amounts owed, recovered or credited due to cancellations, refunds, responsibility changes, discrepancies or other approved events.

Columns: `id uuid PK`, `source_type varchar(40) NOT NULL`, `source_id uuid NOT NULL`, `debtor_type varchar(16) NOT NULL`, `merchant_id uuid NULL FK merchant_accounts`, `delivery_partner_id uuid NULL FK delivery_partners`, `creditor_account_id uuid NOT NULL FK financial_accounts`, `original_amount numeric(12,2) NOT NULL`, `outstanding_amount numeric(12,2) NOT NULL`, `status varchar(20) NOT NULL`, `reason_code varchar(40) NOT NULL`, `idempotency_key varchar(160) NOT NULL UNIQUE`, `journal_entry_id uuid NULL FK journal_entries` (required once the adjustment is approved/posted), `created_at timestamptz NOT NULL`, `resolved_at timestamptz NULL`.

Use ledger postings as the accounting source of truth. Add a CHECK constraint so `debtor_type` matches exactly one of merchant_id or delivery_partner_id; platform is not a debtor in this table unless explicitly added as a supported party type. Also enforce `original_amount >= 0` and `outstanding_amount BETWEEN 0 AND original_amount`; reductions must be transactionally reconciled with journal postings. This table is an operational subledger/work queue for amounts to recover or credit, not a substitute for journal entries. Negative settlement balances are permitted where the requirements allow them.

#### merchant_settlements

Purpose: Weekly merchant settlement statement and processing record for the initial release. The weekly cadence is confirmed; the exact weekly day and cutoff period remain unresolved.

Columns: `id uuid PK`, `merchant_id uuid NOT NULL FK merchant_accounts`, `outlet_id uuid NULL FK merchant_outlets`, `period_start date NOT NULL`, `period_end date NOT NULL`, `gross_product_sales_amount numeric(12,2) NOT NULL` (product subtotal only; exclude customer delivery charges), `commission_amount numeric(12,2) NOT NULL`, `refund_deductions numeric(12,2) NOT NULL DEFAULT 0`, `other_adjustments numeric(12,2) NOT NULL DEFAULT 0`, `net_payable numeric(12,2) NOT NULL`, `status varchar(20) NOT NULL`, `payout_instrument_id uuid NULL FK merchant_payout_instruments`, `payment_reference varchar(160) NULL`, `paid_at timestamptz NULL`, `processed_by_user_id uuid NULL FK users`, `processed_at timestamptz NULL`, timestamps.

Enforce `(outlet_id, merchant_id)` as a composite FK to `merchant_outlets(id, merchant_id)` when outlet_id is present, and `(payout_instrument_id, merchant_id)` as a composite FK to `merchant_payout_instruments(id, merchant_id)`. Add `CHECK (period_end >= period_start)`. Enforce one settlement per merchant and weekly period/scope; use partial unique indexes for outlet-specific rows and a separate unique index for merchant-wide rows where outlet_id IS NULL. Weekly day/cutoff and treatment of pending orders/refunds/disputes remain unresolved. Preserve the payout-instrument reference and payment reference used for each completed settlement. Exact commission, tax, delivery and adjustment formula remains unresolved.

#### merchant_settlement_lines

Purpose: Explain each order, commission, refund and adjustment included in a settlement.

Columns: `id uuid PK`, `settlement_id uuid NOT NULL FK merchant_settlements`, `source_type varchar(32) NOT NULL`, `source_id uuid NOT NULL`, `line_type varchar(24) NOT NULL`, `description text NULL`, `amount numeric(12,2) NOT NULL`, `commission_basis_amount numeric(12,2) NULL`, `commission_rate_snapshot numeric(9,4) NULL`, `rate_configuration_snapshot jsonb NULL`, `journal_entry_id uuid NULL FK journal_entries`, `idempotency_key varchar(160) NOT NULL UNIQUE`, `created_at timestamptz NOT NULL`.

#### partner_payouts

Purpose: Weekly delivery partner earning statement and payout for the initial release. The weekly cadence is confirmed; the exact weekly day and cutoff period remain unresolved.

Columns: `id uuid PK`, `delivery_partner_id uuid NOT NULL FK delivery_partners`, `period_start date NOT NULL`, `period_end date NOT NULL`, `gross_earnings numeric(12,2) NOT NULL`, `adjustments numeric(12,2) NOT NULL DEFAULT 0`, `deposit_offsets numeric(12,2) NOT NULL DEFAULT 0`, `net_payable numeric(12,2) NOT NULL`, `status varchar(20) NOT NULL`, `payout_instrument_id uuid NULL FK partner_payout_instruments`, `payment_reference varchar(160) NULL`, `paid_at timestamptz NULL`, `processed_by_user_id uuid NULL FK users`, `processed_at timestamptz NULL`, timestamps.

Enforce `(payout_instrument_id, delivery_partner_id)` as a composite FK to `partner_payout_instruments(id, delivery_partner_id)`. Add `CHECK (period_end >= period_start)`. Preserve the payout-instrument reference and payment reference used for each completed payout. Negative balances may carry forward where required. The minimum base plus Admin-configurable distance rate/slabs are confirmed. Use the same outlet-to-customer road-route distance used for the customer delivery charge; do not use partner GPS-tracked distance. Exact amounts, slabs, rounding, tax treatment and exception/return/failed-delivery compensation remain unresolved.

#### partner_payout_lines

Purpose: Explain earnings and deductions by delivery or adjustment.

Columns: `id uuid PK`, `payout_id uuid NOT NULL FK partner_payouts`, `source_type varchar(32) NOT NULL`, `source_id uuid NOT NULL`, `line_type varchar(24) NOT NULL`, `description text NULL`, `amount numeric(12,2) NOT NULL`, `journal_entry_id uuid NULL FK journal_entries`, `idempotency_key varchar(160) NOT NULL UNIQUE`, `created_at timestamptz NOT NULL`.

#### merchant_settlement_payment_attempts

Purpose: Preserve every Admin-recorded bank/UPI payment attempt for a merchant settlement, including failures and retries.

Columns: `id uuid PK`, `settlement_id uuid NOT NULL FK merchant_settlements`, `attempt_number integer NOT NULL`, `amount numeric(12,2) NOT NULL`, `method varchar(24) NOT NULL` (bank_transfer, UPI; supported bank rails such as NEFT/IMPS are represented in method/reference metadata), `status varchar(20) NOT NULL` (initiated, pending, succeeded, failed, reversed, outcome_unknown), `payment_reference varchar(160) NULL`, `failure_reason text NULL`, `processed_by_user_id uuid NOT NULL FK users`, `attempted_at timestamptz NOT NULL`, `completed_at timestamptz NULL`. Unique `(settlement_id, attempt_number)`. Failed/pending/unknown attempts do not mark the settlement paid. Only confirmed successful amounts reduce the unpaid balance. Keep all attempts; a retry creates a new row.

#### partner_payout_payment_attempts

Purpose: Preserve every Admin-recorded bank/UPI payment attempt for a delivery partner payout, including failures and retries.

Columns: `id uuid PK`, `payout_id uuid NOT NULL FK partner_payouts`, `attempt_number integer NOT NULL`, `amount numeric(12,2) NOT NULL`, `method varchar(24) NOT NULL` (bank_transfer, UPI; supported bank rails such as NEFT/IMPS are represented in method/reference metadata), `status varchar(20) NOT NULL` (initiated, pending, succeeded, failed, reversed, outcome_unknown), `payment_reference varchar(160) NULL`, `failure_reason text NULL`, `processed_by_user_id uuid NOT NULL FK users`, `attempted_at timestamptz NOT NULL`, `completed_at timestamptz NULL`. Unique `(payout_id, attempt_number)`. Failed/pending/unknown attempts do not mark the payout paid. Only confirmed successful amounts reduce the unpaid balance. Keep all attempts; a retry creates a new row.

**Settlement and payout rules**

- Merchant settlements are weekly. Calculate merchant payable from product sales attributable to the merchant, less Lahm commission, less merchant-responsible deductions, plus/minus approved adjustments. Customer delivery charges are excluded from merchant product sales and commission.
- Delivery Partner earnings payouts are weekly. Calculate payable from accrued delivery earnings, less partner-responsible deductions, plus/minus approved adjustments. COD/UPI collection liabilities are tracked separately from partner earnings and must not be treated as income.
- Admin directly prepares, processes and records settlements/payouts in the initial release; no second Admin approval is required.
- Payouts are made by bank transfer or UPI. Record the actual method, payout destination version, payment date and transaction reference. Do not mark paid until the payment is confirmed successful. A failed payout remains outstanding and Admin may retry.
- Exact weekly cutoff/day, pending-order/refund/dispute treatment, commission percentage, tax/discount/refund calculation, partner earning rates, payout minimums, deposit-offset policy and retry limits remain unresolved. Do not hardcode them.
- The existing `deposit_offsets` field on partner payouts must not be used to net COD/UPI collections against earnings unless an explicit financial policy approves it. Keep collections and earnings as separate balances by default.

**Payment, collection and ledger integrity rules**

- Create exactly one `order_payments` row per order for the selected checkout method (COD or UPI). `amount_due` equals the order's current payable amount at placement; any approved partial-fulfilment revision must update the amount due through the same audited transaction. The selected method is not silently changed after order placement.
- `payment_collections` records each actual customer collection. `order_payments.amount_collected` is a projection of confirmed collections, not a client-editable amount. Total confirmed collections must never exceed the current amount due. Preserve separate transaction attempts and partial collections; split tender is not part of the current baseline.
- Keep the UPI collection mode provider-neutral until the SRS/API conflict is resolved and the operating model receives legal/accounting/bank/payment-provider approval. Do not treat a partner assertion or screenshot alone as verified UPI collection.
- Maintain one partner collection balance per method (COD and UPI). Calculate outstanding as confirmed order collections less verified deposit components for the same partner and method. A combined deposit is still split into COD and UPI components; each method reconciles independently. Only Admin-verified component amounts reduce outstanding.
- Partners must deposit accumulated collections by the end of each working day; if same-day deposit is impractical, by the following morning. The balance projection records the applicable due time and overdue state. Exact cutoff time and working-day/holiday rules remain configurable and unresolved. Overdue balances are shown to Admin; no automatic delivery-assignment block is allowed.
- Admin deposit outcomes are Verified, Partially Verified or Disputed. A partner submission does not clear balances automatically. A disputed amount remains outstanding until Admin records the resolution, reason and any resulting balance adjustment. Preserve each verification/dispute event and method-specific before/after verified amounts.
- Merchant settlements and partner earnings payouts are weekly. Admin directly processes/records them in the initial release; no second Admin approval is required. Bank transfer or UPI is the confirmed payout method category. A failed, pending or uncertain payout remains unpaid; each retry is a new immutable payment-attempt row, and only confirmed successful payment reduces the outstanding payable.
- Merchant payable is product sales less Lahm commission, less merchant-responsible deductions, plus/minus approved adjustments. Customer delivery charges are excluded from merchant sales and commission. Commission is a percentage of product subtotal, but the actual percentage and tax/refund/discount treatment remain unresolved. Snapshot the rate/basis used on each settlement line once approved.
- Partner payout is accrued delivery earnings less partner-responsible deductions plus/minus approved adjustments. Delivery earnings use the same outlet-to-customer road-route distance as the delivery fee, not GPS-tracked partner travel distance, and include an Admin-configurable minimum base amount plus distance-based amount. Actual rates/slabs and exception calculations remain unresolved. COD/UPI collection balances are separate liabilities, not partner earnings; do not apply `deposit_offsets` unless an explicit policy later approves it.
- `partner_collection_balances` is a read/performance projection only. Journal entries and underlying collection/deposit records are the source of truth; projections must be reconcilable and rebuildable.
- Posted journal entries and lines are immutable. A correction or reversal is a new balanced journal entry linked through `reversal_of_entry_id`; never edit or delete a posted entry. Each journal entry balances debits and credits per currency and has a unique idempotency key. Post entries, update operational subledgers and insert outbox events in one transaction.
- A financial adjustment is not considered posted until its linked journal entry exists. Its debtor, creditor, source event, reason, idempotency key and outstanding amount must reconcile with journal postings. Responsibility allocation among merchant, delivery partner and Lahm must total 100% when used; exact calculation rules remain unresolved.

**Financial uniqueness, posting and reconciliation constraints**

- Enforce one merchant settlement per merchant and period for merchant-wide settlements with a partial unique index on `(merchant_id, period_start, period_end)` where `outlet_id IS NULL`; enforce one per outlet and period with a partial unique index on `(merchant_id, outlet_id, period_start, period_end)` where `outlet_id IS NOT NULL`.
- Enforce one partner payout per delivery partner and period with unique `(delivery_partner_id, period_start, period_end)`.
- Enforce unique source-line identity in settlement/payout detail: `(settlement_id, source_type, source_id, line_type)` for merchant settlement lines and `(payout_id, source_type, source_id, line_type)` for partner payout lines, in addition to the line idempotency key. A retried batch must not duplicate a source line.
- `merchant_settlement_lines.commission_basis_amount` and `commission_rate_snapshot` record the exact basis/rate used for each commission line once the rate is approved. Customer delivery charges must never enter the merchant commission basis.
- `delivery_earnings` is the per-delivery earning source record. Partner payout lines reference this record; they must not recompute old delivery earnings from current Admin rate settings.
- Enforce `payment_transactions` idempotency by a partial unique index on `(order_payment_id, transaction_type, idempotency_key)` when the key is non-null, and unique provider reference where supplied. Refund transactions must link to the corresponding refund case; reversals must link to the original transaction and be recorded as new rows.
- The total of confirmed payment collections for an order must not exceed its current amount due. `order_payments.amount_collected` and `partner_collection_balances` are projections updated atomically from their source records, never manually edited as the accounting source.
- The sum of each deposit's COD/UPI submitted components must equal `partner_deposits.submitted_amount`; the sum of verified components must equal `partner_deposits.verified_amount`. Enforce this in the verification transaction or a deferred constraint trigger.
- For a posted financial adjustment, require a linked journal entry. Pending/unapproved adjustments may have no journal entry yet. Once posted, reductions to outstanding_amount must reconcile to the associated journal postings.
- A journal entry is posted only when its debit and credit totals balance per currency. Posted entries and lines are immutable. A reversal is a new posted entry with `reversal_of_entry_id`; never change the original posted entry to a mutable reversed state.

#### refund_responsibility_allocations

Purpose: Record Admin's responsibility split for each approved refund across Merchant, Delivery Partner and Lahm.

Columns: `id uuid PK`, `refund_case_id uuid NOT NULL FK refund_cases`, `responsible_party_type varchar(20) NOT NULL` (merchant, delivery_partner, lahm), `merchant_id uuid NULL FK merchant_accounts`, `delivery_partner_id uuid NULL FK delivery_partners`, `allocation_percentage numeric(5,2) NOT NULL`, `allocated_amount numeric(12,2) NOT NULL`, `created_by_user_id uuid NOT NULL FK users`, `created_at timestamptz NOT NULL`. Exactly one party reference is required for merchant/delivery_partner; Lahm has neither. Unique party per refund case. Allocation percentages must total 100% and allocated amounts must total the approved refund amount; enforce in one Admin approval transaction or deferred constraint trigger. Preserve prior allocations when Admin revises a decision; mark prior rows superseded or create an immutable allocation version so the audit history remains intact.

#### financial_adjustment_disputes

Purpose: Allow merchants and delivery partners to dispute refund-responsibility allocations or related financial deductions, with evidence and an auditable Admin decision.

Columns: `id uuid PK`, `financial_adjustment_id uuid NOT NULL FK financial_adjustments`, `submitted_by_user_id uuid NOT NULL FK users`, `submitted_by_party_type varchar(16) NOT NULL` (merchant, delivery_partner), `reason text NOT NULL`, `status varchar(20) NOT NULL` (submitted, under_review, accepted, partially_accepted, rejected), `evidence_asset_ids jsonb NULL` (asset IDs only; validate ownership and file metadata), `admin_decision_by_user_id uuid NULL FK users`, `admin_decision text NULL`, `decided_at timestamptz NULL`, `resulting_adjustment_id uuid NULL FK financial_adjustments`, `created_at timestamptz NOT NULL`, `updated_at timestamptz NOT NULL`. While disputed and under review, identify the disputed amount separately and do not silently treat it as undisputed debt. Exact submission window, evidence limits, review SLA and whether recovery pauses during review remain unresolved. If a deduction was already collected and the dispute is accepted, record a reversing journal entry and the amount due back to the party; do not edit a posted entry.

#### merchant_settlement_payment_attempts

Purpose: Retain each Admin-recorded merchant settlement bank/UPI payment attempt, including failure and retry history.

Columns: `id uuid PK`, `settlement_id uuid NOT NULL FK merchant_settlements`, `attempt_number integer NOT NULL`, `amount numeric(12,2) NOT NULL CHECK (amount > 0)`, `method varchar(24) NOT NULL` (bank_transfer, UPI), `status varchar(20) NOT NULL` (initiated, pending, succeeded, failed, reversed, outcome_unknown), `payment_reference varchar(160) NULL`, `failure_reason text NULL`, `processed_by_user_id uuid NOT NULL FK users`, `attempted_at timestamptz NOT NULL`, `completed_at timestamptz NULL`. Unique `(settlement_id, attempt_number)`. Failed/pending/unknown attempts remain outstanding; retries create new rows. Only confirmed successful payments reduce the unpaid balance and mark the settlement paid. A successful partial payment must be supported without falsely marking the entire settlement paid.

#### partner_payout_payment_attempts

Purpose: Retain each Admin-recorded delivery partner payout bank/UPI payment attempt, including failure and retry history.

Columns: `id uuid PK`, `payout_id uuid NOT NULL FK partner_payouts`, `attempt_number integer NOT NULL`, `amount numeric(12,2) NOT NULL CHECK (amount > 0)`, `method varchar(24) NOT NULL` (bank_transfer, UPI), `status varchar(20) NOT NULL` (initiated, pending, succeeded, failed, reversed, outcome_unknown), `payment_reference varchar(160) NULL`, `failure_reason text NULL`, `processed_by_user_id uuid NOT NULL FK users`, `attempted_at timestamptz NOT NULL`, `completed_at timestamptz NULL`. Unique `(payout_id, attempt_number)`. Failed/pending/unknown attempts remain outstanding; retries create new rows. Only confirmed successful payments reduce the unpaid balance and mark the payout paid. A successful partial payment must be supported without falsely marking the entire payout paid.

#### refund_responsibility_allocations

Purpose: Preserve Admin's approved responsibility split for each refund across Merchant, Delivery Partner and Lahm.

Columns: `id uuid PK`, `refund_case_id uuid NOT NULL FK refund_cases`, `allocation_version integer NOT NULL`, `responsible_party_type varchar(20) NOT NULL` (merchant, delivery_partner, lahm), `merchant_id uuid NULL FK merchant_accounts`, `delivery_partner_id uuid NULL FK delivery_partners`, `allocation_percentage numeric(5,2) NOT NULL`, `allocated_amount numeric(12,2) NOT NULL`, `created_by_user_id uuid NOT NULL FK users`, `created_at timestamptz NOT NULL`, `superseded_at timestamptz NULL`. Exactly one party reference is required for merchant/delivery_partner; Lahm has neither. Unique party per refund case/allocation version. For each active allocation version, percentages total 100% and amounts total the approved refund amount; enforce in the Admin approval transaction or deferred constraint trigger. Preserve old versions when Admin revises an allocation.

#### financial_adjustment_disputes

Purpose: Allow merchants and delivery partners to dispute refund-responsibility decisions or related financial deductions, with evidence and an auditable Admin decision.

Columns: `id uuid PK`, `financial_adjustment_id uuid NOT NULL FK financial_adjustments`, `submitted_by_user_id uuid NOT NULL FK users`, `submitted_by_party_type varchar(16) NOT NULL` (merchant, delivery_partner), `reason text NOT NULL`, `status varchar(20) NOT NULL` (submitted, under_review, accepted, partially_accepted, rejected), `admin_decision_by_user_id uuid NULL FK users`, `admin_decision text NULL`, `decided_at timestamptz NULL`, `resulting_adjustment_id uuid NULL FK financial_adjustments`, `created_at timestamptz NOT NULL`, `updated_at timestamptz NOT NULL`. Evidence uses the existing media-asset association pattern with ownership validation; do not store arbitrary client-supplied file URLs. While disputed and under review, identify the disputed amount separately and do not silently treat it as undisputed debt. Exact submission window, evidence limits, review SLA and whether recovery pauses during review remain unresolved. If a deduction was already collected and the dispute is accepted, record a reversing journal entry and amount due back; never edit a posted entry.

**Financial recovery rules**

- Merchant-responsible refund amounts are recovered from future merchant settlements. Apply recovery against the next settlement; if insufficient, deduct the available amount and carry the remainder forward. Keep each recovery linked to the original refund and each settlement deduction.
- Delivery-partner-responsible refund amounts are recovered from future delivery earnings on the same next-available-earnings/carry-forward basis. Preserve each recovery and deduction against the original refund and partner payout.
- Lahm-responsible refund amounts are recorded as platform expense and are not deducted from merchant or partner balances.
- Shared responsibility uses an Admin-entered percentage allocation across Merchant, Delivery Partner and Lahm totalling 100%. Exact amounts are calculated from the approved refund amount; retain allocation versions.
- A merchant/partner dispute must identify the disputed amount separately. If Admin accepts or partially accepts it, create a correcting adjustment and reversing journal posting as required. If an amount was already collected, record the amount due back to the party. Do not modify posted ledger entries.
- Refund allocation, responsibility recovery and deductions remain separately auditable. Exact tax, commission, multiple-refund and responsibility edge-case calculations remain unresolved.

### 6.11 Support, notifications and audit

#### support_tickets

Purpose: Support case opened by customer, merchant or delivery partner.

Columns: `id uuid PK`, `ticket_number varchar(32) NOT NULL UNIQUE`, `created_by_user_id uuid NOT NULL FK users`, `customer_id uuid NULL FK customer_profiles`, `merchant_id uuid NULL FK merchant_accounts`, `outlet_id uuid NULL FK merchant_outlets`, `delivery_partner_id uuid NULL FK delivery_partners`, `order_id uuid NULL FK orders`, `category varchar(32) NOT NULL` (order, payment, delivery, account, other), `subject varchar(180) NOT NULL`, `status varchar(24) NOT NULL` (open, in_progress, waiting_for_user, resolved, closed), `assigned_admin_user_id uuid NULL FK users`, `resolved_at timestamptz NULL`, `closed_at timestamptz NULL`, timestamps.

A ticket must identify exactly one owning actor context (customer, merchant or delivery partner) and may link to an order. Add a database CHECK constraint requiring exactly one of `customer_id`, `merchant_id` or `delivery_partner_id` to be non-null. The creator must be authorized for that owner context; enforce `(outlet_id, merchant_id)` as a composite FK when an outlet is supplied. Merchant owner tickets may be merchant-scoped; Outlet Manager tickets must be restricted to their assigned outlet and preserve that outlet scope. The workflow rule that Admin cannot directly close a ticket and the originating user confirms resolution before Closed must be enforced by backend transition rules and history.

#### support_ticket_status_history

Purpose: Append-only record of every support ticket status/assignment transition, including Admin action and user confirmation.

Columns: `id uuid PK`, `ticket_id uuid NOT NULL FK support_tickets`, `from_status varchar(24) NULL`, `to_status varchar(24) NOT NULL`, `changed_by_user_id uuid NULL FK users`, `actor_type varchar(20) NOT NULL` (customer, merchant, partner, admin, system), `reason text NULL`, `created_at timestamptz NOT NULL`.

Index `(ticket_id, created_at)`. Update current ticket status and append history in one transaction. Admin may move a ticket to Resolved but only the originating user may confirm it Closed; Closed is terminal under the current requirement.

#### support_messages

Purpose: Append-only conversation messages.

Columns: `id uuid PK`, `ticket_id uuid NOT NULL FK support_tickets`, `sender_user_id uuid NOT NULL FK users`, `message text NOT NULL`, `created_at timestamptz NOT NULL`, `edited_at timestamptz NULL`.

Prefer immutable messages; corrections should be appended or explicitly audited.

#### support_attachments

Purpose: Files attached to support messages.

Columns: `id uuid PK`, `support_message_id uuid NOT NULL FK support_messages`, `file_asset_id uuid NOT NULL FK media_assets`, `created_at timestamptz NOT NULL`.

Attachment count/size/type limits remain unresolved.

#### device_push_tokens

Purpose: Push token registration per device/app installation.

Columns: `id uuid PK`, `user_id uuid NOT NULL FK users`, `app_type varchar(24) NOT NULL`, `device_id varchar(160) NOT NULL`, `push_provider varchar(24) NOT NULL`, `token_encrypted text NOT NULL`, `last_seen_at timestamptz NOT NULL`, `revoked_at timestamptz NULL`, timestamps.

Unique active token/device identity as appropriate. Tokens must be revocable and protected.

#### notifications

Purpose: In-app notification record and recipient inbox.

Columns: `id uuid PK`, `recipient_user_id uuid NOT NULL FK users`, `event_type varchar(60) NOT NULL`, `title varchar(180) NOT NULL`, `body text NOT NULL`, `resource_type varchar(40) NULL`, `resource_id uuid NULL`, `read_at timestamptz NULL`, `created_at timestamptz NOT NULL`.

Index `(recipient_user_id, created_at DESC)` and unread filtering. Push payloads should contain minimal data and direct the app to fetch authorized current state.

#### notification_deliveries

Purpose: Track delivery attempts to push/email/SMS channels.

Columns: `id uuid PK`, `notification_id uuid NOT NULL FK notifications`, `channel varchar(20) NOT NULL`, `provider varchar(40) NOT NULL`, `status varchar(20) NOT NULL`, `attempt_count integer NOT NULL DEFAULT 0`, `provider_message_id varchar(160) NULL`, `last_error_code varchar(80) NULL`, `sent_at timestamptz NULL`, `created_at timestamptz NOT NULL`.

#### outbox_events

Purpose: Transactional outbox for reliable asynchronous events.

Columns: `id uuid PK`, `aggregate_type varchar(40) NOT NULL`, `aggregate_id uuid NOT NULL`, `event_type varchar(80) NOT NULL`, `payload jsonb NOT NULL`, `occurred_at timestamptz NOT NULL`, `published_at timestamptz NULL`, `attempt_count integer NOT NULL DEFAULT 0`, `last_error text NULL`.

Insert the outbox event in the same transaction as the business change. Background workers publish and mark events idempotently. Index unpublished events by `(published_at, occurred_at)`.

#### admin_audit_logs

Purpose: Immutable audit of sensitive Admin and system actions.

Columns: `id uuid PK`, `actor_user_id uuid NULL FK users`, `action varchar(80) NOT NULL`, `target_type varchar(40) NOT NULL`, `target_id uuid NOT NULL`, `reason text NULL`, `before_data jsonb NULL`, `after_data jsonb NULL`, `request_id varchar(100) NULL`, `ip_address inet NULL`, `created_at timestamptz NOT NULL`.

Do not log secrets or full sensitive documents. Restrict read access and prevent ordinary application roles from updating/deleting audit rows.

#### idempotency_records

Purpose: Prevent duplicate critical mutation processing.

Columns: `id uuid PK`, `scope varchar(80) NOT NULL`, `idempotency_key varchar(160) NOT NULL`, `actor_user_id uuid NULL FK users`, `request_hash text NOT NULL`, `response_status integer NULL`, `response_reference_type varchar(40) NULL`, `response_reference_id uuid NULL`, `status varchar(20) NOT NULL`, `expires_at timestamptz NOT NULL`, `created_at timestamptz NOT NULL`.

Unique `(scope, idempotency_key)`. Reuse of a key with a different request hash must be rejected. Retention period must exceed the realistic retry window and financial reconciliation needs.

#### media_assets

Purpose: Metadata for uploaded files stored in object storage.

Columns: `id uuid PK`, `storage_provider varchar(40) NOT NULL`, `bucket_name varchar(120) NOT NULL`, `object_key text NOT NULL`, `original_filename varchar(255) NULL`, `content_type varchar(120) NOT NULL`, `size_bytes bigint NOT NULL`, `checksum_sha256 char(64) NULL`, `uploaded_by_user_id uuid NULL FK users`, `scan_status varchar(20) NOT NULL`, `created_at timestamptz NOT NULL`, `deleted_at timestamptz NULL`.

Store file bytes outside PostgreSQL in private object storage. Use short-lived signed access and malware/content validation. Database metadata must not expose public permanent URLs for private evidence.

#### platform_settings

Purpose: Admin-managed platform configuration with auditability.

Columns: `id uuid PK`, `setting_key varchar(120) NOT NULL UNIQUE`, `setting_value jsonb NOT NULL`, `description text NULL`, `is_sensitive boolean NOT NULL DEFAULT false`, `updated_by_user_id uuid NULL FK users`, `updated_at timestamptz NOT NULL`.

Use typed configuration validation in the backend. Do not store secrets here in plaintext; use a secrets manager. Critical settings changes must create audit records.

## 7. Relationship overview

The following Mermaid ER diagram shows the principal relationships. The domain-specific entity definitions above contain the additional relationships and supporting tables.

```mermaid
erDiagram
  USERS ||--o| CUSTOMER_PROFILES : has
  USERS ||--o{ AUTH_SESSIONS : owns
  USERS ||--o| ADMIN_MEMBERSHIPS : admin_access
  CUSTOMER_PROFILES ||--o{ CUSTOMER_ADDRESSES : saves
  USERS ||--o{ MERCHANT_MEMBERSHIPS : assigned
  MERCHANT_ACCOUNTS ||--o{ MERCHANT_OUTLETS : owns
  MERCHANT_ACCOUNTS ||--o{ MERCHANT_MEMBERSHIPS : grants
  MERCHANT_OUTLETS ||--o{ MERCHANT_MEMBERSHIPS : scopes
  MERCHANT_ACCOUNTS ||--o{ PRODUCTS : owns
  MERCHANT_OUTLETS ||--o{ OUTLET_PRODUCTS : lists
  PRODUCTS ||--o{ OUTLET_PRODUCTS : offered_as
  PRODUCT_CATEGORIES ||--o{ PRODUCTS : categorizes
  OUTLET_PRODUCTS ||--|| INVENTORY_BALANCES : stock
  OUTLET_PRODUCTS ||--o{ INVENTORY_MOVEMENTS : movement
  CUSTOMER_PROFILES ||--o{ CARTS : owns
  MERCHANT_OUTLETS ||--o{ CARTS : selected_for
  CARTS ||--o{ CART_ITEMS : contains
  CARTS ||--o{ CHECKOUT_QUOTES : quotes
  CHECKOUT_QUOTES ||--o| ORDERS : creates
  CUSTOMER_PROFILES ||--o{ ORDERS : places
  MERCHANT_OUTLETS ||--o{ ORDERS : fulfils
  ORDERS ||--|{ ORDER_ITEMS : contains
  ORDERS ||--o{ ORDER_STATUS_HISTORY : history
  ORDER_ITEMS ||--o| INVENTORY_RESERVATIONS : reserves
  ORDERS ||--o| DELIVERIES : delivery
  DELIVERIES ||--o{ DELIVERY_ASSIGNMENTS : offers
  DELIVERY_PARTNERS ||--o{ DELIVERY_ASSIGNMENTS : receives
  DELIVERY_PARTNERS ||--o| DELIVERY_PARTNER_ACTIVE_ASSIGNMENTS : active_guard
  DELIVERIES ||--o| DELIVERY_PARTNER_ACTIVE_ASSIGNMENTS : active_guard
  DELIVERIES ||--o{ DELIVERY_TRANSFERS : transfers
  DELIVERY_PARTNERS ||--o{ DELIVERY_TRANSFERS : outgoing_or_incoming
  DELIVERIES ||--o{ DELIVERY_EVENTS : events
  ORDERS ||--|| ORDER_PAYMENTS : payable
  ORDER_PAYMENTS ||--o{ PAYMENT_TRANSACTIONS : attempts
  ORDER_PAYMENTS ||--o{ PAYMENT_COLLECTIONS : collections
  DELIVERY_PARTNERS ||--o{ PARTNER_DEPOSITS : deposits
  PARTNER_DEPOSITS ||--o{ PARTNER_DEPOSIT_COMPONENTS : breakdown
  ORDERS ||--o{ REFUND_CASES : claims
  REFUND_DESTINATIONS ||--o{ REFUND_CASES : selected_for
  CUSTOMER_PROFILES ||--o{ REFUND_DESTINATIONS : provides
  REFUND_CASES ||--o{ REFUND_RESPONSIBILITY_ALLOCATIONS : responsibility
  ORDERS ||--o{ RETURN_REQUESTS : returns
  RETURN_REQUESTS ||--o{ RETURN_ITEMS : includes
  FINANCIAL_ACCOUNTS ||--o{ JOURNAL_LINES : postings
  JOURNAL_ENTRIES ||--|{ JOURNAL_LINES : contains
  MERCHANT_ACCOUNTS ||--o{ MERCHANT_PAYOUT_INSTRUMENTS : paid_to
  DELIVERY_PARTNERS ||--o{ PARTNER_PAYOUT_INSTRUMENTS : paid_to
  MERCHANT_ACCOUNTS ||--o{ MERCHANT_SETTLEMENTS : settled
  MERCHANT_SETTLEMENTS ||--o{ MERCHANT_SETTLEMENT_LINES : details
  DELIVERY_PARTNERS ||--o{ PARTNER_PAYOUTS : paid
  PARTNER_PAYOUTS ||--o{ PARTNER_PAYOUT_LINES : details
  USERS ||--o{ SUPPORT_TICKETS : opens
  SUPPORT_TICKETS ||--o{ SUPPORT_TICKET_STATUS_HISTORY : history
  SUPPORT_TICKETS ||--o{ SUPPORT_MESSAGES : contains
  SUPPORT_MESSAGES ||--o{ SUPPORT_ATTACHMENTS : attaches
  USERS ||--o{ NOTIFICATIONS : receives
```

The ERD is intentionally a principal-domain overview, not a substitute for the complete column-level definitions. The final physical ERD should be generated from the reviewed schema model and split into domain diagrams for readability.

## 8. Critical constraints and integrity rules

### 8.1 One cart, one outlet

- `carts.outlet_id` is mandatory.
- Every cart item references an `outlet_product` whose `outlet_id` equals the cart's outlet.
- Enforce this using a composite unique key on `outlet_products(id, outlet_id)` plus a composite FK from `cart_items(outlet_product_id, cart_outlet_id)`, or use a transactionally enforced database trigger if the ORM mapping makes the composite relationship awkward.
- A cart cannot contain products from different outlets.

### 8.2 Inventory reservation and concurrency

Order placement must use one transaction:

1. Validate customer, outlet, address serviceability, outlet status and cart ownership.
2. Lock relevant inventory balance rows in a deterministic order, or perform conditional atomic updates.
3. Revalidate available quantity and current price/fees.
4. Create order and immutable order-item snapshots.
5. Increase reserved stock and create reservation + movement rows.
6. Create payment aggregate and initial order status history.
7. Mark cart converted/clear it only after successful order creation.
8. Insert outbox event.
9. Commit.

A conditional update pattern is recommended: update the balance only where `on_hand_quantity - reserved_quantity >= requested_quantity`; require exactly one row to be updated. Use row locks for multi-item orders and a consistent lock order to reduce deadlocks.

On merchant rejection, automatic cancellation or other valid release event, release reservations and write movements in the same transaction. Convert reserved quantity to consumed stock atomically at the final inventory-consumption milestone. The SRS confirms reservation and release rules but does not yet specify whether consumption occurs at dispatch, delivery completion or another milestone; keep this as an explicit unresolved business/operations decision and do not hardcode the milestone.

### 8.3 Order and payment idempotency

- Order creation must require a client idempotency key.
- Store request hash and final result in `idempotency_records`.
- Same key + same request returns the same result; same key + different payload is rejected.
- Payment provider callbacks/webhooks must be deduplicated by provider event/reference.
- Refund, deposit verification, settlement and payout processing must be idempotent.
- Client button disabling is helpful UX but not a correctness control.

### 8.4 Historical order integrity

- Snapshot product name, SKU, unit, quantity, unit price, tax basis and line total into order items.
- Snapshot delivery address and outlet/merchant identity needed for historical display.
- Store order-level item subtotal, tax, delivery fee, discounts and grand total.
- Later product, price, address or outlet changes must not rewrite historical orders.

### 8.5 Delivery assignment concurrency

- Assignment offers begin only after the order reaches Ready for Pickup.
- Preserve each search round, radius and offer result.
- Use a transaction/locking strategy so one partner cannot accept two concurrent assignments.
- Enforce at most one active delivery per partner and at most one active partner per delivery using the dedicated `delivery_partner_active_assignments` guard table. Do not rely on a cross-table partial unique index.
- Assignment acceptance and delivery current-state update must be atomic.
- The current 5 km → 7 km → 10 km search progression and one active delivery per partner are requirements; exact timeout/offer duration remains to be defined.

### 8.6 Financial integrity

- Use immutable journal entries and balanced debit/credit lines.
- Record refunds, responsibility allocations, merchant deductions, partner deductions, deposits and payouts as linked financial source events.
- Never overwrite a posted financial event. Use reversal/adjustment entries.
- Merchant/partner responsibility allocations for a refund must sum exactly to the approved amount, including Lahm's share.
- Negative merchant settlement/partner payable balances may be carried forward where the requirements permit.
- A partner deposit only reduces outstanding balance by the amount Admin verifies. Partially verified/disputed amounts remain outstanding.
- Reconcile payment collection totals, partner deposit components, journal entries and settlement/payout lines.

### 8.7 Authorization and ownership

- Customer queries must be scoped to the authenticated customer.
- Merchant owner access is scoped to the parent merchant; Outlet Manager access is scoped to the assigned outlet. Merchant documents, outlet listings, settlement destinations and merchant support tickets must preserve merchant/outlet ownership with composite constraints or equivalent transactional checks.
- Outlet manager memberships must not grant parent merchant or other outlet access.
- Delivery partners can access only their own profile, offers, accepted delivery and permitted related customer/order information.
- Admin access is currently one unrestricted Admin account model; granular Admin roles are deferred, but all sensitive Admin actions still require audit.
- Enforce access in backend service/query boundaries. Consider PostgreSQL RLS as additional protection, not the sole authorization mechanism.

## 9. Transaction boundaries

| Operation | Required atomic work |
| --- | --- |
| Customer order creation | Idempotency claim, cart validation, price/stock revalidation, order/items, stock reservation, payment aggregate, history, cart conversion, outbox |
| Merchant order rejection/cancellation | Validate transition, order status/history, release stock, payment/refund state as applicable, financial event, outbox |
| Merchant partial fulfilment acceptance | Validate proposal/deadline, update accepted quantities/totals, adjust reservations, history, outbox |
| Delivery assignment acceptance | Validate offer and partner eligibility, enforce one active delivery, set assignment/delivery state, event/outbox |
| Delivery completion | Validate OTP/proof and current state, mark completion, record event, finalize collection/earning events as applicable |
| Refund approval | Validate amount, allocate responsibility, create refund execution/financial postings, update order/payment state, audit/outbox |
| Partner deposit verification | Update verified amount/status, append verification event, post ledger entry, update outstanding balance, audit |
| Settlement/payout processing | Freeze statement lines, calculate net, create payment/payout transaction, post ledger, mark processed, audit |
| Admin correction | Validate allowed correction and reason, update current state, append history and audit, emit outbox |

External calls (payment provider, SMS, push, object storage, maps) must not be performed while holding long-running database transactions. Use an outbox/workflow state and idempotent callbacks to bridge external operations.

## 10. Indexing and performance strategy

Create indexes from actual query patterns and verify with EXPLAIN/production telemetry. Initial candidates:

- Users: unique partial indexes on normalized phone/email.
- Sessions: `(user_id, revoked_at, expires_at)`.
- Merchant approvals: `(registration_status, created_at)`.
- Outlets: `(merchant_id, operational_status)`; geo index if PostGIS used.
- Outlet products: unique active `(outlet_id, product_id)`; `(outlet_id, is_available)`.
- Inventory: PK by outlet_product_id; movements `(outlet_product_id, created_at DESC)`.
- Carts: partial unique active cart by customer; cart items unique `(cart_id, outlet_product_id)`.
- Orders: customer history `(customer_id, created_at DESC)`; outlet queue `(outlet_id, order_status, created_at)`; admin operational queue `(order_status, created_at)`.
- Delivery: `(status, created_at)`; assignments `(delivery_partner_id, status)`; events `(delivery_id, created_at)`.
- Payments: unique provider references; collections `(collected_by_partner_id, status, collected_at)`; deposits `(delivery_partner_id, status, submitted_at)`.
- Refunds: `(order_id, status, created_at)`; refund destinations by `(customer_id, verification_status)`; adjustments by debtor and status.
- Settlements/payouts: `(merchant_id, period_start, period_end)`, `(partner_id, period_start, period_end)`.
- Support: `(status, created_at)`, `(created_by_user_id, created_at DESC)`.
- Notifications: `(recipient_user_id, created_at DESC)`, partial unread index.
- Outbox: partial index on unpublished events ordered by occurred_at.
- Audit: `(target_type, target_id, created_at DESC)` and `(actor_user_id, created_at DESC)`.

Avoid indexing every column. Add composite indexes based on real filters/sorts and keep an eye on write amplification.

## 11. Data lifecycle, retention and deletion

| Data category | Recommended lifecycle |
| --- | --- |
| User profiles | Deactivate/anonymize only under an approved privacy/retention policy; do not cascade-delete financial history |
| Merchant/outlet/partner | Suspend/deactivate; preserve historical operational and financial records |
| Products/listings | Deactivate or soft-delete; preserve order snapshots and references |
| Carts | Expire/abandon according to a defined retention period; guest cart remains device-local before authentication |
| Orders/order items | Retain as durable business records; no hard delete |
| Inventory movements/reservations | Retain movements; reservations can be marked consumed/released/expired |
| Payment/refund/ledger/settlement | Immutable retention under legal/accounting requirements |
| Delivery location points | Short, purpose-limited retention; exact period unresolved |
| Documents/evidence | Private storage, strict access, retention/expiry rules based on legal and business requirements |
| Support messages/attachments | Retain according to support/legal policy; avoid indefinite retention without justification |
| Notifications | User-visible retention policy; old delivery-attempt details may be archived |
| OTP challenges/sessions | Short retention; purge expired/revoked records safely |
| Audit logs | Append-only retention under security/legal policy |
| Outbox/idempotency | Purge only after publication/retry/replay and deduplication retention windows expire |

Privacy/legal advisers must validate retention, erasure, access and regulatory obligations before launch.

## 12. Database risks and design trade-offs

| Risk / trade-off | Design response |
| --- | --- |
| Financial logic becomes scattered across tables | Use a balanced ledger and source-linked subledgers; finance review required |
| TypeORM entity relations hide expensive queries | Keep explicit query boundaries, inspect generated SQL, use migrations and integration tests |
| Inventory races cause overselling | Row locks/conditional updates, reservations and transaction tests |
| Duplicate callbacks or retries duplicate money movement | Idempotency records and unique provider references |
| Historical values change when catalogue data changes | Immutable order snapshots |
| Merchant outlet scope leaks | Composite ownership constraints, backend authorization and scoped query patterns |
| High-volume location data grows rapidly | Retention, partitioning and controlled sampling |
| Service-area polygons are complex | Evaluate PostGIS; do not add spatial extension without deployment validation |
| Generic JSONB fields weaken constraints | Use JSONB only for variable metadata/snapshots, not core relational facts |
| Over-designed accounting model delays implementation | Confirm accounting flows with finance specialist; keep ledger core disciplined |

## 13. Unresolved decisions affecting the final schema

### Critical / launch-blocking

1. **UPI collection and verification model:** Current methods are COD + UPI. The SRS records partner-owned UPI account/QR collection as a provisional proposal, while earlier product discussion records a Lahm-provided QR. Neither model is approved for production until qualified Indian legal/accounting advisers and the relevant bank/payment provider validate it. Keep payment collection, transactions, deposit reconciliation and ledger postings provider-neutral.
2. **Commercial formulas:** Merchant commission, customer delivery charges, partner earning formula/rates, applicable taxes and invoicing rules. Keep rate configuration/versioning possible; do not hard-code values.
3. **Refund calculations:** Exact partial refund rules, responsibility calculation, COD refund handling, UPI reversals/pending/failed outcomes and recovery allocation.
4. **Initial service zones:** Exact Chennai polygons/coverage and outlet eligibility.
5. **Legal/regulatory requirements:** Privacy/data protection, consumer/e-commerce, FSSAI, tax, invoicing, payment handling, records and merchant-document retention.

### Important design-stage questions

1. Whether meat products require fractional-weight quantity and unit conversion.
2. Product selection/customisation: a normalized baseline is now defined through product variants, variant attributes, customization groups/options, outlet variant pricing/availability, outlet customization overrides, cart selections and immutable order customization snapshots. Remaining validation is to map every CUS-F06 rule to exact option-selection and merchant workflows and confirm category-specific measured-quantity rules. The API contract has been aligned at the logical level. Do not treat this proposal as a finalized physical schema until cross-document validation is complete.
3. Whether one order can contain multiple payment collections or partial payments.
4. Exact partner deposit cutoff, holidays, evidence and bank-processing-delay handling.
5. Partial-fulfilment response timeout and how repricing/tax/stock adjustments are handled.
6. Exact clothing-return deadline calculation, attempt counting and refund/merchant deduction timing.
7. Notification event catalogue, provider, retries and retention.
8. Support attachment limits and retention.
9. Whether outlet operating hours/scheduled closures need recurring schedule tables or a simpler current availability configuration.
10. Minimum OS/app version and expected concurrency/performance/backup recovery targets.

Where the schema can support a decision without overcommitting, use a neutral structure and document the choice. Do not invent business rules.

## 14. Requirements-to-data coverage

| Functional area | Main entities |
| --- | --- |
| Customer identity and addresses | users, auth_sessions, otp_challenges, customer_profiles, customer_addresses |
| Merchant onboarding and approval | users, merchant_accounts, merchant_memberships, merchant_outlets, merchant_documents |
| Partner onboarding and approval | users, delivery_partners, delivery_partner_documents, partner_payout_instruments |
| Serviceability and outlet availability | service_areas, outlet_service_areas, merchant_outlets |
| Product catalogue and customization | product_categories, products, product_media, product_variant_attributes, product_variants, product_variant_attribute_values, product_customization_groups, product_customization_options, outlet_products, outlet_product_variants, outlet_product_variant_price_history, outlet_customization_group_settings, outlet_customization_option_settings |
| Outlet-specific variant stock | inventory_balances, inventory_movements, inventory_reservations (keyed by outlet_product_variant) |
| Guest/authenticated cart | local guest cart (device), carts, cart_items, cart_item_customization_selections, cart_item_price_acknowledgements |
| Checkout and order creation | checkout_quotes, orders, order_items, order_item_customization_snapshots, order_item_fulfilment_states, order_amount_revisions, order_status_history, idempotency_records |
| Merchant order processing | orders, order_status_history, fulfilment_proposals, fulfilment_proposal_items, order_item_fulfilment_states, order_amount_revisions |
| Delivery allocation and fulfilment | deliveries, delivery_assignments, delivery_partner_active_assignments, delivery_transfers, delivery_events, delivery_location_updates |
| COD/UPI collection | order_payments, payment_transactions, payment_collections |
| Partner cash/UPI deposit verification | partner_deposits, partner_deposit_components, deposit_verification_events, partner_collection_balances |
| Refunds and responsibility split | refund_cases, refund_responsibility_allocations, financial_adjustments, journal_entries, journal_lines |
| Clothing returns | return_requests, return_items, return_evidence, return_status_history |
| Merchant settlement | merchant_payout_instruments, merchant_settlements, merchant_settlement_lines, merchant_settlement_payment_attempts, financial_accounts, journal_entries, journal_lines |
| Partner earning and payout | partner_payout_instruments, delivery_earnings, partner_payouts, partner_payout_lines, partner_payout_payment_attempts, financial_accounts, journal_entries, journal_lines |
| Support | support_tickets, support_ticket_status_history, support_messages, support_attachments |
| Notifications | device_push_tokens, notifications, notification_deliveries, outbox_events |
| Admin corrections and oversight | admin_memberships, admin_audit_logs, order_status_history, delivery_events, platform_settings |
| Media and documents | media_assets and domain-specific document/evidence relations |

## 15. Final logical database validation checklist — 2026-12-13

- [x]  Core Customer, Merchant, Delivery Partner and Admin workflows have corresponding persistent-data coverage.
- [x]  Domain ownership and the main access boundaries are documented; outlet/merchant ownership is enforced through composite-key requirements and backend authorization.
- [x]  Logical foreign-key relationships and cardinality rules are documented in the entity definitions. Generate and verify the physical ERD from the approved TypeORM entities during implementation.
- [x]  One outlet per cart is enforced through the cart's outlet ownership and composite constraints.
- [x]  Outlet-specific variant pricing, quantity rules, availability and inventory are separate from canonical product identity.
- [x]  Simple products receive a default variant; variant attributes, customization groups/options and outlet overrides are scoped to the correct parent product.
- [x]  Cart selections identify the exact outlet variant and customization options; order items preserve immutable variant and customization snapshots.
- [x]  Stock reservation/release is specified as atomic and concurrency-safe; the stock-consumption milestone remains an explicit implementation gate and is not guessed.
- [x]  Orders preserve historical product, price, address and fee snapshots.
- [x]  Order, payment, refund and settlement operations have idempotency and audit requirements.
- [x]  Delivery assignment concurrency and the one-active-delivery-per-partner limit have a database-enforceable guard-table design.
- [x]  Refund responsibility allocations reconcile to the approved refund and retain versioned decisions.
- [x]  Deposits preserve separate COD/UPI components and partial/disputed verification history.
- [x]  Journal entries require balanced debit/credit postings; posted entries are immutable and corrections use reversals.
- [x]  Merchant and partner settlements retain explainable source lines, adjustments and separate payment-attempt history.
- [x]  Support, notifications, media and Admin audit workflows have logical data coverage.
- [x]  Soft deletion and retention rules protect order and financial history; exact legal retention periods remain subject to compliance review.
- [x]  Unresolved business and compliance decisions are identified and are not represented as approved values.

### Validation outcome and development handoff

**Logical database baseline: READY FOR USER APPROVAL.** The focused review found no remaining structural gap that requires restarting the logical data model before development. The entity inventory, ownership relationships, composite constraints, inventory/order transactions, delivery assignment guard, financial ledger controls and cross-app data coverage are sufficiently defined to begin implementation planning.

**Still required during implementation — not reasons to redesign the logical model:**

1. Generate the physical ERD from the finalized TypeORM entities and verify every FK, unique/check constraint, index and delete rule against PostgreSQL migrations.
2. Implement and test balanced journal posting, immutable posted entries, idempotency and transactional outbox behaviour.
3. Keep UPI provider-neutral and disabled in production until the QR ownership/collection model and verification flow receive qualified Indian legal/accounting and bank/payment-provider approval.
4. Keep commission, delivery-fee, partner-earning, tax and timeout values configurable; do not insert illustrative values as production defaults.
5. Do not enable measured-weight product flows until sale-unit precision and category rules are confirmed. Do not consume reserved stock until the exact lifecycle event is approved.
6. Complete worked financial examples and obtain finance/accounting review before activating settlements, deductions and refunds in production.

The logical design is not a SQL schema, TypeORM implementation or migration approval. Those are the first database implementation tasks in the development phase.

## 16. What this document does not finalize

This design does not create SQL migrations or TypeORM entities. It does not finalize:

- API endpoints, request/response DTOs or WebSocket contracts.
- Exact enum values for every workflow before detailed state-transition review.
- Commission, delivery fee, partner earning or tax formulas.
- UPI compliance/collection operating model.
- Final file-storage, payment, OTP, maps or notification provider.
- Retention durations and legal compliance rules.
- Exact category-specific quantity rules and configuration examples (the schema supports per-variant sale units, quantity steps and bounds, but the launch policy for measured-weight products still needs confirmation).
- Exact checkout-quote expiry duration and retention window.
- Merchant response-timeout configuration scope (platform-wide vs per outlet/category) and exact duration/initial default; notification wording and timeout refund edge cases.
- Merchant preparation-time estimate input format (preset vs custom) and exact delay-message trigger/wording; the original estimate is not revised after acceptance.
- Partial-fulfilment customer response timeout and the exact tax, delivery-fee, commission and refund recalculation rules after approval.
- Merchant cancellation review thresholds and Admin workflow; compensation responsibility, distance measurement and rates for partner travel after merchant-responsible cancellation.
- Final order status vocabulary and complete allowed-transition matrix, including merchant rejection, merchant cancellation, system timeout and Admin intervention.
- Customer handling when a merchant lowers a variant's maximum purchase quantity below a quantity already selected in a cart; preserve the selection and require server validation, but final customer-facing rule remains unresolved.
- Exact event that converts a held reservation into consumed/sold stock (for example merchant handover or completed delivery) must be confirmed against the order/return lifecycle before implementation; do not guess this trigger.
- Exact inventory quantity precision and which launch categories permit measured-weight selling remain unresolved.
- Physical partitioning, deployment sizing or production tuning.

These decisions will be finalized in the relevant design stages and implementation planning.

## 17. Development phase handoff

The logical Database Design, API & Integration Design and Mobile Application Architecture Design are available as implementation baselines. The next work is implementation, not another round of broad design documentation.

### Development Stage 0 — repository and implementation baseline

1. Inspect the existing repository and current Customer App code before changing files. Preserve working code and existing branches; do not assume the repository is empty or replace its structure without evidence.
2. Confirm the monorepo/application boundaries for the three Expo mobile apps, Admin Web and NestJS backend. Keep each app independently buildable and deployable.
3. Establish the backend module boundaries, TypeORM configuration, PostgreSQL migration strategy, environment/configuration validation, logging, error conventions, authentication/authorization and test setup.
4. Map the logical entities in this document to TypeORM entities and generate the physical ERD. Review migrations and database constraints before applying them.
5. Build the shared backend foundation first, then complete one end-to-end vertical workflow at a time with its API, database tests and consuming app integration.

### First implementation sequence

1. Repository assessment and development plan.
2. Backend foundation: configuration, database connection, migrations, health checks, logging, validation, error handling and test infrastructure.
3. Identity and access: users, OTP/session lifecycle, Admin membership, merchant/outlet memberships and delivery-partner roles.
4. Merchant/outlet onboarding and serviceability foundations.
5. Canonical catalogue, variants, outlet listings and inventory reservations.
6. Customer browsing, cart, checkout quote and atomic order placement.
7. Merchant order handling and partial fulfilment.
8. Delivery allocation, handover, tracking and completion.
9. COD collection and provider-neutral UPI integration boundary; activate UPI only after its approval gate.
10. Refunds, deposits, ledger, settlements, support and Admin operations.
11. Complete Customer, Merchant, Delivery and Admin UI workflows with integration, security and release testing.

Do not implement every application independently and postpone integration until the end. Integrate at each completed vertical workflow. Keep unresolved commercial/legal settings configurable and block only the affected production capability when its approval is required.