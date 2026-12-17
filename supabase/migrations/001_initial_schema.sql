-- ==============================================================================
-- PZE ERP - Initial Supabase PostgreSQL Schema & RLS Migration
-- ==============================================================================
-- Run this script once in your Supabase Dashboard -> SQL Editor, or via
-- Supabase CLI (`supabase db push`).
--
-- Security Model:
-- - All tables have Row Level Security (RLS) enabled.
-- - Only authenticated users (`auth.role() = 'authenticated'`) can read/write.
-- - No real company financial data or credentials are included in this file.
-- ==============================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. Company Profile & Settings (Singleton per workspace / user-configured)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.company_profiles (
  id TEXT PRIMARY KEY DEFAULT 'default',
  name TEXT NOT NULL DEFAULT '',
  tagline TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  state_code TEXT NOT NULL DEFAULT '',
  pincode TEXT NOT NULL DEFAULT '',
  gstin TEXT NOT NULL DEFAULT '',
  pan TEXT NOT NULL DEFAULT '',
  cin TEXT DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  bank_name TEXT NOT NULL DEFAULT '',
  account_holder TEXT NOT NULL DEFAULT '',
  account_no TEXT NOT NULL DEFAULT '',
  ifsc TEXT NOT NULL DEFAULT '',
  branch TEXT NOT NULL DEFAULT '',
  upi_id TEXT DEFAULT '',
  letterhead_theme TEXT NOT NULL DEFAULT 'executive',
  authorized_signatory TEXT NOT NULL DEFAULT '',
  designation TEXT NOT NULL DEFAULT '',
  terms JSONB NOT NULL DEFAULT '[]'::jsonb,
  pt_config JSONB NOT NULL DEFAULT '{
    "state": "Maharashtra / Standard Indian Slabs",
    "regularMonths": [
      {"min": 0, "max": 7500, "amount": 0},
      {"min": 7500.01, "max": 10000, "amount": 175},
      {"min": 10000.01, "max": null, "amount": 200}
    ],
    "febMonth": [
      {"min": 0, "max": 7500, "amount": 0},
      {"min": 7500.01, "max": 10000, "amount": 175},
      {"min": 10000.01, "max": null, "amount": 300}
    ]
  }'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 2. Employees Master
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.employees (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  designation TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT '',
  base_salary NUMERIC(12, 2) NOT NULL DEFAULT 0,
  allowances NUMERIC(12, 2) NOT NULL DEFAULT 0,
  joining_date TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  pan TEXT NOT NULL DEFAULT '',
  bank_account TEXT NOT NULL DEFAULT '',
  ifsc TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 3. Daily Attendance Records
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('P', 'A', 'HD', 'PL', 'WO')),
  overtime_hours NUMERIC(5, 2) NOT NULL DEFAULT 0,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT attendance_employee_date_unique UNIQUE (employee_id, date)
);

CREATE INDEX IF NOT EXISTS idx_attendance_emp_date ON public.attendance_records (employee_id, date);

