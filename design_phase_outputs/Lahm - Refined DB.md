# **Lahm – Final Production Database Schema**

I will provide the schema directly here, based on the existing Lahm Database Design document, rather than asking you to work from another document.

I am treating this as a **complete database finalization**, not a simplified version or an MVP database.

The objective is to produce a database that supports all four Lahm applications:

1. Customer App
2. Merchant App
3. Delivery Partner App
4. Admin Web

And the complete business lifecycle: onboarding, catalogue management, product customization, inventory, checkout, orders, delivery, COD/UPI collections, refunds, clothing returns, financial accounting, settlements, support and notifications.

## **1. Final technology and architecture**

**PostgreSQL – System of Record**

Recommended

| Component             | Decision                                      |
| --------------------- | --------------------------------------------- |
| Database              | PostgreSQL                                    |
| Backend ORM           | TypeORM                                       |
| Primary keys          | UUID                                          |
| Money                 | NUMERIC(12,2)                                 |
| Percentages           | NUMERIC(9,4)                                  |
| Quantities            | NUMERIC(12,3)                                 |
| Timestamps            | TIMESTAMPTZ                                   |
| Currency              | INR                                           |
| Timezone              | Asia/Kolkata                                  |
| Flexible data         | JSONB, only where appropriate                 |
| Geospatial            | PostGIS, if required for service-area queries |
| Database architecture | One database, modular monolith                |
| Migrations            | TypeORM migrations                            |

**Architecture decision:** Use one PostgreSQL database, not four separate databases for the four applications.

The applications share business data. For example, a product created by a Merchant must immediately become available to the Customer application when published.

The backend is the only authority for business data and transactions.

### **Database domains**

| Domain                           | Tables |
| -------------------------------- | ------ |
| Identity and access              | 5      |
| Merchant and outlets             | 4      |
| Delivery partners                | 4      |
| Serviceability                   | 2      |
| Catalogue and customization      | 14     |
| Inventory                        | 3      |
| Cart and checkout                | 5      |
| Orders and fulfilment            | 8      |
| Delivery                         | 6      |
| Payments and collections         | 3      |
| Partner deposits                 | 4      |
| Refunds and returns              | 6      |
| Financial ledger and settlements | 12     |
| Support                          | 4      |
| Notifications                    | 4      |
| Platform, media and audit        | 4      |

Some tables serve more than one domain, and the final physical implementation should use the entity inventory below as the authoritative list rather than treating these indicative counts as a migration count.

## **2. Common database rules**

These conventions apply throughout the database.

**Primary keys and relationships**

- UUID primary keys.
- Foreign keys for all actual relationships.
- Composite foreign keys wherever ownership must be verified.
- `ON DELETE RESTRICT` for historical business records.
- Cascading deletes only for disposable dependent records.

**Money**

```sql
NUMERIC(12,2)
```

Never use FLOAT or DOUBLE PRECISION for money.

**Quantities**

```sql
NUMERIC(12,3)
```

This supports fractional quantities, but individual products must still enforce their configured sale unit and quantity step.

**Timestamps**

