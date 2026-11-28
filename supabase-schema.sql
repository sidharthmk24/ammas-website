-- ==============================================================================
-- AMMA'S RECIPES - SUPABASE DATABASE SCHEMA
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/_/sql
-- ==============================================================================

-- 1. ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
    id TEXT PRIMARY KEY,
    placed_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT NOT NULL,
    landmark TEXT DEFAULT '',
    city TEXT DEFAULT '',
    state TEXT DEFAULT '',
    pincode TEXT NOT NULL,
    delivery_slot TEXT DEFAULT 'Any time, please',
    payment_method TEXT DEFAULT 'UPI',
    tracking_step INTEGER DEFAULT 0 NOT NULL,
    tracking_status TEXT DEFAULT 'Order received' NOT NULL,
    subtotal NUMERIC NOT NULL,
    discount NUMERIC DEFAULT 0,
    shipping NUMERIC DEFAULT 0,
    total NUMERIC NOT NULL,
    items JSONB DEFAULT '[]'::jsonb NOT NULL,
    notifications JSONB DEFAULT '{"sms": true, "email": true, "whatsapp": false}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for searching orders
CREATE INDEX IF NOT EXISTS idx_orders_phone ON public.orders(phone);
CREATE INDEX IF NOT EXISTS idx_orders_placed_at ON public.orders(placed_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_tracking_step ON public.orders(tracking_step);

-- 2. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT,
    category TEXT NOT NULL,
    tagline TEXT DEFAULT '',
    description TEXT,
    price NUMERIC NOT NULL,
    pack_sizes JSONB DEFAULT '[]'::jsonb NOT NULL,
    in_stock BOOLEAN DEFAULT true NOT NULL,
    image TEXT NOT NULL,
    rating NUMERIC DEFAULT 4.9,
    reviews_count INTEGER DEFAULT 0,
    badge TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);

-- 3. USERS / CUSTOMERS TABLE
CREATE TABLE IF NOT EXISTS public.users_profile (
    id TEXT PRIMARY KEY, -- phone or email
    phone TEXT,
    email TEXT,
    name TEXT NOT NULL,
    address TEXT DEFAULT '',
    landmark TEXT DEFAULT '',
    city TEXT DEFAULT '',
    state TEXT DEFAULT '',
    pincode TEXT DEFAULT '',
    orders_count INTEGER DEFAULT 0,
    total_spent NUMERIC DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    last_active TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_phone ON public.users_profile(phone);
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users_profile(email);

-- 4. LEADS & INQUIRIES TABLE
CREATE TABLE IF NOT EXISTS public.leads (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    source TEXT DEFAULT 'Contact Form',
    message TEXT,
    status TEXT DEFAULT 'New', -- 'New', 'Contacted', 'Converted', 'Archived'
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);

-- 5. TESTIMONIALS & REVIEWS TABLE
CREATE TABLE IF NOT EXISTS public.testimonials (
    id TEXT PRIMARY KEY,
    author_name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    note TEXT NOT NULL,
    photo_name TEXT DEFAULT '',
    product_id TEXT,
    order_id TEXT,
    is_approved BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_testimonials_approved ON public.testimonials(is_approved, created_at DESC);

-- 6. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    details TEXT NOT NULL,
    performed_by TEXT DEFAULT 'Admin',
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- 7. OTP VERIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.otp_verifications (
    phone TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    attempts INTEGER DEFAULT 0,
    verified BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- Enable RLS
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otp_verifications ENABLE ROW LEVEL SECURITY;

-- Allow public read of active products & approved testimonials
CREATE POLICY "Public read products" ON public.products FOR SELECT USING (true);
CREATE POLICY "Public read approved testimonials" ON public.testimonials FOR SELECT USING (is_approved = true);

-- Allow public inserts for orders and leads
CREATE POLICY "Public insert orders" ON public.orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read orders with ID or phone" ON public.orders FOR SELECT USING (true);
CREATE POLICY "Public update orders" ON public.orders FOR UPDATE USING (true);
CREATE POLICY "Public insert leads" ON public.leads FOR INSERT WITH CHECK (true);
CREATE POLICY "Public insert testimonials" ON public.testimonials FOR INSERT WITH CHECK (true);

-- Allow admin full access
CREATE POLICY "Service role full access orders" ON public.orders FOR ALL USING (true);
CREATE POLICY "Service role full access products" ON public.products FOR ALL USING (true);
CREATE POLICY "Service role full access users" ON public.users_profile FOR ALL USING (true);
CREATE POLICY "Service role full access leads" ON public.leads FOR ALL USING (true);
CREATE POLICY "Service role full access testimonials" ON public.testimonials FOR ALL USING (true);
CREATE POLICY "Service role full access audit_logs" ON public.audit_logs FOR ALL USING (true);
CREATE POLICY "Service role full access otp" ON public.otp_verifications FOR ALL USING (true);

-- 9. INITIAL SEED DATA FOR PRODUCTS
INSERT INTO public.products (id, name, slug, category, tagline, description, price, pack_sizes, in_stock, image, rating, reviews_count, badge)
VALUES
(
  'grandmas-sambar-powder',
  'Grandma’s Sambar Powder',
  'grandmas-sambar-powder',
  'Spice Powders',
  'Sun-dried Byadgi chillies, coriander and curry leaves ground the traditional way.',
  'Handcrafted using heirloom recipes from Palakkad. Slow-roasted spices ground in stone mills to preserve aromatic essential oils.',
  180,
  '[{"label": "100g", "price": 180}, {"label": "250g", "price": 420}, {"label": "500g", "price": 790}]'::jsonb,
  true,
  '/figma/a196e.png',
  4.9,
  128,
  'Bestseller'
),
(
  'malabar-rasam-poddi',
  'Malabar Pepper Rasam Powder',
  'malabar-rasam-poddi',
  'Spice Powders',
  'Warming Tellicherry black pepper with roasted cumin, coriander and hing.',
  'The quintessential comforting brew. Roasted on wood fires for an unmistakably authentic aroma.',
  165,
  '[{"label": "100g", "price": 165}, {"label": "250g", "price": 380}, {"label": "500g", "price": 720}]'::jsonb,
  true,
  '/figma/a198e.png',
  4.9,
  94,
  'Popular'
),
(
  'gunpowder-idli-podi',
  'Classic Idli Podi (Gunpowder)',
  'gunpowder-idli-podi',
  'Chutney Powders',
  'Crisp roasted lentils, dried red chillies and nutty sesame seeds.',
  'Pairs heavenly with cold-pressed sesame oil or warm desi ghee over steaming idlis and dosas.',
  150,
  '[{"label": "100g", "price": 150}, {"label": "200g", "price": 280}, {"label": "400g", "price": 540}]'::jsonb,
  true,
  '/figma/a200e.png',
  4.8,
  82,
  'Classic'
),
(
  'roasted-flaxseed-chutney-podi',
  'Roasted Flaxseed & Garlic Podi',
  'roasted-flaxseed-chutney-podi',
  'Chutney Powders',
  'Toasted golden flaxseeds with aromatic garlic, curry leaves and spices.',
  'Rich in Omega-3 and packed with crunch. Perfect sprinkled over dosas, warm rice, or avocado toast.',
  175,
  '[{"label": "100g", "price": 175}, {"label": "200g", "price": 330}, {"label": "400g", "price": 620}]'::jsonb,
  true,
  '/figma/a204e.png',
  4.7,
  56,
  'Nutrient Rich'
)
ON CONFLICT (id) DO NOTHING;