-- ------------------------------------------------------------------------------
-- 4. Salary Slip Approvals & Payment Statuses
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.salary_slip_records (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Approved', 'Paid')),
  payment_date TEXT DEFAULT NULL,
  payment_mode TEXT DEFAULT NULL,
  other_deductions NUMERIC(12, 2) NOT NULL DEFAULT 0,
  net_salary NUMERIC(12, 2) NOT NULL DEFAULT 0,
  pt_deduction NUMERIC(12, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT salary_slip_emp_period_unique UNIQUE (employee_id, month, year)
);

-- ------------------------------------------------------------------------------
-- 5. Parties (Clients, Agencies, Vendors, Partners)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.parties (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  contact_person TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  state_code TEXT NOT NULL DEFAULT '',
  gstin TEXT NOT NULL DEFAULT '',
  pan TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'Client' CHECK (type IN ('Client', 'Agency', 'Vendor', 'Partner')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 6. Sites (Belongs to a Party)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sites (
  id TEXT PRIMARY KEY,
  party_id TEXT NOT NULL REFERENCES public.parties(id) ON DELETE CASCADE,
  party_name TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  supervisor TEXT NOT NULL DEFAULT '',
  supervisor_phone TEXT NOT NULL DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sites_party_id ON public.sites (party_id);

-- ------------------------------------------------------------------------------
-- 7. Media Units (Belongs to a Site & Parent Party)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.media_units (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  site_name TEXT NOT NULL DEFAULT '',
  party_id TEXT NOT NULL REFERENCES public.parties(id) ON DELETE CASCADE,
  party_name TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'Unipole' CHECK (type IN ('Hoarding', 'Digital LED', 'Unipole', 'Gantry', 'Transit', 'Kiosk', 'Display Board', 'Wall Wrap')),
  dimensions TEXT NOT NULL DEFAULT '',
  facing TEXT NOT NULL DEFAULT '',
  illumination TEXT NOT NULL DEFAULT 'Backlit' CHECK (illumination IN ('Frontlit', 'Backlit', 'Digital / LED', 'Non-lit')),
  monthly_rental_rate NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Occupied' CHECK (status IN ('Occupied', 'Available', 'Maintenance')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_site_id ON public.media_units (site_id);

-- ------------------------------------------------------------------------------
-- 8. Multi-Party Allocations on Media Units (Opening Qty & Current Stock)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.media_party_assignments (
  id TEXT PRIMARY KEY,
  media_id TEXT NOT NULL REFERENCES public.media_units(id) ON DELETE CASCADE,
  party_id TEXT NOT NULL,
  party_name TEXT NOT NULL,
  party_gstin TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'Advertiser' CHECK (role IN ('Advertiser', 'Agency', 'Sub-Vendor', 'Co-Owner')),
  unit TEXT NOT NULL DEFAULT 'Units',
  opening_quantity NUMERIC(12, 2) NOT NULL DEFAULT 0,
  current_stock NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_billed NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_paid NUMERIC(14, 2) NOT NULL DEFAULT 0,
  outstanding_balance NUMERIC(14, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mpa_media_id ON public.media_party_assignments (media_id);

-- ------------------------------------------------------------------------------
-- 9. Stock Transactions (Inward, Outward, Adjustment per Assignment)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stock_transactions (
  id TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES public.media_party_assignments(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Inward', 'Outward', 'Adjustment')),
  quantity NUMERIC(12, 2) NOT NULL DEFAULT 0,
  reference_no TEXT NOT NULL DEFAULT '',
  vehicle_no TEXT DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  balance_after NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stock_tx_assignment_id ON public.stock_transactions (assignment_id);

-- ------------------------------------------------------------------------------
-- 10. Billing Transactions (Invoices, Payments, Credits, Debits per Assignment)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.billing_transactions (
  id TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES public.media_party_assignments(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Invoice', 'Payment', 'Credit', 'Debit')),
  amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  reference_no TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  balance_after NUMERIC(14, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_billing_tx_assignment_id ON public.billing_transactions (assignment_id);

-- ------------------------------------------------------------------------------
-- 11. GST Tax Invoices
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invoices (
  id TEXT PRIMARY KEY,
  invoice_no TEXT NOT NULL,
  invoice_date TEXT NOT NULL,
  due_date TEXT NOT NULL,
  po_number TEXT DEFAULT '',
  party_id TEXT NOT NULL DEFAULT '',
  party_name TEXT NOT NULL,
  party_address TEXT NOT NULL DEFAULT '',
  party_city TEXT NOT NULL DEFAULT '',
  party_state TEXT NOT NULL DEFAULT '',
  party_gstin TEXT NOT NULL DEFAULT '',
  party_pan TEXT DEFAULT '',
  place_of_supply TEXT NOT NULL DEFAULT '',
  is_interstate BOOLEAN NOT NULL DEFAULT FALSE,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  sub_total NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_cgst NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_sgst NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_igst NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_tax NUMERIC(14, 2) NOT NULL DEFAULT 0,
  round_off NUMERIC(10, 2) NOT NULL DEFAULT 0,
  grand_total NUMERIC(14, 2) NOT NULL DEFAULT 0,
  amount_in_words TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Sent' CHECK (status IN ('Draft', 'Sent', 'Paid', 'Cancelled')),
  payment_received NUMERIC(14, 2) NOT NULL DEFAULT 0,
  balance_due NUMERIC(14, 2) NOT NULL DEFAULT 0,
  associated_site_id TEXT DEFAULT '',
  associated_media_id TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoices_date ON public.invoices (invoice_date DESC);

-- ==============================================================================
-- Row Level Security (RLS) Policies
-- Requires authenticated Supabase user session so private financial records
-- are never exposed publicly.
-- ==============================================================================
ALTER TABLE public.company_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary_slip_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_party_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
  tables TEXT[] := ARRAY[
    'company_profiles',
    'employees',
    'attendance_records',
    'salary_slip_records',
    'parties',
    'sites',
    'media_units',
    'media_party_assignments',
    'stock_transactions',
    'billing_transactions',
    'invoices'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Authenticated users full access" ON public.%I', tbl);
    EXECUTE format(
      'CREATE POLICY "Authenticated users full access" ON public.%I
       FOR ALL
       TO authenticated
       USING (true)
       WITH CHECK (true)',
      tbl
    );
  END LOOP;
END $$;