```sql
TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

Store timestamps as instants and render them in the applicable local timezone.

**Concurrency**

- Optimistic version columns for mutable aggregates.
- Row-level locking for inventory and financial operations.
- Unique constraints for idempotency.
- Atomic transactions for business operations.
- Transactional outbox for asynchronous events.

**Historical records**

Orders, payments, financial postings, audit events and historical product snapshots must not be overwritten when current business data changes.

# **3. Identity and access management**

These tables provide a common identity system across all four applications.

### **3.1&#x20;**`users`

One authenticated identity across Lahm.

| Column                | Type        | Rules                         |
| --------------------- | ----------- | ----------------------------- |
| id                    | UUID        | PK                            |
| phone_e164            | VARCHAR(20) | Nullable, unique when present |
| email                 | CITEXT      | Nullable, unique when present |
| account_status        | VARCHAR(24) | NOT NULL                      |
| phone_verified_at     | TIMESTAMPTZ | Nullable                      |
| email_verified_at     | TIMESTAMPTZ | Nullable                      |
| last_authenticated_at | TIMESTAMPTZ | Nullable                      |
| created_at            | TIMESTAMPTZ | NOT NULL                      |
| updated_at            | TIMESTAMPTZ | NOT NULL                      |

Rules:

- Normalize phone numbers to E.164.
- Use partial unique indexes for phone and email.
- Active accounts must have a valid supported login identifier.
- Do not allow an unverified phone to become an authenticated identity.

### **3.2&#x20;**`admin_memberships`

Identifies users permitted to access Admin Web.

| Column             | Type        | Rules              |
| ------------------ | ----------- | ------------------ |
| id                 | UUID        | PK                 |
| user_id            | UUID        | FK users, UNIQUE   |
| admin_role         | VARCHAR(32) | NOT NULL           |
| status             | VARCHAR(20) | NOT NULL           |
| created_by_user_id | UUID        | FK users, nullable |
| created_at         | TIMESTAMPTZ | NOT NULL           |
| updated_at         | TIMESTAMPTZ | NOT NULL           |

Initial role: `platform_admin`.

Admin privileges must never be derived from client-provided role information.

### **3.3&#x20;**`auth_sessions`

Stores authenticated sessions and refresh-token records.

| Column       | Type        | Rules            |
| ------------ | ----------- | ---------------- |
| id           | UUID        | PK               |
| user_id      | UUID        | FK users         |
| token_hash   | TEXT        | NOT NULL, UNIQUE |
| device_id    | TEXT        | Nullable         |
| device_label | TEXT        | Nullable         |
| app_type     | VARCHAR(24) | NOT NULL         |
| expires_at   | TIMESTAMPTZ | NOT NULL         |
| revoked_at   | TIMESTAMPTZ | Nullable         |
| last_used_at | TIMESTAMPTZ | Nullable         |
| created_at   | TIMESTAMPTZ | NOT NULL         |

Only hashed session secrets are stored.

Index: `(user_id, revoked_at, expires_at)`.

### **3.4&#x20;**`otp_challenges`

Stores OTP verification information.

| Column         | Type        | Rules              |
| -------------- | ----------- | ------------------ |
| id             | UUID        | PK                 |
| user_id        | UUID        | FK users, nullable |
| phone_e164     | VARCHAR(20) | NOT NULL           |
| purpose        | VARCHAR(32) | NOT NULL           |
| code_hash      | TEXT        | NOT NULL           |
| expires_at     | TIMESTAMPTZ | NOT NULL           |
| verified_at    | TIMESTAMPTZ | Nullable           |
| invalidated_at | TIMESTAMPTZ | Nullable           |
| attempt_count  | INTEGER     | NOT NULL DEFAULT 0 |
| send_count     | INTEGER     | NOT NULL DEFAULT 1 |
| created_at     | TIMESTAMPTZ | NOT NULL           |

Enforce the existing Lahm authentication requirements:

- OTP validity: 5 minutes.
- Resend cooldown: 30 seconds.
- Maximum 5 requests per phone in 15 minutes.
- Maximum 5 incorrect attempts per OTP.
- Issuing a new OTP invalidates previous active challenges for that phone and purpose.

### **3.5&#x20;**`customer_profiles`

| Column     | Type         | Rules            |
| ---------- | ------------ | ---------------- |
| id         | UUID         | PK               |
| user_id    | UUID         | FK users, UNIQUE |
| full_name  | VARCHAR(160) | NOT NULL         |
| created_at | TIMESTAMPTZ  | NOT NULL         |
| updated_at | TIMESTAMPTZ  | NOT NULL         |

### **3.6&#x20;**`customer_addresses`

| Column                | Type          | Rules                  |
| --------------------- | ------------- | ---------------------- |
| id                    | UUID          | PK                     |
| customer_id           | UUID          | FK customer_profiles   |
| label                 | VARCHAR(60)   | Nullable               |
| recipient_name        | VARCHAR(160)  | NOT NULL               |
| phone_e164            | VARCHAR(20)   | NOT NULL               |
| address_line_1        | VARCHAR(240)  | NOT NULL               |
| address_line_2        | VARCHAR(240)  | Nullable               |
| landmark              | VARCHAR(160)  | Nullable               |
| locality              | VARCHAR(120)  | NOT NULL               |
| city                  | VARCHAR(100)  | NOT NULL               |
| state                 | VARCHAR(100)  | NOT NULL               |
| postal_code           | VARCHAR(20)   | NOT NULL               |
| country_code          | CHAR(2)       | NOT NULL               |
| latitude              | NUMERIC(10,7) | Nullable               |
| longitude             | NUMERIC(10,7) | Nullable               |
| delivery_instructions | TEXT          | Nullable               |
| is_default            | BOOLEAN       | NOT NULL DEFAULT FALSE |
| deleted_at            | TIMESTAMPTZ   | Nullable               |
| created_at            | TIMESTAMPTZ   | NOT NULL               |
| updated_at            | TIMESTAMPTZ   | NOT NULL               |

Constraint: one active default address per customer using a partial unique index.

# **4. Merchant and outlet management**

Lahm must support one merchant owning multiple outlets.

The Merchant application must maintain two access scopes:

- Merchant Owner: merchant-level access across owned outlets.
- Outlet Incharge: access restricted to the assigned outlet.

### **4.1&#x20;**`merchant_accounts`

| Column                | Type         | Rules    |
| --------------------- | ------------ | -------- |
| id                    | UUID         | PK       |
| legal_name            | VARCHAR(200) | NOT NULL |
| display_name          | VARCHAR(160) | NOT NULL |
| merchant_category     | VARCHAR(32)  | NOT NULL |
| registration_status   | VARCHAR(24)  | NOT NULL |
| approved_at           | TIMESTAMPTZ  | Nullable |
| approved_by_user_id   | UUID         | FK users |
| rejection_reason      | TEXT         | Nullable |
| primary_contact_phone | VARCHAR(20)  | NOT NULL |
| primary_contact_email | CITEXT       | Nullable |
| created_at            | TIMESTAMPTZ  | NOT NULL |
| updated_at            | TIMESTAMPTZ  | NOT NULL |
| deleted_at            | TIMESTAMPTZ  | Nullable |

Merchant categories: `food`, `meat`, `clothing`.

### **4.2&#x20;**`merchant_outlets`

| Column             | Type          | Rules                 |
| ------------------ | ------------- | --------------------- |
| id                 | UUID          | PK                    |
| merchant_id        | UUID          | FK merchant_accounts  |
| name               | VARCHAR(160)  | NOT NULL              |
| outlet_code        | VARCHAR(40)   | Nullable              |
| phone              | VARCHAR(20)   | Nullable              |
| address_line_1     | VARCHAR(240)  | NOT NULL              |
| address_line_2     | VARCHAR(240)  | Nullable              |
| landmark           | VARCHAR(160)  | Nullable              |
| locality           | VARCHAR(120)  | NOT NULL              |
| city               | VARCHAR(100)  | NOT NULL              |
| state              | VARCHAR(100)  | NOT NULL              |
| postal_code        | VARCHAR(20)   | NOT NULL              |
| country_code       | CHAR(2)       | NOT NULL              |
| latitude           | NUMERIC(10,7) | NOT NULL              |
| longitude          | NUMERIC(10,7) | NOT NULL              |
| operational_status | VARCHAR(24)   | NOT NULL              |
| ordering_enabled   | BOOLEAN       | NOT NULL DEFAULT TRUE |
| created_at         | TIMESTAMPTZ   | NOT NULL              |
| updated_at         | TIMESTAMPTZ   | NOT NULL              |
| deleted_at         | TIMESTAMPTZ   | Nullable              |

Constraints:

- Unique `(id, merchant_id)`.
- Unique `(merchant_id, outlet_code)` when outlet code is present.
- Outlet ownership must always match its parent merchant.

### **4.3&#x20;**`merchant_memberships`

| Column          | Type        | Rules                        |
| --------------- | ----------- | ---------------------------- |
| id              | UUID        | PK                           |
| merchant_id     | UUID        | FK merchant_accounts         |
| user_id         | UUID        | FK users                     |
| outlet_id       | UUID        | Nullable FK merchant_outlets |
| membership_role | VARCHAR(24) | NOT NULL                     |
| status          | VARCHAR(20) | NOT NULL                     |
| created_at      | TIMESTAMPTZ | NOT NULL                     |
| updated_at      | TIMESTAMPTZ | NOT NULL                     |

Rules:

- Owner membership: `outlet_id IS NULL`.
- Outlet Incharge membership: `outlet_id IS NOT NULL`.
- Composite FK `(outlet_id, merchant_id)` to `merchant_outlets(id, merchant_id)`.
- One active Outlet Incharge per outlet, as per the current operating model.
- Owners can manage their merchant's outlets.
- Outlet Incharges cannot access other outlets or canonical product administration.

### **4.4&#x20;**`merchant_documents`

| Column                    | Type        | Rules                        |
| ------------------------- | ----------- | ---------------------------- |
| id                        | UUID        | PK                           |
| merchant_id               | UUID        | FK merchant_accounts         |
| outlet_id                 | UUID        | Nullable FK merchant_outlets |
| document_type             | VARCHAR(40) | NOT NULL                     |
| document_number_encrypted | TEXT        | Nullable                     |
| file_asset_id             | UUID        | FK media_assets              |
| verification_status       | VARCHAR(24) | NOT NULL                     |
| submitted_at              | TIMESTAMPTZ | NOT NULL                     |
| reviewed_at               | TIMESTAMPTZ | Nullable                     |
| reviewed_by_user_id       | UUID        | FK users                     |
| rejection_reason          | TEXT        | Nullable                     |
| created_at                | TIMESTAMPTZ | NOT NULL                     |
| updated_at                | TIMESTAMPTZ | NOT NULL                     |

Enforce composite outlet/merchant ownership.

# **5. Delivery partner management**

### **5.1&#x20;**`delivery_partners`

| Column              | Type          | Rules            |
| ------------------- | ------------- | ---------------- |
| id                  | UUID          | PK               |
| user_id             | UUID          | FK users, UNIQUE |
| full_name           | VARCHAR(160)  | NOT NULL         |
| phone_e164          | VARCHAR(20)   | NOT NULL         |
| approval_status     | VARCHAR(24)   | NOT NULL         |
| availability_status | VARCHAR(20)   | NOT NULL         |
| approved_at         | TIMESTAMPTZ   | Nullable         |
| approved_by_user_id | UUID          | FK users         |
| current_latitude    | NUMERIC(10,7) | Nullable         |
| current_longitude   | NUMERIC(10,7) | Nullable         |
| location_updated_at | TIMESTAMPTZ   | Nullable         |
| created_at          | TIMESTAMPTZ   | NOT NULL         |
| updated_at          | TIMESTAMPTZ   | NOT NULL         |

Current location is an operational cache, not permanent tracking history.

### **5.2&#x20;**`delivery_partner_documents`

| Column                    | Type        | Rules                |
| ------------------------- | ----------- | -------------------- |
| id                        | UUID        | PK                   |
| delivery_partner_id       | UUID        | FK delivery_partners |
| document_type             | VARCHAR(40) | NOT NULL             |
| file_asset_id             | UUID        | FK media_assets      |
| document_number_encrypted | TEXT        | Nullable             |
| verification_status       | VARCHAR(24) | NOT NULL             |
| submitted_at              | TIMESTAMPTZ | NOT NULL             |
| reviewed_at               | TIMESTAMPTZ | Nullable             |
| reviewed_by_user_id       | UUID        | FK users             |
| rejection_reason          | TEXT        | Nullable             |
| created_at                | TIMESTAMPTZ | NOT NULL             |
| updated_at                | TIMESTAMPTZ | NOT NULL             |

### **5.3&#x20;**`partner_payout_instruments`

| Column                   | Type         | Rules                 |
| ------------------------ | ------------ | --------------------- |
| id                       | UUID         | PK                    |
| delivery_partner_id      | UUID         | FK delivery_partners  |
| instrument_type          | VARCHAR(20)  | NOT NULL              |
| account_holder_name      | VARCHAR(160) | NOT NULL              |
| account_number_encrypted | TEXT         | Nullable              |
| ifsc_encrypted           | TEXT         | Nullable              |
| upi_id_encrypted         | TEXT         | Nullable              |
| verification_status      | VARCHAR(24)  | NOT NULL              |
| verified_at              | TIMESTAMPTZ  | Nullable              |
| is_active                | BOOLEAN      | NOT NULL DEFAULT TRUE |
| created_at               | TIMESTAMPTZ  | NOT NULL              |
| updated_at               | TIMESTAMPTZ  | NOT NULL              |

### **5.4&#x20;**`merchant_payout_instruments`

Same protected payout structure, with `merchant_id` replacing `delivery_partner_id`.

Both payout tables require:

- Immutable verified versions.
- Composite ownership keys.
- Encrypted sensitive details.
- CHECK constraints matching instrument type to required fields.
- Restricted access.

# **6. Serviceability management**

### **6.1&#x20;**`service_areas`

| Column       | Type                        | Rules                 |
| ------------ | --------------------------- | --------------------- |
| id           | UUID                        | PK                    |
| name         | VARCHAR(120)                | NOT NULL              |
| city         | VARCHAR(100)                | NOT NULL              |
| state        | VARCHAR(100)                | NOT NULL              |
| country_code | CHAR(2)                     | NOT NULL              |
| boundary     | GEOMETRY(MULTIPOLYGON,4326) | Nullable              |
| is_enabled   | BOOLEAN                     | NOT NULL DEFAULT TRUE |
| created_at   | TIMESTAMPTZ                 | NOT NULL              |
| updated_at   | TIMESTAMPTZ                 | NOT NULL              |

Use PostGIS if polygon-based serviceability is selected.

### **6.2&#x20;**`outlet_service_areas`

| Column          | Type        | Rules                   |
| --------------- | ----------- | ----------------------- |
| outlet_id       | UUID        | PK, FK merchant_outlets |
| service_area_id | UUID        | PK, FK service_areas    |
| is_enabled      | BOOLEAN     | NOT NULL DEFAULT TRUE   |
| created_at      | TIMESTAMPTZ | NOT NULL                |

Composite primary key: `(outlet_id, service_area_id)`.

# **7. Product catalogue and customization**

This is a particularly important part of Lahm's database.

The final model must distinguish:

1. Canonical product.
2. Product variant.
3. Variant attributes.
4. Customer customization.
5. Outlet listing.
6. Outlet-specific variant pricing.
7. Outlet-specific customization availability.

A product and its outlet listing must never be treated as the same record.

### **7.1&#x20;**`product_categories`

| Column     | Type         | Rules            |
| ---------- | ------------ | ---------------- |
| id         | UUID         | PK               |
| parent_id  | UUID         | Nullable self-FK |
| name       | VARCHAR(120) | NOT NULL         |
| slug       | VARCHAR(140) | NOT NULL, UNIQUE |
| is_active  | BOOLEAN      | NOT NULL         |
| sort_order | INTEGER      | NOT NULL         |
| created_at | TIMESTAMPTZ  | NOT NULL         |
| updated_at | TIMESTAMPTZ  | NOT NULL         |

### **7.2&#x20;**`products`

| Column       | Type         | Rules                 |
| ------------ | ------------ | --------------------- |
| id           | UUID         | PK                    |
| merchant_id  | UUID         | FK merchant_accounts  |
| category_id  | UUID         | FK product_categories |
| name         | VARCHAR(200) | NOT NULL              |
| description  | TEXT         | Nullable              |
| product_type | VARCHAR(24)  | NOT NULL              |
| base_unit    | VARCHAR(24)  | NOT NULL              |
| is_active    | BOOLEAN      | NOT NULL DEFAULT TRUE |
| created_at   | TIMESTAMPTZ  | NOT NULL              |
| updated_at   | TIMESTAMPTZ  | NOT NULL              |
| deleted_at   | TIMESTAMPTZ  | Nullable              |

Important:

- A product belongs to one parent merchant.
- Multiple outlets of that merchant can list it.
- Do not store outlet prices or stock here.
- Unique `(id, merchant_id)`.

### **7.3&#x20;**`product_media`

| Column        | Type        | Rules              |
| ------------- | ----------- | ------------------ |
| id            | UUID        | PK                 |
| product_id    | UUID        | FK products        |
| file_asset_id | UUID        | FK media_assets    |
| sort_order    | INTEGER     | NOT NULL DEFAULT 0 |
| created_at    | TIMESTAMPTZ | NOT NULL           |

### **7.4&#x20;**`product_variant_attributes`

| Column         | Type         | Rules       |
| -------------- | ------------ | ----------- |
| id             | UUID         | PK          |
| product_id     | UUID         | FK products |
| attribute_code | VARCHAR(60)  | NOT NULL    |
| display_name   | VARCHAR(100) | NOT NULL    |
| sort_order     | INTEGER      | NOT NULL    |
| created_at     | TIMESTAMPTZ  | NOT NULL    |

Unique `(product_id, attribute_code)` and `(id, product_id)`.

### **7.5&#x20;**`product_variants`

| Column             | Type         | Rules                  |
| ------------------ | ------------ | ---------------------- |
| id                 | UUID         | PK                     |
| product_id         | UUID         | FK products            |
| sku                | VARCHAR(80)  | Nullable               |
| display_name       | VARCHAR(160) | NOT NULL               |
| configuration_hash | CHAR(64)     | NOT NULL               |
| is_default         | BOOLEAN      | NOT NULL DEFAULT FALSE |
| is_active          | BOOLEAN      | NOT NULL DEFAULT TRUE  |
| created_at         | TIMESTAMPTZ  | NOT NULL               |
| updated_at         | TIMESTAMPTZ  | NOT NULL               |

Constraints:

- Unique `(product_id, configuration_hash)`.
- Unique SKU per product when present.
- At most one default variant per product.
- Automatically create a default variant for a simple product.
- Do not publish a product without an active variant.

### **7.6&#x20;**`product_variant_attribute_values`

| Column             | Type         | Rules                                   |
| ------------------ | ------------ | --------------------------------------- |
| product_variant_id | UUID         | Composite FK product_variants           |
| product_id         | UUID         | Composite FK                            |
| attribute_id       | UUID         | Composite FK product_variant_attributes |
| attribute_value    | VARCHAR(160) | NOT NULL                                |
| created_at         | TIMESTAMPTZ  | NOT NULL                                |

Primary key: `(product_variant_id, attribute_id)`.

The composite keys prevent a variant from using another product's attributes.

### **7.7&#x20;**`product_customization_groups`

| Column         | Type         | Rules                 |
| -------------- | ------------ | --------------------- |
| id             | UUID         | PK                    |
| product_id     | UUID         | FK products           |
| group_name     | VARCHAR(120) | NOT NULL              |
| selection_mode | VARCHAR(16)  | single, multiple      |
| min_selections | INTEGER      | NOT NULL DEFAULT 0    |
| max_selections | INTEGER      | NOT NULL DEFAULT 1    |
| sort_order     | INTEGER      | NOT NULL              |
| is_active      | BOOLEAN      | NOT NULL DEFAULT TRUE |
| created_at     | TIMESTAMPTZ  | NOT NULL              |
| updated_at     | TIMESTAMPTZ  | NOT NULL              |

Constraints:

- `min_selections >= 0`.
- `max_selections >= min_selections`.
- `max_selections >= 1`.
- Single selection requires maximum 1.
- Cross-row selection counts are validated transactionally.

### **7.8&#x20;**`product_customization_options`

| Column           | Type          | Rules                             |
| ---------------- | ------------- | --------------------------------- |
| id               | UUID          | PK                                |
| product_id       | UUID          | NOT NULL                          |
| group_id         | UUID          | Composite FK customization groups |
| option_name      | VARCHAR(120)  | NOT NULL                          |
| price_adjustment | NUMERIC(12,2) | NOT NULL DEFAULT 0                |
| is_active        | BOOLEAN       | NOT NULL DEFAULT TRUE             |
| sort_order       | INTEGER       | NOT NULL                          |
| created_at       | TIMESTAMPTZ   | NOT NULL                          |
| updated_at       | TIMESTAMPTZ   | NOT NULL                          |

Price adjustment can be positive, zero or negative, subject to backend pricing rules.

### **7.9&#x20;**`outlet_products`

| Column            | Type        | Rules                 |
| ----------------- | ----------- | --------------------- |
| id                | UUID        | PK                    |
| merchant_id       | UUID        | FK merchant_accounts  |
| outlet_id         | UUID        | FK merchant_outlets   |
| product_id        | UUID        | FK products           |
| outlet_sku        | VARCHAR(80) | Nullable              |
| is_available      | BOOLEAN     | NOT NULL DEFAULT TRUE |
| availability_note | TEXT        | Nullable              |
| created_at        | TIMESTAMPTZ | NOT NULL              |
| updated_at        | TIMESTAMPTZ | NOT NULL              |
| deleted_at        | TIMESTAMPTZ | Nullable              |

Composite FKs must guarantee that:

- The outlet belongs to the merchant.
- The product belongs to the same merchant.

Unique active listing per `(outlet_id, product_id)`.

### **7.10&#x20;**`outlet_product_variants`

| Column              | Type          | Rules                         |
| ------------------- | ------------- | ----------------------------- |
| id                  | UUID          | PK                            |
| outlet_product_id   | UUID          | Composite FK outlet_products  |
| product_id          | UUID          | Composite FK                  |
| outlet_id           | UUID          | Composite FK                  |
| product_variant_id  | UUID          | Composite FK product_variants |
| selling_price       | NUMERIC(12,2) | NOT NULL                      |
| price_version       | BIGINT        | NOT NULL DEFAULT 1            |
| sale_unit           | VARCHAR(24)   | NOT NULL                      |
| min_order_quantity  | NUMERIC(12,3) | NOT NULL DEFAULT 1            |
| max_order_quantity  | NUMERIC(12,3) | Nullable                      |
| order_quantity_step | NUMERIC(12,3) | NOT NULL DEFAULT 1            |
| is_available        | BOOLEAN       | NOT NULL DEFAULT TRUE         |
| created_at          | TIMESTAMPTZ   | NOT NULL                      |
| updated_at          | TIMESTAMPTZ   | NOT NULL                      |
| deleted_at          | TIMESTAMPTZ   | Nullable                      |

Constraints:

- Unique `(outlet_product_id, product_variant_id)` for active listings.
- Price cannot be negative.
- Minimum quantity greater than zero.
- Quantity step greater than zero.
- Maximum quantity, if supplied, cannot be less than minimum.
- Product variant must belong to the same product.
- Outlet product must belong to the same outlet and product.

This supports fixed packs and measured quantities without forcing every product to use fractional quantities.

### **7.11&#x20;**`outlet_product_variant_price_history`

| Column                    | Type          | Rules                      |
| ------------------------- | ------------- | -------------------------- |
| id                        | UUID          | PK                         |
| outlet_product_variant_id | UUID          | FK outlet_product_variants |
| price_version             | BIGINT        | NOT NULL                   |
| previous_price            | NUMERIC(12,2) | NOT NULL                   |
| new_price                 | NUMERIC(12,2) | NOT NULL                   |
| changed_by_user_id        | UUID          | FK users                   |
| changed_at                | TIMESTAMPTZ   | NOT NULL                   |

Unique `(outlet_product_variant_id, price_version)`.

Every price change must increment the version and create its history row in the same transaction.

### **7.12&#x20;**`outlet_customization_group_settings`

| Column            | Type        | Rules                 |
| ----------------- | ----------- | --------------------- |
| id                | UUID        | PK                    |
| outlet_product_id | UUID        | Composite FK          |
| product_id        | UUID        | Composite FK          |
| group_id          | UUID        | Composite FK          |
| is_enabled        | BOOLEAN     | NOT NULL DEFAULT TRUE |
| sort_order        | INTEGER     | Nullable              |
| created_at        | TIMESTAMPTZ | NOT NULL              |
| updated_at        | TIMESTAMPTZ | NOT NULL              |

Unique `(outlet_product_id, group_id)`.

### **7.13&#x20;**`outlet_customization_option_settings`

| Column                    | Type          | Rules                 |
| ------------------------- | ------------- | --------------------- |
| id                        | UUID          | PK                    |
| outlet_product_id         | UUID          | Composite FK          |
| product_id                | UUID          | Composite FK          |
| option_id                 | UUID          | Composite FK          |
| is_available              | BOOLEAN       | NOT NULL DEFAULT TRUE |
| price_adjustment_override | NUMERIC(12,2) | Nullable              |
| created_at                | TIMESTAMPTZ   | NOT NULL              |
| updated_at                | TIMESTAMPTZ   | NOT NULL              |

A NULL override means use the canonical option price adjustment.

### **Catalogue ownership rule**

Merchant Owner controls canonical products, variants, attributes and customization definitions.

Outlet Incharge controls permitted outlet-specific availability, price, stock and customization overrides.

This separation is essential to avoid one outlet accidentally changing another outlet's catalogue.

# **8. Inventory management**

Corrected variant-level model

The earlier document contained an inconsistency between variant-level inventory and product-level inventory references. The final model uses the sellable outlet variant everywhere.

### **8.1&#x20;**`inventory_balances`

| Column                    | Type          | Rules                          |
| ------------------------- | ------------- | ------------------------------ |
| outlet_product_variant_id | UUID          | PK, FK outlet_product_variants |
| on_hand_quantity          | NUMERIC(12,3) | NOT NULL                       |
| reserved_quantity         | NUMERIC(12,3) | NOT NULL DEFAULT 0             |
| updated_at                | TIMESTAMPTZ   | NOT NULL                       |
| version                   | BIGINT        | NOT NULL DEFAULT 1             |

Constraints:

```sql
CHECK (on_hand_quantity >= 0),
CHECK (reserved_quantity >= 0),
CHECK (reserved_quantity <= on_hand_quantity)
```

Available quantity is always:

```sql
on_hand_quantity - reserved_quantity
```

Do not store independently editable available stock.

### **8.2&#x20;**`inventory_movements`

| Column                    | Type          | Rules                      |
| ------------------------- | ------------- | -------------------------- |
| id                        | UUID          | PK                         |
| outlet_product_variant_id | UUID          | FK outlet_product_variants |
| movement_type             | VARCHAR(24)   | NOT NULL                   |
| on_hand_delta             | NUMERIC(12,3) | NOT NULL DEFAULT 0         |
| reserved_delta            | NUMERIC(12,3) | NOT NULL DEFAULT 0         |
| on_hand_before            | NUMERIC(12,3) | NOT NULL                   |
| on_hand_after             | NUMERIC(12,3) | NOT NULL                   |
| reserved_before           | NUMERIC(12,3) | NOT NULL                   |
| reserved_after            | NUMERIC(12,3) | NOT NULL                   |
| reference_type            | VARCHAR(32)   | Nullable                   |
| reference_id              | UUID          | Nullable                   |
| idempotency_key           | VARCHAR(128)  | Nullable, UNIQUE           |
| reason                    | TEXT          | Nullable                   |
| actor_user_id             | UUID          | FK users, nullable         |
| created_at                | TIMESTAMPTZ   | NOT NULL                   |

Movement types:

- receipt
- reservation
- reservation_release
- partial_release
- sale
- adjustment
- return_restock

Movement records are append-only.

### **8.3&#x20;**`inventory_reservations`

| Column                    | Type          | Rules                      |
| ------------------------- | ------------- | -------------------------- |
| id                        | UUID          | PK                         |
| order_item_id             | UUID          | FK order_items             |
| outlet_product_variant_id | UUID          | FK outlet_product_variants |
| quantity                  | NUMERIC(12,3) | NOT NULL                   |
| status                    | VARCHAR(20)   | NOT NULL                   |
| reserved_at               | TIMESTAMPTZ   | NOT NULL                   |
| released_at               | TIMESTAMPTZ   | Nullable                   |
| consumed_at               | TIMESTAMPTZ   | Nullable                   |
| created_at                | TIMESTAMPTZ   | NOT NULL                   |
| updated_at                | TIMESTAMPTZ   | NOT NULL                   |

Use a composite FK linking `(order_item_id, outlet_product_variant_id)` to the exact ordered variant.

**Important:** Reservation consumption timing remains an explicit business decision. Do not arbitrarily mark stock as sold at merchant acceptance or delivery completion without validating the cancellation, partial-fulfilment and return lifecycle.

# **9. Cart and checkout**

### **9.1&#x20;**`carts`

| Column           | Type        | Rules                |
| ---------------- | ----------- | -------------------- |
| id               | UUID        | PK                   |
| customer_id      | UUID        | FK customer_profiles |
| merchant_id      | UUID        | FK merchant_accounts |
| outlet_id        | UUID        | FK merchant_outlets  |
| status           | VARCHAR(20) | NOT NULL             |
| version          | BIGINT      | NOT NULL DEFAULT 1   |
| last_activity_at | TIMESTAMPTZ | NOT NULL             |
| created_at       | TIMESTAMPTZ | NOT NULL             |
| updated_at       | TIMESTAMPTZ | NOT NULL             |

Statuses: `active`, `converted`, `abandoned`.

Partial unique index: one active cart per customer.

Composite FK enforces merchant/outlet ownership.

### **9.2&#x20;**`cart_items`

| Column                       | Type          | Rules                                |
| ---------------------------- | ------------- | ------------------------------------ |
| id                           | UUID          | PK                                   |
| cart_id                      | UUID          | Composite FK carts                   |
| cart_merchant_id             | UUID          | Composite FK                         |
| cart_outlet_id               | UUID          | Composite FK                         |
| product_id                   | UUID          | NOT NULL                             |
| outlet_product_variant_id    | UUID          | Composite FK outlet_product_variants |
| configuration_hash           | CHAR(64)      | NOT NULL                             |
| quantity                     | NUMERIC(12,3) | NOT NULL                             |
| last_confirmed_unit_price    | NUMERIC(12,2) | NOT NULL                             |
| last_confirmed_price_version | BIGINT        | NOT NULL                             |
| added_at                     | TIMESTAMPTZ   | NOT NULL                             |
| updated_at                   | TIMESTAMPTZ   | NOT NULL                             |

Constraints:

- Quantity greater than zero.
- One outlet per cart.
- Same variant and product ownership.
- Unique `(cart_id, configuration_hash)`.

### **9.3&#x20;**`cart_item_customization_selections`

| Column                  | Type          | Rules                    |
| ----------------------- | ------------- | ------------------------ |
| id                      | UUID          | PK                       |
| cart_item_id            | UUID          | FK cart_items            |
| product_id              | UUID          | NOT NULL                 |
| customization_option_id | UUID          | FK customization options |
| selection_quantity      | NUMERIC(12,3) | NOT NULL DEFAULT 1       |
| created_at              | TIMESTAMPTZ   | NOT NULL                 |
| updated_at              | TIMESTAMPTZ   | NOT NULL                 |

Unique `(cart_item_id, customization_option_id)`.

Enforce option/product ownership using composite foreign keys.

### **9.4&#x20;**`cart_item_price_acknowledgements`

| Column                    | Type          | Rules                   |
| ------------------------- | ------------- | ----------------------- |
| id                        | UUID          | PK                      |
| cart_item_id              | UUID          | Composite FK cart_items |
| outlet_product_variant_id | UUID          | Composite FK            |
| price_version             | BIGINT        | NOT NULL                |
| acknowledged_price        | NUMERIC(12,2) | NOT NULL                |
| acknowledged_at           | TIMESTAMPTZ   | NOT NULL                |

Unique `(cart_item_id, price_version)`.

A price increase requires explicit acknowledgement for the new price version.

### **9.5&#x20;**`checkout_quotes`

| Column                    | Type        | Rules                 |
| ------------------------- | ----------- | --------------------- |
| id                        | UUID        | PK                    |
| customer_id               | UUID        | FK customer_profiles  |
| cart_id                   | UUID        | Composite FK carts    |
| cart_version              | BIGINT      | NOT NULL              |
| merchant_id               | UUID        | FK merchant_accounts  |
| outlet_id                 | UUID        | FK merchant_outlets   |
| delivery_address_id       | UUID        | FK customer_addresses |
| delivery_address_snapshot | JSONB       | NOT NULL              |
| items_snapshot            | JSONB       | NOT NULL              |
| amount_breakdown          | JSONB       | NOT NULL              |
| payment_method            | VARCHAR(16) | COD, UPI              |
| expires_at                | TIMESTAMPTZ | NOT NULL              |
| consumed_at               | TIMESTAMPTZ | Nullable              |
| created_at                | TIMESTAMPTZ | NOT NULL              |

Composite ownership constraints must connect the quote to the exact customer, cart, merchant, outlet and delivery address.

Additional rules:

- Quote cannot be reused.
- Quote must match the current cart version.
- Expired quotes cannot create orders.
- Server recalculates stock and prices before order placement.
- Quotes do not reserve inventory.
- JSONB snapshots must have a versioned, validated structure.

Guest carts remain local to the device. They do not need server-side cart rows until authentication and validation.

# **10. Orders and fulfilment**

### **10.1&#x20;**`orders`

This is the central order aggregate.

| Column                            | Type          | Rules                     |
| --------------------------------- | ------------- | ------------------------- |
| id                                | UUID          | PK                        |
| order_number                      | VARCHAR(32)   | UNIQUE                    |
| customer_id                       | UUID          | FK customer_profiles      |
| merchant_id                       | UUID          | FK merchant_accounts      |
| outlet_id                         | UUID          | FK merchant_outlets       |
| checkout_quote_id                 | UUID          | UNIQUE FK checkout_quotes |
| customer_name_snapshot            | VARCHAR(160)  | NOT NULL                  |
| customer_phone_snapshot           | VARCHAR(20)   | NOT NULL                  |
| merchant_name_snapshot            | VARCHAR(200)  | NOT NULL                  |
| outlet_name_snapshot              | VARCHAR(200)  | NOT NULL                  |
| outlet_address_snapshot           | JSONB         | NOT NULL                  |
| delivery_address_snapshot         | JSONB         | NOT NULL                  |
| order_status                      | VARCHAR(32)   | NOT NULL                  |
| version                           | BIGINT        | NOT NULL DEFAULT 1        |
| merchant_response_deadline        | TIMESTAMPTZ   | NOT NULL                  |
| item_subtotal                     | NUMERIC(12,2) | NOT NULL                  |
| tax_total                         | NUMERIC(12,2) | NOT NULL                  |
| delivery_fee                      | NUMERIC(12,2) | NOT NULL                  |
| discount_total                    | NUMERIC(12,2) | NOT NULL DEFAULT 0        |
| grand_total                       | NUMERIC(12,2) | NOT NULL                  |
| currency_code                     | CHAR(3)       | NOT NULL DEFAULT 'INR'    |
| customer_note                     | TEXT          | Nullable                  |
| accepted_at                       | TIMESTAMPTZ   | Nullable                  |
| preparation_time_estimate_minutes | INTEGER       | Nullable                  |
| estimated_ready_at                | TIMESTAMPTZ   | Nullable                  |
| ready_at                          | TIMESTAMPTZ   | Nullable                  |
| completed_at                      | TIMESTAMPTZ   | Nullable                  |
| cancelled_at                      | TIMESTAMPTZ   | Nullable                  |
| cancellation_reason_code          | VARCHAR(40)   | Nullable                  |
| cancellation_reason_text          | TEXT          | Nullable                  |
| cancelled_by_user_id              | UUID          | FK users, nullable        |
| cancellation_actor_type           | VARCHAR(24)   | Nullable                  |
| created_at                        | TIMESTAMPTZ   | NOT NULL                  |
| updated_at                        | TIMESTAMPTZ   | NOT NULL                  |

Important constraints:

- Composite FK `(outlet_id, merchant_id)` to the correct outlet.
- Composite FK connecting the checkout quote to the exact customer, merchant and outlet.
- All monetary amounts non-negative.
- `grand_total` reconciles to the approved calculation components.
- Immutable customer, merchant, outlet and address snapshots.
- Payment method and payment status are managed through `order_payments`, not duplicated as independent writable fields.

### **10.2&#x20;**`order_items`

| Column                    | Type          | Rules                                                               |
| ------------------------- | ------------- | ------------------------------------------------------------------- |
| id                        | UUID          | PK                                                                  |
| order_id                  | UUID          | FK orders                                                           |
| product_id                | UUID          | FK products, nullable for retained historical identity if necessary |
| product_variant_id        | UUID          | FK product_variants                                                 |
| outlet_product_variant_id | UUID          | FK outlet_product_variants                                          |
| product_name_snapshot     | VARCHAR(200)  | NOT NULL                                                            |
| variant_name_snapshot     | VARCHAR(160)  | NOT NULL                                                            |
| sku_snapshot              | VARCHAR(80)   | Nullable                                                            |
| sale_unit_snapshot        | VARCHAR(24)   | NOT NULL                                                            |
| quantity                  | NUMERIC(12,3) | NOT NULL                                                            |
| unit_price                | NUMERIC(12,2) | NOT NULL                                                            |
| customization_total       | NUMERIC(12,2) | NOT NULL DEFAULT 0                                                  |
| tax_amount                | NUMERIC(12,2) | NOT NULL DEFAULT 0                                                  |
| line_total                | NUMERIC(12,2) | NOT NULL                                                            |
| created_at                | TIMESTAMPTZ   | NOT NULL                                                            |

The exact physical columns must also preserve the selected price version, pricing breakdown and relevant product identity.

Historical order items must remain understandable even after catalogue changes.

### **10.3&#x20;**`order_item_customization_snapshots`

| Column                          | Type          | Rules                                     |
| ------------------------------- | ------------- | ----------------------------------------- |
| id                              | UUID          | PK                                        |
| order_item_id                   | UUID          | FK order_items                            |
| source_option_id                | UUID          | Nullable FK product_customization_options |
| group_name_snapshot             | VARCHAR(120)  | NOT NULL                                  |
| option_name_snapshot            | VARCHAR(120)  | NOT NULL                                  |
| selection_quantity              | NUMERIC(12,3) | NOT NULL                                  |
| unit_price_adjustment_snapshot  | NUMERIC(12,2) | NOT NULL                                  |
| total_price_adjustment_snapshot | NUMERIC(12,2) | NOT NULL                                  |
| created_at                      | TIMESTAMPTZ   | NOT NULL                                  |

Immutable after order placement.

### **10.4&#x20;**`order_item_fulfilment_states`

Tracks the fulfilment status and accepted quantity of individual order items.

| Column             | Type          | Rules                  |
| ------------------ | ------------- | ---------------------- |
| id                 | UUID          | PK                     |
| order_item_id      | UUID          | FK order_items, UNIQUE |
| requested_quantity | NUMERIC(12,3) | NOT NULL               |
| accepted_quantity  | NUMERIC(12,3) | NOT NULL               |
| rejected_quantity  | NUMERIC(12,3) | NOT NULL DEFAULT 0     |
| fulfilment_status  | VARCHAR(24)   | NOT NULL               |
| updated_at         | TIMESTAMPTZ   | NOT NULL               |

Enforce:

`requested_quantity = accepted_quantity + rejected_quantity`

The quantities must remain non-negative and consistent with the order item.

### **10.5&#x20;**`order_amount_revisions`

Tracks commercial amount changes after partial fulfilment or other authorized revisions.

| Column             | Type          | Rules     |
| ------------------ | ------------- | --------- |
| id                 | UUID          | PK        |
| order_id           | UUID          | FK orders |
| revision_number    | INTEGER       | NOT NULL  |
| previous_amount    | NUMERIC(12,2) | NOT NULL  |
| revised_amount     | NUMERIC(12,2) | NOT NULL  |
| reason_code        | VARCHAR(40)   | NOT NULL  |
| breakdown_snapshot | JSONB         | NOT NULL  |
| created_by_user_id | UUID          | FK users  |
| created_at         | TIMESTAMPTZ   | NOT NULL  |

Unique `(order_id, revision_number)`.

Append-only.

### **10.6&#x20;**`order_status_history`

| Column        | Type        | Rules             |
| ------------- | ----------- | ----------------- |
| id            | UUID        | PK                |
| order_id      | UUID        | FK orders         |
| from_status   | VARCHAR(32) | Nullable          |
| to_status     | VARCHAR(32) | NOT NULL          |
| actor_user_id | UUID        | Nullable FK users |
| actor_type    | VARCHAR(24) | NOT NULL          |
| reason_code   | VARCHAR(40) | Nullable          |
| reason_text   | TEXT        | Nullable          |
| created_at    | TIMESTAMPTZ | NOT NULL          |

Append-only. Every order status update and its history insertion must happen in the same transaction.

### **10.7&#x20;**`fulfilment_proposals`

| Column                     | Type        | Rules     |
| -------------------------- | ----------- | --------- |
| id                         | UUID        | PK        |
| order_id                   | UUID        | FK orders |
| proposal_number            | INTEGER     | NOT NULL  |
| status                     | VARCHAR(24) | NOT NULL  |
| proposed_by_user_id        | UUID        | FK users  |
| customer_response_deadline | TIMESTAMPTZ | Nullable  |
| responded_at               | TIMESTAMPTZ | Nullable  |
| created_at                 | TIMESTAMPTZ | NOT NULL  |

Unique `(order_id, proposal_number)`.

### **10.8&#x20;**`fulfilment_proposal_items`

| Column                        | Type          | Rules                   |
| ----------------------------- | ------------- | ----------------------- |
| id                            | UUID          | PK                      |
| proposal_id                   | UUID          | FK fulfilment_proposals |
| order_item_id                 | UUID          | FK order_items          |
| originally_requested_quantity | NUMERIC(12,3) | NOT NULL                |
| proposed_quantity             | NUMERIC(12,3) | NOT NULL                |
| customer_decision             | VARCHAR(20)   | Nullable                |
| created_at                    | TIMESTAMPTZ   | NOT NULL                |

A proposal item must belong to the same order as its proposal. Enforce with composite keys.

**Important:** Do not silently change an order total when a merchant proposes partial fulfilment. Customer approval and server-side recalculation are required.

# **11. Delivery management**

### **11.1&#x20;**`deliveries`

| Column                     | Type          | Rules                         |
| -------------------------- | ------------- | ----------------------------- |
| id                         | UUID          | PK                            |
| order_id                   | UUID          | FK orders, UNIQUE             |
| status                     | VARCHAR(32)   | NOT NULL                      |
| assigned_partner_id        | UUID          | Nullable FK delivery_partners |
| pickup_address_snapshot    | JSONB         | NOT NULL                      |
| dropoff_address_snapshot   | JSONB         | NOT NULL                      |
| pickup_latitude            | NUMERIC(10,7) | NOT NULL                      |
| pickup_longitude           | NUMERIC(10,7) | NOT NULL                      |
| dropoff_latitude           | NUMERIC(10,7) | NOT NULL                      |
| dropoff_longitude          | NUMERIC(10,7) | NOT NULL                      |
| route_distance_meters      | INTEGER       | Nullable                      |
| estimated_duration_seconds | INTEGER       | Nullable                      |
| picked_up_at               | TIMESTAMPTZ   | Nullable                      |
| delivered_at               | TIMESTAMPTZ   | Nullable                      |
| return_required            | BOOLEAN       | NOT NULL DEFAULT FALSE        |
| return_started_at          | TIMESTAMPTZ   | Nullable                      |
| returned_to_outlet_at      | TIMESTAMPTZ   | Nullable                      |
| return_received_at         | TIMESTAMPTZ   | Nullable                      |
| return_reason_code         | VARCHAR(40)   | Nullable                      |
| created_at                 | TIMESTAMPTZ   | NOT NULL                      |
| updated_at                 | TIMESTAMPTZ   | NOT NULL                      |

One delivery per order.

The `assigned_partner_id` is a projection. The active-assignment guard table is authoritative.

### **11.2&#x20;**`delivery_assignments`

Stores every offer and assignment attempt.

| Column                    | Type         | Rules                |
| ------------------------- | ------------ | -------------------- |
| id                        | UUID         | PK                   |
| delivery_id               | UUID         | FK deliveries        |
| delivery_partner_id       | UUID         | FK delivery_partners |
| search_round              | INTEGER      | NOT NULL             |
| search_radius_km          | NUMERIC(5,2) | NOT NULL             |
| status                    | VARCHAR(20)  | NOT NULL             |
| offered_at                | TIMESTAMPTZ  | NOT NULL             |
| responded_at              | TIMESTAMPTZ  | Nullable             |
| offer_expires_at          | TIMESTAMPTZ  | Nullable             |
| partner_location_at_offer | JSONB        | NOT NULL             |
| distance_to_pickup_meters | INTEGER      | Nullable             |
| created_at                | TIMESTAMPTZ  | NOT NULL             |

Statuses include offered, accepted, declined, expired, cancelled, completed and transferred.

### **11.3&#x20;**`delivery_partner_active_assignments`

Database-enforced guard against one partner having multiple active deliveries.

| Column              | Type        | Rules                    |
| ------------------- | ----------- | ------------------------ |
| delivery_partner_id | UUID        | PK, FK delivery_partners |
| delivery_id         | UUID        | UNIQUE FK deliveries     |
| assigned_at         | TIMESTAMPTZ | NOT NULL                 |

A partner can have at most one active assignment.

This guard must be modified transactionally with the corresponding assignment state.

### **11.4&#x20;**`delivery_transfers`

| Column              | Type        | Rules                |
| ------------------- | ----------- | -------------------- |
| id                  | UUID        | PK                   |
| delivery_id         | UUID        | FK deliveries        |
| from_partner_id     | UUID        | FK delivery_partners |
| to_partner_id       | UUID        | FK delivery_partners |
| reason_code         | VARCHAR(40) | NOT NULL             |
| approved_by_user_id | UUID        | Nullable FK users    |
| status              | VARCHAR(24) | NOT NULL             |
| created_at          | TIMESTAMPTZ | NOT NULL             |
| completed_at        | TIMESTAMPTZ | Nullable             |

Preserve all transfer history. Never overwrite the original assignment.

### **11.5&#x20;**`delivery_events`

| Column        | Type        | Rules             |
| ------------- | ----------- | ----------------- |
| id            | UUID        | PK                |
| delivery_id   | UUID        | FK deliveries     |
| event_type    | VARCHAR(40) | NOT NULL          |
| actor_user_id | UUID        | Nullable FK users |
| event_data    | JSONB       | NOT NULL          |
| created_at    | TIMESTAMPTZ | NOT NULL          |

Append-only.

### **11.6&#x20;**`delivery_location_updates`

| Column              | Type          | Rules                |
| ------------------- | ------------- | -------------------- |
| id                  | UUID          | PK                   |
| delivery_id         | UUID          | FK deliveries        |
| delivery_partner_id | UUID          | FK delivery_partners |
| latitude            | NUMERIC(10,7) | NOT NULL             |
| longitude           | NUMERIC(10,7) | NOT NULL             |
| accuracy_meters     | NUMERIC(8,2)  | Nullable             |
| recorded_at         | TIMESTAMPTZ   | NOT NULL             |
| received_at         | TIMESTAMPTZ   | NOT NULL             |

Apply strict access and retention policies. Do not retain detailed location history indefinitely.

# **12. Payments and collections**

Payment records must be independent of order records.

An order can exist while its payment is pending, partially collected, failed or refunded.

### **12.1&#x20;**`order_payments`

| Column           | Type          | Rules                |
| ---------------- | ------------- | -------------------- |
| id               | UUID          | PK                   |
| order_id         | UUID          | FK orders, UNIQUE    |
| payment_method   | VARCHAR(16)   | COD, UPI             |
| payment_status   | VARCHAR(24)   | NOT NULL             |
| amount_due       | NUMERIC(12,2) | NOT NULL             |
| amount_collected | NUMERIC(12,2) | NOT NULL DEFAULT 0   |
| amount_refunded  | NUMERIC(12,2) | NOT NULL DEFAULT 0   |
| currency_code    | CHAR(3)       | NOT NULL DEFAULT INR |
| created_at       | TIMESTAMPTZ   | NOT NULL             |
| updated_at       | TIMESTAMPTZ   | NOT NULL             |

The collected amount is a maintained projection of confirmed collection records, not an independently editable accounting source.

### **12.2&#x20;**`payment_transactions`

| Column                  | Type          | Rules                    |
| ----------------------- | ------------- | ------------------------ |
| id                      | UUID          | PK                       |
| order_payment_id        | UUID          | FK order_payments        |
| refund_case_id          | UUID          | Nullable FK refund_cases |
| original_transaction_id | UUID          | Nullable self-FK         |
| transaction_type        | VARCHAR(24)   | NOT NULL                 |
| provider                | VARCHAR(40)   | Nullable                 |
| provider_reference      | VARCHAR(160)  | Nullable                 |
| idempotency_key         | VARCHAR(160)  | Nullable                 |
| amount                  | NUMERIC(12,2) | NOT NULL                 |
| status                  | VARCHAR(24)   | NOT NULL                 |
| failure_reason          | TEXT          | Nullable                 |
| transaction_data        | JSONB         | Nullable                 |
| initiated_at            | TIMESTAMPTZ   | NOT NULL                 |
| completed_at            | TIMESTAMPTZ   | Nullable                 |
| created_at              | TIMESTAMPTZ   | NOT NULL                 |

Rules:

- Unique provider reference where supplied.
- Unique `(order_payment_id, transaction_type, idempotency_key)` when the key is not null.
- Refund transactions must link to their refund cases.
- Reversals must create new transaction rows.
- Unknown outcomes must be reconciled before retrying potentially duplicative payments.

### **12.3&#x20;**`payment_collections`

| Column                  | Type          | Rules                |
| ----------------------- | ------------- | -------------------- |
| id                      | UUID          | PK                   |
| order_payment_id        | UUID          | FK order_payments    |
| collected_by_partner_id | UUID          | FK delivery_partners |
| method                  | VARCHAR(16)   | COD, UPI             |
| amount                  | NUMERIC(12,2) | NOT NULL             |
| collection_reference    | VARCHAR(160)  | Nullable             |
| status                  | VARCHAR(24)   | NOT NULL             |
| collected_at            | TIMESTAMPTZ   | NOT NULL             |
| verified_at             | TIMESTAMPTZ   | Nullable             |
| created_at              | TIMESTAMPTZ   | NOT NULL             |

Collection records must not be treated as verified merely because a delivery partner marks an order delivered.

# **13. Partner deposits and reconciliation**

### **13.1&#x20;**`partner_deposits`

| Column              | Type          | Rules                |
| ------------------- | ------------- | -------------------- |
| id                  | UUID          | PK                   |
| delivery_partner_id | UUID          | FK delivery_partners |
| submitted_amount    | NUMERIC(12,2) | NOT NULL             |
| verified_amount     | NUMERIC(12,2) | NOT NULL DEFAULT 0   |
| status              | VARCHAR(24)   | NOT NULL             |
| submitted_at        | TIMESTAMPTZ   | NOT NULL             |
| verified_at         | TIMESTAMPTZ   | Nullable             |
| created_at          | TIMESTAMPTZ   | NOT NULL             |
| updated_at          | TIMESTAMPTZ   | NOT NULL             |

### **13.2&#x20;**`partner_deposit_components`

Separates COD and UPI.

| Column             | Type          | Rules               |
| ------------------ | ------------- | ------------------- |
| id                 | UUID          | PK                  |
| partner_deposit_id | UUID          | FK partner_deposits |
| method             | VARCHAR(16)   | COD, UPI            |
| submitted_amount   | NUMERIC(12,2) | NOT NULL            |
| verified_amount    | NUMERIC(12,2) | NOT NULL DEFAULT 0  |

Unique `(partner_deposit_id, method)`.

Enforce:

- Submitted amount is non-negative.
- Verified amount is between zero and submitted amount.
- Component totals reconcile to deposit totals.

### **13.3&#x20;**`partner_deposit_verification_events`

| Column                       | Type          | Rules                    |
| ---------------------------- | ------------- | ------------------------ |
| id                           | UUID          | PK                       |
| partner_deposit_id           | UUID          | FK partner_deposits      |
| partner_deposit_component_id | UUID          | Nullable FK components   |
| event_type                   | VARCHAR(24)   | NOT NULL                 |
| method                       | VARCHAR(16)   | Nullable                 |
| submitted_amount_snapshot    | NUMERIC(12,2) | NOT NULL                 |
| verified_amount_before       | NUMERIC(12,2) | NOT NULL                 |
| verified_amount_after        | NUMERIC(12,2) | NOT NULL                 |
| balance_adjustment_amount    | NUMERIC(12,2) | NOT NULL DEFAULT 0       |
| reason                       | TEXT          | Nullable                 |
| evidence_asset_id            | UUID          | Nullable FK media_assets |
| actor_user_id                | UUID          | FK users                 |
| created_at                   | TIMESTAMPTZ   | NOT NULL                 |

Append-only verification history.

### **13.4&#x20;**`partner_collection_balances`

| Column                | Type          | Rules                |
| --------------------- | ------------- | -------------------- |
| id                    | UUID          | PK                   |
| delivery_partner_id   | UUID          | FK delivery_partners |
| method                | VARCHAR(16)   | COD, UPI             |
| outstanding_amount    | NUMERIC(12,2) | NOT NULL DEFAULT 0   |
| oldest_collection_at  | TIMESTAMPTZ   | Nullable             |
| next_deposit_deadline | TIMESTAMPTZ   | Nullable             |
| updated_at            | TIMESTAMPTZ   | NOT NULL             |

Unique `(delivery_partner_id, method)`.

This is a projection for operational reporting, not the financial source of truth.

# **14. Refunds and clothing returns**

### **14.1&#x20;**`refund_cases`

| Column                         | Type          | Rules                                   |
| ------------------------------ | ------------- | --------------------------------------- |
| id                             | UUID          | PK                                      |
| order_id                       | UUID          | FK orders                               |
| customer_id                    | UUID          | FK customer_profiles                    |
| requested_by_user_id           | UUID          | Nullable FK users                       |
| reason_code                    | VARCHAR(40)   | NOT NULL                                |
| reason                         | TEXT          | Nullable                                |
| status                         | VARCHAR(24)   | NOT NULL                                |
| requested_amount               | NUMERIC(12,2) | NOT NULL                                |
| approved_amount                | NUMERIC(12,2) | Nullable                                |
| refunded_amount                | NUMERIC(12,2) | NOT NULL DEFAULT 0                      |
| refund_destination_id          | UUID          | Nullable FK refund_destinations         |
| decision_by_user_id            | UUID          | Nullable FK users                       |
| decision_at                    | TIMESTAMPTZ   | Nullable                                |
| source_order_status_history_id | UUID          | Nullable UNIQUE FK order_status_history |
| created_at                     | TIMESTAMPTZ   | NOT NULL                                |
| updated_at                     | TIMESTAMPTZ   | NOT NULL                                |

Enforce customer/order ownership using composite keys.

Multiple partial claims must be controlled so approved and refunded totals never exceed the remaining refundable amount.

### **14.2&#x20;**`refund_destinations`

| Column                   | Type         | Rules                  |
| ------------------------ | ------------ | ---------------------- |
| id                       | UUID         | PK                     |
| customer_id              | UUID         | FK customer_profiles   |
| destination_type         | VARCHAR(16)  | bank_account, upi_id   |
| account_holder_name      | VARCHAR(160) | Nullable               |
| account_number_encrypted | TEXT         | Nullable               |
| ifsc_encrypted           | TEXT         | Nullable               |
| upi_id_encrypted         | TEXT         | Nullable               |
| verification_status      | VARCHAR(24)  | NOT NULL               |
| is_default               | BOOLEAN      | NOT NULL DEFAULT FALSE |
| verified_at              | TIMESTAMPTZ  | Nullable               |
| created_at               | TIMESTAMPTZ  | NOT NULL               |
| updated_at               | TIMESTAMPTZ  | NOT NULL               |
| deleted_at               | TIMESTAMPTZ  | Nullable               |

Keep historical destination versions. Do not store bank details in customer profile or arbitrary JSON.

### **14.3&#x20;**`refund_responsibility_allocations`

The final versioned structure should be:

| Column                 | Type          | Rules                            |
| ---------------------- | ------------- | -------------------------------- |
| id                     | UUID          | PK                               |
| refund_case_id         | UUID          | FK refund_cases                  |
| allocation_version     | INTEGER       | NOT NULL                         |
| responsible_party_type | VARCHAR(20)   | merchant, delivery_partner, lahm |
| merchant_id            | UUID          | Nullable FK merchant_accounts    |
| delivery_partner_id    | UUID          | Nullable FK delivery_partners    |
| allocation_percentage  | NUMERIC(5,2)  | NOT NULL                         |
| allocated_amount       | NUMERIC(12,2) | NOT NULL                         |
| created_by_user_id     | UUID          | FK users                         |
| created_at             | TIMESTAMPTZ   | NOT NULL                         |
| superseded_at          | TIMESTAMPTZ   | Nullable                         |

Enforce:

- Correct party reference for each party type.
- Unique party per refund allocation version.
- Allocation percentages total 100%.
- Allocation amounts equal the approved refund amount.
- Old decisions are retained when revised.

These are aggregate constraints and require transactional validation or deferred constraint triggers.

### **14.4&#x20;**`return_requests`

| Column                      | Type        | Rules                |
| --------------------------- | ----------- | -------------------- |
| id                          | UUID        | PK                   |
| order_id                    | UUID        | FK orders            |
| customer_id                 | UUID        | FK customer_profiles |
| merchant_id                 | UUID        | FK merchant_accounts |
| status                      | VARCHAR(24) | NOT NULL             |
| reason_code                 | VARCHAR(40) | NOT NULL             |
| reason                      | TEXT        | Nullable             |
| requested_at                | TIMESTAMPTZ | NOT NULL             |
| merchant_decided_at         | TIMESTAMPTZ | Nullable             |
| merchant_decided_by_user_id | UUID        | Nullable FK users    |
| customer_cancelled_at       | TIMESTAMPTZ | Nullable             |
| created_at                  | TIMESTAMPTZ | NOT NULL             |
| updated_at                  | TIMESTAMPTZ | NOT NULL             |

Enforce composite order/customer/merchant ownership.

Clothing return window: one day from delivery completion.

### **14.5&#x20;**`return_items`

| Column            | Type          | Rules              |
| ----------------- | ------------- | ------------------ |
| id                | UUID          | PK                 |
| return_request_id | UUID          | FK return_requests |
| order_id          | UUID          | NOT NULL           |
| order_item_id     | UUID          | FK order_items     |
| quantity          | NUMERIC(12,3) | NOT NULL           |
| merchant_decision | VARCHAR(20)   | NOT NULL           |

Ensure returned quantity never exceeds purchased quantity, accounting for previous approved returns.

### **14.6&#x20;**`return_evidence`

| Column              | Type        | Rules                       |
| ------------------- | ----------- | --------------------------- |
| id                  | UUID        | PK                          |
| return_request_id   | UUID        | Nullable FK return_requests |
| refund_case_id      | UUID        | Nullable FK refund_cases    |
| file_asset_id       | UUID        | FK media_assets             |
| uploaded_by_user_id | UUID        | FK users                    |
| created_at          | TIMESTAMPTZ | NOT NULL                    |

Exactly one parent must be provided.

### **14.7&#x20;**`return_status_history`

| Column            | Type        | Rules              |
| ----------------- | ----------- | ------------------ |
| id                | UUID        | PK                 |
| return_request_id | UUID        | FK return_requests |
| from_status       | VARCHAR(24) | Nullable           |
| to_status         | VARCHAR(24) | NOT NULL           |
| actor_user_id     | UUID        | Nullable FK users  |
| event_type        | VARCHAR(32) | NOT NULL           |
| attempt_number    | SMALLINT    | Nullable           |
| reason            | TEXT        | Nullable           |
| created_at        | TIMESTAMPTZ | NOT NULL           |

Enforce maximum two delivery/collection attempts transactionally.

# **15. Financial ledger and settlements**

This is the most sensitive database domain.

The design must distinguish operational balances from actual accounting entries.

### **15.1&#x20;**`delivery_earnings`

| Column                           | Type          | Rules                 |
| -------------------------------- | ------------- | --------------------- |
| id                               | UUID          | PK                    |
| delivery_id                      | UUID          | FK deliveries, UNIQUE |
| delivery_partner_id              | UUID          | FK delivery_partners  |
| earning_distance_meters_snapshot | INTEGER       | NOT NULL              |
| minimum_base_earning_snapshot    | NUMERIC(12,2) | NOT NULL              |
| distance_earning_amount          | NUMERIC(12,2) | NOT NULL              |
| total_earning_amount             | NUMERIC(12,2) | NOT NULL              |
| rate_configuration_snapshot      | JSONB         | NOT NULL              |
| status                           | VARCHAR(20)   | NOT NULL              |
| calculated_at                    | TIMESTAMPTZ   | NOT NULL              |
| created_at                       | TIMESTAMPTZ   | NOT NULL              |

Snapshot the exact calculation and distance.

Partner earnings must not be recalculated from today's rates when paying historical deliveries.

### **15.2&#x20;**`financial_accounts`

| Column              | Type        | Rules                         |
| ------------------- | ----------- | ----------------------------- |
| id                  | UUID        | PK                            |
| account_code        | VARCHAR(60) | UNIQUE                        |
| owner_type          | VARCHAR(16) | platform, merchant, partner   |
| merchant_id         | UUID        | Nullable FK merchant_accounts |
| delivery_partner_id | UUID        | Nullable FK delivery_partners |
| account_type        | VARCHAR(32) | NOT NULL                      |
| currency_code       | CHAR(3)     | NOT NULL DEFAULT INR          |
| is_active           | BOOLEAN     | NOT NULL DEFAULT TRUE         |
| created_at          | TIMESTAMPTZ | NOT NULL                      |

Ownership CHECK:

- Platform: neither owner ID.
- Merchant: merchant ID only.
- Partner: delivery partner ID only.

Use partial unique indexes for each owner type, including platform accounts. Ordinary nullable-column uniqueness is insufficient for the platform case.

### **15.3&#x20;**`journal_entries`

| Column               | Type         | Rules             |
| -------------------- | ------------ | ----------------- |
| id                   | UUID         | PK                |
| entry_number         | VARCHAR(40)  | UNIQUE            |
| source_type          | VARCHAR(40)  | NOT NULL          |
| source_id            | UUID         | NOT NULL          |
| description          | TEXT         | NOT NULL          |
| status               | VARCHAR(16)  | draft, posted     |
| entry_type           | VARCHAR(40)  | NOT NULL          |
| idempotency_key      | VARCHAR(160) | UNIQUE            |
| reversal_of_entry_id | UUID         | Nullable self-FK  |
| effective_at         | TIMESTAMPTZ  | NOT NULL          |
| created_by_user_id   | UUID         | Nullable FK users |
| created_at           | TIMESTAMPTZ  | NOT NULL          |

### **15.4&#x20;**`journal_lines`

| Column               | Type          | Rules                 |
| -------------------- | ------------- | --------------------- |
| id                   | UUID          | PK                    |
| journal_entry_id     | UUID          | FK journal_entries    |
| financial_account_id | UUID          | FK financial_accounts |
| direction            | VARCHAR(8)    | debit, credit         |
| amount               | NUMERIC(12,2) | NOT NULL              |
| currency_code        | CHAR(3)       | NOT NULL              |
| created_at           | TIMESTAMPTZ   | NOT NULL              |

Critical accounting rules:

1. Each posted journal entry must balance.
2. Debits must equal credits per currency.
3. Posted journal entries and lines are immutable.
4. Corrections require reversing entries.
5. Every financial posting must be idempotent.
6. Posting must happen in a controlled database transaction.
7. Application-level validation alone is insufficient for the balancing invariant.

I recommend a dedicated database posting procedure or tightly controlled transaction service, with database permissions preventing ordinary application operations from modifying posted entries.

### **15.5&#x20;**`financial_adjustments`

| Column              | Type          | Rules                         |
| ------------------- | ------------- | ----------------------------- |
| id                  | UUID          | PK                            |
| source_type         | VARCHAR(40)   | NOT NULL                      |
| source_id           | UUID          | NOT NULL                      |
| debtor_type         | VARCHAR(16)   | NOT NULL                      |
| merchant_id         | UUID          | Nullable FK merchant_accounts |
| delivery_partner_id | UUID          | Nullable FK delivery_partners |
| creditor_account_id | UUID          | FK financial_accounts         |
| original_amount     | NUMERIC(12,2) | NOT NULL                      |
| outstanding_amount  | NUMERIC(12,2) | NOT NULL                      |
| status              | VARCHAR(20)   | NOT NULL                      |
| reason_code         | VARCHAR(40)   | NOT NULL                      |
| idempotency_key     | VARCHAR(160)  | UNIQUE                        |
| journal_entry_id    | UUID          | Nullable FK journal_entries   |
| created_at          | TIMESTAMPTZ   | NOT NULL                      |
| resolved_at         | TIMESTAMPTZ   | Nullable                      |

Constraints:

- Original amount non-negative.
- Outstanding amount between zero and original amount.
- Debtor type matches exactly one debtor reference.
- Approved/posted adjustments require their corresponding journal entry.
- Recoveries must reconcile with the journal.

### **15.6&#x20;**`merchant_settlements`

| Column                     | Type          | Rules                                   |
| -------------------------- | ------------- | --------------------------------------- |
| id                         | UUID          | PK                                      |
| merchant_id                | UUID          | FK merchant_accounts                    |
| outlet_id                  | UUID          | Nullable FK merchant_outlets            |
| period_start               | DATE          | NOT NULL                                |
| period_end                 | DATE          | NOT NULL                                |
| gross_product_sales_amount | NUMERIC(12,2) | NOT NULL                                |
| commission_amount          | NUMERIC(12,2) | NOT NULL                                |
| refund_deductions          | NUMERIC(12,2) | NOT NULL DEFAULT 0                      |
| other_adjustments          | NUMERIC(12,2) | NOT NULL DEFAULT 0                      |
| net_payable                | NUMERIC(12,2) | NOT NULL                                |
| status                     | VARCHAR(20)   | NOT NULL                                |
| payout_instrument_id       | UUID          | Nullable FK merchant_payout_instruments |
| payment_reference          | VARCHAR(160)  | Nullable                                |
| paid_at                    | TIMESTAMPTZ   | Nullable                                |
| processed_by_user_id       | UUID          | Nullable FK users                       |
| processed_at               | TIMESTAMPTZ   | Nullable                                |
| created_at                 | TIMESTAMPTZ   | NOT NULL                                |
| updated_at                 | TIMESTAMPTZ   | NOT NULL                                |

The settlement cadence is weekly.

Important:

- Product sales are the commission basis, not customer delivery charges.
- Support merchant-wide and outlet-specific settlements.
- Unique settlement for each merchant and period/scope.
- Preserve the payout instrument used.
- Use snapshots for commercial calculations.

### **15.7&#x20;**`merchant_settlement_lines`

| Column                      | Type          | Rules                       |
| --------------------------- | ------------- | --------------------------- |
| id                          | UUID          | PK                          |
| settlement_id               | UUID          | FK merchant_settlements     |
| source_type                 | VARCHAR(32)   | NOT NULL                    |
| source_id                   | UUID          | NOT NULL                    |
| line_type                   | VARCHAR(24)   | NOT NULL                    |
| description                 | TEXT          | Nullable                    |
| amount                      | NUMERIC(12,2) | NOT NULL                    |
| commission_basis_amount     | NUMERIC(12,2) | Nullable                    |
| commission_rate_snapshot    | NUMERIC(9,4)  | Nullable                    |
| rate_configuration_snapshot | JSONB         | Nullable                    |
| journal_entry_id            | UUID          | Nullable FK journal_entries |
| idempotency_key             | VARCHAR(160)  | UNIQUE                      |
| created_at                  | TIMESTAMPTZ   | NOT NULL                    |

Unique source identity:

`(settlement_id, source_type, source_id, line_type)`.

### **15.8&#x20;**`partner_payouts`

| Column               | Type          | Rules                                  |
| -------------------- | ------------- | -------------------------------------- |
| id                   | UUID          | PK                                     |
| delivery_partner_id  | UUID          | FK delivery_partners                   |
| period_start         | DATE          | NOT NULL                               |
| period_end           | DATE          | NOT NULL                               |
| gross_earnings       | NUMERIC(12,2) | NOT NULL                               |
| adjustments          | NUMERIC(12,2) | NOT NULL DEFAULT 0                     |
| deductions           | NUMERIC(12,2) | NOT NULL DEFAULT 0                     |
| net_payable          | NUMERIC(12,2) | NOT NULL                               |
| status               | VARCHAR(20)   | NOT NULL                               |
| payout_instrument_id | UUID          | Nullable FK partner_payout_instruments |
| payment_reference    | VARCHAR(160)  | Nullable                               |
| paid_at              | TIMESTAMPTZ   | Nullable                               |
| processed_by_user_id | UUID          | Nullable FK users                      |
| processed_at         | TIMESTAMPTZ   | Nullable                               |
| created_at           | TIMESTAMPTZ   | NOT NULL                               |
| updated_at           | TIMESTAMPTZ   | NOT NULL                               |

Unique `(delivery_partner_id, period_start, period_end)`.

### **15.9&#x20;**`partner_payout_lines`

| Column           | Type          | Rules                       |
| ---------------- | ------------- | --------------------------- |
| id               | UUID          | PK                          |
| payout_id        | UUID          | FK partner_payouts          |
| source_type      | VARCHAR(32)   | NOT NULL                    |
| source_id        | UUID          | NOT NULL                    |
| line_type        | VARCHAR(24)   | NOT NULL                    |
| description      | TEXT          | Nullable                    |
| amount           | NUMERIC(12,2) | NOT NULL                    |
| journal_entry_id | UUID          | Nullable FK journal_entries |
| idempotency_key  | VARCHAR(160)  | UNIQUE                      |
| created_at       | TIMESTAMPTZ   | NOT NULL                    |

Unique source identity `(payout_id, source_type, source_id, line_type)`.

### **15.10&#x20;**`merchant_settlement_payment_attempts`

| Column               | Type          | Rules                   |
| -------------------- | ------------- | ----------------------- |
| id                   | UUID          | PK                      |
| settlement_id        | UUID          | FK merchant_settlements |
| attempt_number       | INTEGER       | NOT NULL                |
| amount               | NUMERIC(12,2) | NOT NULL                |
| method               | VARCHAR(24)   | NOT NULL                |
| status               | VARCHAR(20)   | NOT NULL                |
| payment_reference    | VARCHAR(160)  | Nullable                |
| failure_reason       | TEXT          | Nullable                |
| processed_by_user_id | UUID          | FK users                |
| attempted_at         | TIMESTAMPTZ   | NOT NULL                |
| completed_at         | TIMESTAMPTZ   | Nullable                |

Unique `(settlement_id, attempt_number)`.

Support partial successful payments.

### **15.11&#x20;**`partner_payout_payment_attempts`

Same structure as merchant settlement attempts, replacing `settlement_id` with `payout_id`.

Unique `(payout_id, attempt_number)`.

### **15.12&#x20;**`financial_adjustment_disputes`

| Column                    | Type        | Rules                             |
| ------------------------- | ----------- | --------------------------------- |
| id                        | UUID        | PK                                |
| financial_adjustment_id   | UUID        | FK financial_adjustments          |
| submitted_by_user_id      | UUID        | FK users                          |
| submitted_by_party_type   | VARCHAR(16) | merchant, delivery_partner        |
| reason                    | TEXT        | NOT NULL                          |
| status                    | VARCHAR(20) | NOT NULL                          |
| admin_decision_by_user_id | UUID        | Nullable FK users                 |
| admin_decision            | TEXT        | Nullable                          |
| decided_at                | TIMESTAMPTZ | Nullable                          |
| resulting_adjustment_id   | UUID        | Nullable FK financial_adjustments |
| created_at                | TIMESTAMPTZ | NOT NULL                          |
| updated_at                | TIMESTAMPTZ | NOT NULL                          |

Evidence should use a dedicated media-asset association, not arbitrary client-supplied file URLs.

Disputed amounts must remain separately identifiable. Accepted disputes require correcting adjustments and reversing journal entries where necessary.

# **16. Support management**

### **16.1&#x20;**`support_tickets`

| Column                 | Type         | Rules                         |
| ---------------------- | ------------ | ----------------------------- |
| id                     | UUID         | PK                            |
| ticket_number          | VARCHAR(32)  | UNIQUE                        |
| created_by_user_id     | UUID         | FK users                      |
| customer_id            | UUID         | Nullable FK customer_profiles |
| merchant_id            | UUID         | Nullable FK merchant_accounts |
| outlet_id              | UUID         | Nullable FK merchant_outlets  |
| delivery_partner_id    | UUID         | Nullable FK delivery_partners |
| order_id               | UUID         | Nullable FK orders            |
| category               | VARCHAR(32)  | NOT NULL                      |
| subject                | VARCHAR(180) | NOT NULL                      |
| status                 | VARCHAR(24)  | NOT NULL                      |
| assigned_admin_user_id | UUID         | Nullable FK users             |
| resolved_at            | TIMESTAMPTZ  | Nullable                      |
| closed_at              | TIMESTAMPTZ  | Nullable                      |
| created_at             | TIMESTAMPTZ  | NOT NULL                      |
| updated_at             | TIMESTAMPTZ  | NOT NULL                      |

Exactly one of `customer_id`, `merchant_id`, or `delivery_partner_id` must be populated.

For merchant tickets, enforce outlet/merchant ownership where an outlet is supplied.

### **16.2&#x20;**`support_ticket_status_history`

| Column             | Type        | Rules              |
| ------------------ | ----------- | ------------------ |
| id                 | UUID        | PK                 |
| ticket_id          | UUID        | FK support_tickets |
| from_status        | VARCHAR(24) | Nullable           |
| to_status          | VARCHAR(24) | NOT NULL           |
| changed_by_user_id | UUID        | Nullable FK users  |
| actor_type         | VARCHAR(20) | NOT NULL           |
| reason             | TEXT        | Nullable           |
| created_at         | TIMESTAMPTZ | NOT NULL           |

Append-only.

Admin may mark a ticket resolved, but only the originating user can confirm closure under the current support workflow.

### **16.3&#x20;**`support_messages`

| Column         | Type        | Rules              |
| -------------- | ----------- | ------------------ |
| id             | UUID        | PK                 |
| ticket_id      | UUID        | FK support_tickets |
| sender_user_id | UUID        | FK users           |
| message        | TEXT        | NOT NULL           |
| created_at     | TIMESTAMPTZ | NOT NULL           |
| edited_at      | TIMESTAMPTZ | Nullable           |

Prefer immutable messages.

### **16.4&#x20;**`support_attachments`

| Column             | Type        | Rules               |
| ------------------ | ----------- | ------------------- |
| id                 | UUID        | PK                  |
| support_message_id | UUID        | FK support_messages |
| file_asset_id      | UUID        | FK media_assets     |
| created_at         | TIMESTAMPTZ | NOT NULL            |

# **17. Notifications and asynchronous processing**

### **17.1&#x20;**`device_push_tokens`

| Column          | Type         | Rules    |
| --------------- | ------------ | -------- |
| id              | UUID         | PK       |
| user_id         | UUID         | FK users |
| app_type        | VARCHAR(24)  | NOT NULL |
| device_id       | VARCHAR(160) | NOT NULL |
| push_provider   | VARCHAR(24)  | NOT NULL |
| token_encrypted | TEXT         | NOT NULL |
| last_seen_at    | TIMESTAMPTZ  | NOT NULL |
| revoked_at      | TIMESTAMPTZ  | Nullable |
| created_at      | TIMESTAMPTZ  | NOT NULL |
| updated_at      | TIMESTAMPTZ  | NOT NULL |

Enforce active device/token uniqueness.

### **17.2&#x20;**`notifications`

| Column            | Type         | Rules    |
| ----------------- | ------------ | -------- |
| id                | UUID         | PK       |
| recipient_user_id | UUID         | FK users |
| event_type        | VARCHAR(60)  | NOT NULL |
| title             | VARCHAR(180) | NOT NULL |
| body              | TEXT         | NOT NULL |
| resource_type     | VARCHAR(40)  | Nullable |
| resource_id       | UUID         | Nullable |
| read_at           | TIMESTAMPTZ  | Nullable |
| created_at        | TIMESTAMPTZ  | NOT NULL |

Index `(recipient_user_id, created_at DESC)`.

### **17.3&#x20;**`notification_deliveries`

| Column              | Type         | Rules              |
| ------------------- | ------------ | ------------------ |
| id                  | UUID         | PK                 |
| notification_id     | UUID         | FK notifications   |
| channel             | VARCHAR(20)  | NOT NULL           |
| provider            | VARCHAR(40)  | NOT NULL           |
| status              | VARCHAR(20)  | NOT NULL           |
| attempt_count       | INTEGER      | NOT NULL DEFAULT 0 |
| provider_message_id | VARCHAR(160) | Nullable           |
| last_error_code     | VARCHAR(80)  | Nullable           |
| sent_at             | TIMESTAMPTZ  | Nullable           |
| created_at          | TIMESTAMPTZ  | NOT NULL           |

### **17.4&#x20;**`outbox_events`

| Column         | Type        | Rules              |
| -------------- | ----------- | ------------------ |
| id             | UUID        | PK                 |
| aggregate_type | VARCHAR(40) | NOT NULL           |
| aggregate_id   | UUID        | NOT NULL           |
| event_type     | VARCHAR(80) | NOT NULL           |
| payload        | JSONB       | NOT NULL           |
| occurred_at    | TIMESTAMPTZ | NOT NULL           |
| published_at   | TIMESTAMPTZ | Nullable           |
| attempt_count  | INTEGER     | NOT NULL DEFAULT 0 |
| last_error     | TEXT        | Nullable           |

Every important business transaction inserts its outbox event in the same transaction.

Background workers publish events and handle retries idempotently.

# **18. Platform, media and audit**

### **18.1&#x20;**`media_assets`

| Column              | Type         | Rules             |
| ------------------- | ------------ | ----------------- |
| id                  | UUID         | PK                |
| storage_provider    | VARCHAR(40)  | NOT NULL          |
| bucket_name         | VARCHAR(120) | NOT NULL          |
| object_key          | TEXT         | NOT NULL          |
| original_filename   | VARCHAR(255) | Nullable          |
| content_type        | VARCHAR(120) | NOT NULL          |
| size_bytes          | BIGINT       | NOT NULL          |
| checksum_sha256     | CHAR(64)     | Nullable          |
| uploaded_by_user_id | UUID         | Nullable FK users |
| scan_status         | VARCHAR(20)  | NOT NULL          |
| created_at          | TIMESTAMPTZ  | NOT NULL          |
| deleted_at          | TIMESTAMPTZ  | Nullable          |

Use private object storage. Store metadata in PostgreSQL, not file bytes.

### **18.2&#x20;**`platform_settings`

| Column             | Type         | Rules                  |
| ------------------ | ------------ | ---------------------- |
| id                 | UUID         | PK                     |
| setting_key        | VARCHAR(120) | UNIQUE                 |
| setting_value      | JSONB        | NOT NULL               |
| description        | TEXT         | Nullable               |
| is_sensitive       | BOOLEAN      | NOT NULL DEFAULT FALSE |
| updated_by_user_id | UUID         | Nullable FK users      |
| updated_at         | TIMESTAMPTZ  | NOT NULL               |

Examples of configurable settings:

- Merchant response timeout.
- Delivery allocation configuration.
- Delivery fee configuration.
- Partner earning rates.
- Commission configuration.
- Operational limits.

Do not store secrets in this table. Use a secrets manager.

For commercial configurations, retain version history and the exact configuration version used by each financial calculation.

### **18.3&#x20;**`admin_audit_logs`

| Column        | Type         | Rules             |
| ------------- | ------------ | ----------------- |
| id            | UUID         | PK                |
| actor_user_id | UUID         | Nullable FK users |
| action        | VARCHAR(80)  | NOT NULL          |
| target_type   | VARCHAR(40)  | NOT NULL          |
| target_id     | UUID         | NOT NULL          |
| reason        | TEXT         | Nullable          |
| before_data   | JSONB        | Nullable          |
| after_data    | JSONB        | Nullable          |
| request_id    | VARCHAR(100) | Nullable          |
| ip_address    | INET         | Nullable          |
| created_at    | TIMESTAMPTZ  | NOT NULL          |

Append-only. Restrict access and never record passwords, OTPs, payment secrets or unnecessary sensitive information.

### **18.4&#x20;**`idempotency_records`

| Column                  | Type         | Rules             |
| ----------------------- | ------------ | ----------------- |
| id                      | UUID         | PK                |
| scope                   | VARCHAR(80)  | NOT NULL          |
| idempotency_key         | VARCHAR(160) | NOT NULL          |
| actor_user_id           | UUID         | Nullable FK users |
| request_hash            | TEXT         | NOT NULL          |
| response_status         | INTEGER      | Nullable          |
| response_reference_type | VARCHAR(40)  | Nullable          |
| response_reference_id   | UUID         | Nullable          |
| status                  | VARCHAR(20)  | NOT NULL          |
| expires_at              | TIMESTAMPTZ  | NOT NULL          |
| created_at              | TIMESTAMPTZ  | NOT NULL          |

Unique `(scope, idempotency_key)`.

A reused key with a different request hash must be rejected.

# **19. Mandatory database constraints**

The tables above are only half of a production database. The following constraints are equally important.

These must be implemented in PostgreSQL rather than relying entirely on NestJS service validation.

## **19.1 Ownership constraints**

| Rule                                                 | Database enforcement |
| ---------------------------------------------------- | -------------------- |
| Outlet belongs to merchant                           | Composite FK         |
| Product belongs to merchant                          | Composite FK         |
| Outlet listing belongs to correct product and outlet | Composite FK         |
| Variant belongs to correct product                   | Composite FK         |
| Cart belongs to correct customer/outlet              | Composite FK         |
| Cart item belongs to cart's outlet                   | Composite FK         |
| Customization belongs to product                     | Composite FK         |
| Order belongs to correct customer/merchant/outlet    | Composite FK         |
| Refund belongs to correct customer/order             | Composite FK         |
| Return item belongs to original order                | Composite FK         |
| Payout instrument belongs to its owner               | Composite FK         |
| Support ticket belongs to correct actor              | CHECK + FK           |

## **19.2 Unique constraints**

These are especially important:

| Table                               | Unique constraint                             |
| ----------------------------------- | --------------------------------------------- |
| users                               | Unique non-null normalized phone              |
| users                               | Unique non-null email                         |
| customer_profiles                   | user_id                                       |
| admin_memberships                   | user_id                                       |
| delivery_partners                   | user_id                                       |
| merchant_outlets                    | merchant_id + outlet_code                     |
| products                            | product_id + merchant_id composite identity   |
| product_variants                    | product_id + configuration_hash               |
| product_variants                    | One default variant per product               |
| outlet_products                     | One active product listing per outlet         |
| outlet_product_variants             | One active variant listing per outlet product |
| inventory_balances                  | outlet_product_variant_id                     |
| carts                               | One active cart per customer                  |
| cart_items                          | cart_id + configuration_hash                  |
| checkout_quotes                     | Unique quote consumption through orders       |
| orders                              | order_number                                  |
| orders                              | checkout_quote_id                             |
| order_payments                      | order_id                                      |
| deliveries                          | order_id                                      |
| delivery_partner_active_assignments | delivery_partner_id and delivery_id           |
| partner_collection_balances         | delivery_partner_id + method                  |
| journal_entries                     | entry_number and idempotency key              |
| journal_lines                       | Entry/account relationships as appropriate    |
| merchant_settlements                | Merchant + period + scope                     |
| partner_payouts                     | Partner + period                              |
| settlement lines                    | Source identity                               |
| payout lines                        | Source identity                               |

Partial unique indexes should be used wherever uniqueness applies only to active records.

## **19.3 Financial integrity constraints**

These must be enforced:

1. No negative payment amounts.
2. No negative refund amounts.
3. No refund beyond the remaining refundable balance.
4. No confirmed collection beyond the current amount due.
5. No deposit verification beyond submitted amounts.
6. COD and UPI deposit components must reconcile separately.
7. Every posted journal entry must balance.
8. Posted journal entries cannot be edited.
9. Financial adjustments must reconcile to ledger postings.
10. Refund responsibility allocation must equal the approved refund.
11. Settlement source lines cannot be included twice.
12. Successful payout amounts must not exceed the payable amount.
13. Failed payment attempts must not be treated as successful payments.

Aggregate financial rules need transaction-level locking and, where appropriate, deferred constraint triggers or controlled posting procedures.

# **20. Transaction boundaries**

These are the mandatory atomic operations.

| Operation                | Must happen in one transaction                                                                                                                             |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Customer order placement | Idempotency, cart validation, quote validation, stock reservation, order creation, order items, payment aggregate, status history, cart conversion, outbox |
| Merchant rejection       | Status change, history, reservation release, applicable payment/refund event, outbox                                                                       |
| Partial fulfilment       | Proposal validation, customer decision, quantity updates, amount revision, stock adjustment, history, outbox                                               |
| Delivery acceptance      | Offer validation, partner eligibility, active-assignment guard, delivery update, event, outbox                                                             |
| Delivery completion      | OTP validation, completion update, event, eligible collection/earning events, outbox                                                                       |
| Refund approval          | Refund amount validation, responsibility allocation, financial adjustment and applicable ledger posting                                                    |
| Deposit verification     | Component update, aggregate update, outstanding balance update, verification event, ledger posting                                                         |
| Merchant settlement      | Freeze statement lines, calculate net, payout processing, ledger posting                                                                                   |
| Partner payout           | Freeze earnings and deduction lines, calculate net, payout processing, ledger posting                                                                      |
| Admin correction         | Validate permission and reason, update current state, append history/audit, outbox                                                                         |

External calls must not run inside long-running database transactions.

Use the outbox and asynchronous workers for SMS, push notifications, payment providers and other integrations.

# **21. Final indexing strategy**

Do not create indexes on every column. Use indexes based on real queries and transaction patterns.

These are the initial indexes I recommend.

| Table                   | Index                                             |
| ----------------------- | ------------------------------------------------- |
| users                   | Unique partial indexes on phone and email         |
| auth_sessions           | `(user_id, revoked_at, expires_at)`               |
| otp_challenges          | `(phone_e164, purpose, created_at DESC)`          |
| merchant_accounts       | `(registration_status, created_at)`               |
| merchant_outlets        | `(merchant_id, operational_status)`               |
| merchant_memberships    | `(user_id, status)` and `(outlet_id, status)`     |
| products                | `(merchant_id, is_active)`                        |
| outlet_products         | `(outlet_id, is_available)`                       |
| outlet_product_variants | `(outlet_id, is_available)`                       |
| inventory_movements     | `(outlet_product_variant_id, created_at DESC)`    |
| carts                   | Partial unique active cart index                  |
| cart_items              | `(cart_id)`                                       |
| checkout_quotes         | `(customer_id, expires_at)`                       |
| orders                  | `(customer_id, created_at DESC)`                  |
| orders                  | `(outlet_id, order_status, created_at)`           |
| orders                  | `(order_status, created_at)`                      |
| order_status_history    | `(order_id, created_at)`                          |
| deliveries              | `(status, created_at)`                            |
| delivery_assignments    | `(delivery_partner_id, status)`                   |
| delivery_events         | `(delivery_id, created_at)`                       |
| payment_transactions    | Unique provider reference                         |
| payment_collections     | `(collected_by_partner_id, status, collected_at)` |
| partner_deposits        | `(delivery_partner_id, status, submitted_at)`     |
| refund_cases            | `(order_id, status, created_at)`                  |
| return_requests         | `(customer_id, status, requested_at)`             |
| merchant_settlements    | Unique merchant/period/scope                      |
| partner_payouts         | Unique partner/period                             |
| support_tickets         | `(status, created_at)`                            |
| notifications           | `(recipient_user_id, created_at DESC)`            |
| outbox_events           | Partial index on unpublished events               |
| admin_audit_logs        | `(target_type, target_id, created_at DESC)`       |

For location queries, use appropriate spatial indexes if PostGIS is deployed.

Validate index usefulness with `EXPLAIN ANALYZE` and production query telemetry.

# **22. Important corrections from the original Notion design**

These are the changes I would make to the existing document.

| Original issue                                                       | Final decision                                       |
| -------------------------------------------------------------------- | ---------------------------------------------------- |
| Inventory relationship inconsistently referenced outlet products     | Use outlet product variants everywhere               |
| ERD represented inventory at product level                           | Correct to variant level                             |
| Indexing referenced outlet_product_id for inventory                  | Change to outlet_product_variant_id                  |
| Refund responsibility appeared in multiple conflicting definitions   | Use one versioned allocation table                   |
| Financial account ownership could permit duplicate platform accounts | Use owner-specific partial unique indexes            |
| Support ticket ownership was insufficiently constrained              | Require exactly one owner context                    |
| Checkout quote could be reused through concurrent requests           | Unique order reference and transactional consumption |
| Historical financial decisions could be overwritten                  | Immutable versions and reversal entries              |
| Outlet and merchant ownership was not consistently enforced          | Composite foreign keys                               |
| Payout destination changes could overwrite history                   | Immutable verified destination versions              |
| Product variant and customization identities could be confused       | Keep variants and customization options separate     |
| Order and cart operations could race                                 | Version checks, locking and idempotency              |

I would also remove duplicate and outdated definitions from the original Notion document rather than keeping competing definitions.

# **23. Production release gates**

There is an important distinction between a finalized database structure and approval to activate every business capability.

The following decisions must be resolved before enabling the affected production workflows.

**Launch-critical business decisions**

Must resolve before activation

1. UPI collection ownership, verification and reconciliation model.
2. Merchant commission calculation.
3. Customer delivery-fee calculation.
4. Delivery Partner earning calculation.
5. Tax and invoicing rules.
6. Refund calculation and responsibility rules.
7. Inventory reservation consumption milestone.
8. Chennai serviceability boundaries.

**Operational decisions**

1. Merchant response timeout.
2. Partial fulfilment response timeout.
3. Weekly settlement cutoff.
4. Partner deposit cutoff and verification.
5. Measured-weight quantity rules.
6. Clothing return deadline boundary and attempt workflow.
7. Data retention and privacy requirements.

These decisions should be configuration-driven where appropriate. Do not insert invented business values as production defaults.

# **24. What must be generated before database approval**

The schema above is the finalized logical and physical design specification. It is not yet an executable migration set.

The actual implementation approval requires these deliverables:

| Deliverable         | Requirement                                             |
| ------------------- | ------------------------------------------------------- |
| PostgreSQL DDL      | Every table and exact column                            |
| TypeORM entities    | All entity mappings and relations                       |
| Migrations          | Versioned, reviewed migrations                          |
| Physical ERD        | Generated from actual database schema                   |
| Constraints         | All FK, unique, check and exclusion constraints         |
| Indexes             | Actual PostgreSQL indexes                               |
| Triggers/procedures | Ledger balancing and other required cross-row integrity |
| Database tests      | Ownership, constraints and transactional behaviour      |
| Concurrency tests   | Inventory, checkout, delivery and financial races       |
| Recovery tests      | Backup and restore validation                           |

The database must also be tested against real PostgreSQL, not just mocked repositories or SQLite.

## **25. My final recommendation for Lahm**

# **Keep this architecture. Finalize its implementation.**

The existing Lahm database architecture is sufficiently comprehensive to serve as the basis for implementation. The corrected schema above preserves its core design while resolving important inconsistencies and strengthening database integrity.

**I would not start another database redesign.**

However, I would not label the database production-approved until the actual PostgreSQL migrations, TypeORM mappings, financial controls, concurrency tests and compliance gates have been completed.

One important limitation of this response: the table definitions above are the production schema specification, not a tested, executable SQL script. A few implementation-specific details, particularly the complete physical `order_items` pricing snapshot, fulfilment proposal state constraints, and ledger posting enforcement, still need to be mapped into the actual DDL and tested.

**The next implementation artifact should be the complete PostgreSQL DDL, followed by TypeORM entities and migrations**, keeping the exact table names and relationships defined here. That will give your backend agents an unambiguous database contract rather than asking them to interpret a logical design document.