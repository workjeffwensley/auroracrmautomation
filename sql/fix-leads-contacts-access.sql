-- ==========================================
-- AURORACRM - FIXES FOR LEADS & CONTACTS PAGES
-- Run this in the Supabase SQL Editor.
-- Safe to re-run: everything is idempotent.
-- ==========================================

-- ==========================================
-- 1. ROW LEVEL SECURITY POLICIES
-- RLS is enabled on these tables but has NO policies,
-- so every query returns 0 rows ("can't access the page").
-- These policies allow signed-in users full access.
-- ==========================================

DROP POLICY IF EXISTS "authenticated full access profiles" ON public.profiles;
CREATE POLICY "authenticated full access profiles"
    ON public.profiles
    FOR ALL TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated read profiles" ON public.profiles;
CREATE POLICY "authenticated read profiles"
    ON public.profiles
    FOR SELECT TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "authenticated full access contacts" ON public.contacts;
CREATE POLICY "authenticated full access contacts"
    ON public.contacts
    FOR ALL TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "anon read contacts" ON public.contacts;
CREATE POLICY "anon read contacts"
    ON public.contacts
    FOR SELECT TO anon
    USING (true);

DROP POLICY IF EXISTS "authenticated full access leads" ON public.leads;
CREATE POLICY "authenticated full access leads"
    ON public.leads
    FOR ALL TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "anon read leads" ON public.leads;
CREATE POLICY "anon read leads"
    ON public.leads
    FOR SELECT TO anon
    USING (true);

DROP POLICY IF EXISTS "authenticated full access deals" ON public.deals;
CREATE POLICY "authenticated full access deals"
    ON public.deals
    FOR ALL TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "anon read deals" ON public.deals;
CREATE POLICY "anon read deals"
    ON public.deals
    FOR SELECT TO anon
    USING (true);

-- ==========================================
-- 2. REQUIRED COLUMNS MISSING FROM MILESTONE 1
-- ==========================================

-- Leads: the AI scorer stores its rationale here (nullable, optional)
ALTER TABLE public.leads
    ADD COLUMN IF NOT EXISTS score_summary TEXT;

-- ==========================================
-- 3. HELPER VIEW: leads joined with contacts + profiles
-- Makes the join the app relies on explicit and debuggable.
-- ==========================================

CREATE OR REPLACE VIEW public.leads_with_details AS
SELECT
    l.id,
    l.contact_id,
    l.source,
    l.status,
    l.score,
    l.score_summary,
    l.assigned_to,
    l.created_at,
    c.full_name  AS contact_name,
    c.email      AS contact_email,
    c.phone      AS contact_phone,
    c.company_name,
    p.full_name  AS assignee_name
FROM public.leads l
LEFT JOIN public.contacts c ON c.id = l.contact_id
LEFT JOIN public.profiles p ON p.id = l.assigned_to;

-- ==========================================
-- 4. SEED SAMPLE DATA (only if tables are empty)
-- So the pages render something before real data exists.
-- ==========================================

INSERT INTO public.contacts (full_name, email, phone, company_name)
SELECT * FROM (VALUES
    ('Ava Thompson',  'ava@northwind.io',   '+1 555 0101', 'Northwind Traders'),
    ('Liam Chen',     'liam@apexlabs.dev',  '+1 555 0102', 'Apex Labs'),
    ('Maya Patel',    'maya@brightco.com',  '+1 555 0103', 'Bright & Co'),
    ('Noah Williams', 'noah@stellar.ai',    '+1 555 0104', 'Stellar AI'),
    ('Sofia Rossi',   'sofia@vertexsoft.it','+1 555 0105', 'Vertex Soft')
) AS seed(full_name, email, phone, company_name)
WHERE NOT EXISTS (SELECT 1 FROM public.contacts LIMIT 1);

INSERT INTO public.leads (contact_id, source, status, score, score_summary)
SELECT
    c.id,
    (ARRAY['website','referral','cold outreach','event','partner'])[1 + (row_number() OVER (ORDER BY c.created_at)) % 5],
    (ARRAY['new','contacted','qualified','proposal_sent','negotiation'])[1 + (row_number() OVER (ORDER BY c.created_at)) % 5],
    (ARRAY[35, 58, 72, 81, 44])[1 + (row_number() OVER (ORDER BY c.created_at)) % 5],
    'Sample seed score'
FROM public.contacts c
WHERE NOT EXISTS (SELECT 1 FROM public.leads LIMIT 1);

INSERT INTO public.deals (lead_id, title, amount, stage)
SELECT
    l.id,
    'Sample deal — ' || c.full_name,
    (ARRAY[4500.00, 12000.00, 8200.50, 3000.00, 25000.00])[1 + (row_number() OVER (ORDER BY l.created_at)) % 5],
    (ARRAY['prospecting','qualification','proposal','won','negotiation'])[1 + (row_number() OVER (ORDER BY l.created_at)) % 5]
FROM public.leads l
JOIN public.contacts c ON c.id = l.contact_id
WHERE NOT EXISTS (SELECT 1 FROM public.deals LIMIT 1);

-- ==========================================
-- 5. VERIFY — run these to confirm access works
-- ==========================================

-- Should list contacts:
-- SELECT * FROM public.contacts LIMIT 5;

-- Should list leads with contact names:
-- SELECT * FROM public.leads_with_details LIMIT 5;

-- ==========================================
-- END OF FIXES
-- ==========================================

-- ==========================================
-- 6. TABLE GRANTS (fixes "permission denied for table leads/contacts")
-- "permission denied" (not "0 rows") means the anon role lost its GRANTs.
-- Re-grant full privileges on all CRM tables to anon + authenticated.
-- ==========================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.profiles TO anon, authenticated;
GRANT ALL ON public.contacts TO anon, authenticated;
GRANT ALL ON public.leads TO anon, authenticated;
GRANT ALL ON public.deals TO anon, authenticated;
GRANT SELECT ON public.leads_with_details TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT ALL ON TABLES TO anon, authenticated;
