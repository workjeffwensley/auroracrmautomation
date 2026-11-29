-- ============================================================
-- AURORACRM - COMPLETE DATABASE SETUP (ALL PAGES)
-- Run this ONCE in the Supabase SQL Editor.
-- Safe to re-run: everything is idempotent.
-- Covers: profiles/contacts/leads/deals + Email Center + AI Support
-- ============================================================

-- ============================================================
-- PART 1 — CORE CRM TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    role TEXT DEFAULT 'sales'
);

CREATE TABLE IF NOT EXISTS public.contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    company_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_id UUID REFERENCES public.contacts(id) ON DELETE CASCADE,
    source TEXT,
    status TEXT NOT NULL DEFAULT 'new'
        CHECK (status IN ('new','contacted','qualified','proposal_sent','negotiation','converted','lost')),
    score INT NOT NULL DEFAULT 0,
    score_summary TEXT,
    assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.deals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    stage TEXT NOT NULL DEFAULT 'prospecting'
        CHECK (stage IN ('prospecting','qualification','proposal','negotiation','won','lost')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- PART 2 — EMAIL CENTER TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS public.email_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.email_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
    to_email TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'sent'
        CHECK (status IN ('sent', 'queued', 'failed', 'opened')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.follow_ups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
    subject TEXT NOT NULL,
    due_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'sent', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- PART 3 — AI SUPPORT TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS public.conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
    channel TEXT NOT NULL DEFAULT 'chat',
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'escalated', 'closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('customer', 'ai', 'agent')),
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.support_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
    conversation_id UUID REFERENCES public.conversations(id) ON DELETE SET NULL,
    subject TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    priority TEXT NOT NULL DEFAULT 'medium'
        CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    status TEXT NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'escalated', 'resolved')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- PART 4 — ROW LEVEL SECURITY + POLICIES
-- Same open pattern as the original fix script.
-- ============================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "full access profiles" ON public.profiles;
CREATE POLICY "full access profiles"
    ON public.profiles FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon read profiles" ON public.profiles;
CREATE POLICY "anon read profiles"
    ON public.profiles FOR SELECT TO anon USING (true);

-- Helper to create both policies for a table
DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'contacts', 'leads', 'deals', 'email_templates', 'email_logs',
        'follow_ups', 'conversations', 'messages', 'support_tickets'
    ] LOOP
        EXECUTE format('DROP POLICY IF EXISTS "full access %I" ON public.%I', t, t);
        EXECUTE format(
            'CREATE POLICY "full access %I" ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true)', t, t);
        EXECUTE format('DROP POLICY IF EXISTS "authenticated full access %I" ON public.%I', t, t);
        EXECUTE format('DROP POLICY IF EXISTS "anon read %I" ON public.%I', t, t);
    END LOOP;
END $$;

-- Reload the schema cache so PostgREST picks up the new policies immediately
NOTIFY pgrst, 'reload schema';

-- ============================================================
-- PART 5 — GRANTS
-- ============================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.profiles TO anon, authenticated;
GRANT ALL ON public.contacts TO anon, authenticated;
GRANT ALL ON public.leads TO anon, authenticated;
GRANT ALL ON public.deals TO anon, authenticated;
GRANT ALL ON public.email_templates TO anon, authenticated;
GRANT ALL ON public.email_logs TO anon, authenticated;
GRANT ALL ON public.follow_ups TO anon, authenticated;
GRANT ALL ON public.conversations TO anon, authenticated;
GRANT ALL ON public.messages TO anon, authenticated;
GRANT ALL ON public.support_tickets TO anon, authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT ALL ON TABLES TO anon, authenticated;

-- ============================================================
-- PART 6 — HELPER VIEW (leads joined with contacts + profiles)
-- ============================================================

CREATE OR REPLACE VIEW public.leads_with_details AS
SELECT
    l.id, l.contact_id, l.source, l.status, l.score, l.score_summary,
    l.assigned_to, l.created_at,
    c.full_name  AS contact_name,
    c.email      AS contact_email,
    c.phone      AS contact_phone,
    c.company_name,
    p.full_name  AS assignee_name
FROM public.leads l
LEFT JOIN public.contacts c ON c.id = l.contact_id
LEFT JOIN public.profiles p ON p.id = l.assigned_to;

GRANT SELECT ON public.leads_with_details TO anon, authenticated;

-- ============================================================
-- PART 7 — INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_messages_conversation
    ON public.messages (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_tickets_status
    ON public.support_tickets (status, priority);
CREATE INDEX IF NOT EXISTS idx_deals_stage ON public.deals (stage);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads (status);

-- ============================================================
-- PART 8 — SAMPLE DATA (only inserted when tables are empty)
-- ============================================================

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

INSERT INTO public.email_templates (name, subject, body)
SELECT * FROM (VALUES
    ('Intro outreach', 'Great to meet you, {{first_name}}!',
     'Hi {{first_name}}, I wanted to reach out about how we can help {{company}} grow. Would you be open to a quick call this week?'),
    ('Proposal follow-up', 'Following up on our proposal',
     'Hi {{first_name}}, just checking in on the proposal we sent over. Happy to answer any questions — is there anything else you need from us?'),
    ('Thank you / closed won', 'Welcome aboard, {{first_name}}!',
     'Hi {{first_name}}, thank you for choosing us! We''re excited to work with {{company}}. Your onboarding starts next week.')
) AS seed(name, subject, body)
WHERE NOT EXISTS (SELECT 1 FROM public.email_templates LIMIT 1);

INSERT INTO public.support_tickets (contact_id, subject, description, priority, status)
SELECT
    c.id, t.subject, t.description, t.priority, t.status
FROM (VALUES
    ('Login not working', 'Customer cannot sign in after password reset.', 'high', 'open'),
    ('Billing question', 'Asks about the difference between Pro and Enterprise invoices.', 'medium', 'open'),
    ('API rate limit complaints', 'Hitting rate limits during peak hours.', 'urgent', 'escalated'),
    ('Feature request: dark mode', 'Wants dark mode in the reporting dashboard.', 'low', 'open'),
    ('Data export stuck', 'CSV export has been pending for 2 hours.', 'high', 'resolved')
) AS t(subject, description, priority, status)
CROSS JOIN (SELECT id FROM public.contacts ORDER BY created_at LIMIT 1) c
WHERE NOT EXISTS (SELECT 1 FROM public.support_tickets LIMIT 1);

-- ============================================================
-- PART 9 — VERIFY
-- Run these to confirm everything works:
--   SELECT * FROM public.contacts LIMIT 5;
--   SELECT * FROM public.leads_with_details LIMIT 5;
--   SELECT * FROM public.deals LIMIT 5;
--   SELECT * FROM public.email_templates LIMIT 5;
--   SELECT * FROM public.support_tickets LIMIT 5;
-- ============================================================
-- END OF COMPLETE SETUP
-- ============================================================
