-- Schéma PostgreSQL cible pour le déploiement de production Marchélink.
-- Les identifiants sont générés par l'application. Tous les montants sont des entiers dans la devise indiquée.
CREATE TABLE users (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin','support','seller','buyer','courier')),
  status text NOT NULL DEFAULT 'ACTIVE',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE business_profiles (
  user_id text PRIMARY KEY REFERENCES users(id),
  business_name text NOT NULL,
  business_type text NOT NULL,
  phone text,
  country text NOT NULL,
  currency char(3) NOT NULL,
  service_area text NOT NULL,
  verification_status text NOT NULL DEFAULT 'PENDING_REVIEW',
  verification_reason text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE categories (
  id text PRIMARY KEY,
  parent_id text REFERENCES categories(id),
  name text NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE products (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  category_id text REFERENCES categories(id),
  standard_unit text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE supplier_offers (
  id text PRIMARY KEY,
  supplier_id text NOT NULL REFERENCES users(id),
  product_id text NOT NULL REFERENCES products(id),
  price_minor bigint NOT NULL CHECK (price_minor > 0),
  currency char(3) NOT NULL,
  unit text NOT NULL,
  min_quantity bigint NOT NULL CHECK (min_quantity > 0),
  availability bigint NOT NULL CHECK (availability >= 0),
  delivery_fee_minor bigint NOT NULL DEFAULT 0 CHECK (delivery_fee_minor >= 0),
  service_area text NOT NULL,
  lead_time text,
  status text NOT NULL DEFAULT 'ACTIVE',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_offers_search ON supplier_offers(status, product_id, currency, service_area);

CREATE TABLE orders (
  id text PRIMARY KEY,
  order_number text NOT NULL UNIQUE,
  buyer_id text NOT NULL REFERENCES users(id),
  supplier_id text NOT NULL REFERENCES users(id),
  status text NOT NULL,
  currency char(3) NOT NULL,
  subtotal_minor bigint NOT NULL,
  delivery_fee_minor bigint NOT NULL DEFAULT 0,
  platform_fee_minor bigint NOT NULL DEFAULT 0,
  total_minor bigint NOT NULL,
  delivery_method text NOT NULL,
  delivery_address text,
  proposal jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX idx_orders_parties ON orders(buyer_id, supplier_id, created_at DESC);

CREATE TABLE order_items (
  id text PRIMARY KEY,
  order_id text NOT NULL REFERENCES orders(id),
  offer_id text REFERENCES supplier_offers(id),
  product_name_snapshot text NOT NULL,
  unit_snapshot text NOT NULL,
  quantity bigint NOT NULL CHECK (quantity > 0),
  unit_price_minor bigint NOT NULL,
  line_total_minor bigint NOT NULL
);

CREATE TABLE payment_records (
  id text PRIMARY KEY,
  order_id text NOT NULL REFERENCES orders(id),
  method text NOT NULL,
  amount_minor bigint NOT NULL,
  currency char(3) NOT NULL,
  external_reference text,
  status text NOT NULL DEFAULT 'declared',
  proof_key text,
  verified_by text REFERENCES users(id),
  declared_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz
);

CREATE TABLE deliveries (
  id text PRIMARY KEY,
  order_id text NOT NULL REFERENCES orders(id),
  courier_id text REFERENCES users(id),
  pickup_area text NOT NULL,
  destination text NOT NULL,
  fee_minor bigint NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'requested',
  proof_key text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE disputes (
  id text PRIMARY KEY,
  order_id text NOT NULL REFERENCES orders(id),
  opened_by text NOT NULL REFERENCES users(id),
  reason text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  resolution text,
  resolved_by text REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE TABLE reviews (
  id text PRIMARY KEY,
  order_id text NOT NULL UNIQUE REFERENCES orders(id),
  reviewer_id text NOT NULL REFERENCES users(id),
  target_id text NOT NULL REFERENCES users(id),
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending_moderation',
  moderated_by text REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE notifications (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id),
  kind text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id text PRIMARY KEY,
  actor_id text NOT NULL REFERENCES users(id),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  before_state jsonb,
  after_state jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_by text REFERENCES users(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);
