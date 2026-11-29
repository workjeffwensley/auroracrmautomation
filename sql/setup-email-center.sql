-- ==========================================
-- AURORACRM - EMAIL CENTER TABLES
-- Run this in the Supabase SQL Editor.
-- Safe to re-run: everything is idempotent.
-- ==========================================

-- 1. Email templates
CREATE TABLE IF NOT EXISTS public.email_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Email delivery logs (also acts as customer email history)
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

-- 3. Automated follow-ups
CREATE TABLE IF NOT EXISTS public.follow_ups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
    subject TEXT NOT NULL,
    due_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'sent', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. RLS policies (same open pattern as leads/contacts/deals)
DROP POLICY IF EXISTS "authenticated full access email_templates" ON public.email_templates;
CREATE POLICY "authenticated full access email_templates"
    ON public.email_templates FOR ALL TO authenticated
    USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon read email_templates" ON public.email_templates;
CREATE POLICY "anon read email_templates"
    ON public.email_templates FOR SELECT TO anon
    USING (true);

DROP POLICY IF EXISTS "authenticated full access email_logs" ON public.email_logs;
CREATE POLICY "authenticated full access email_logs"
    ON public.email_logs FOR ALL TO authenticated
    USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon read email_logs" ON public.email_logs;
CREATE POLICY "anon read email_logs"
    ON public.email_logs FOR SELECT TO anon
    USING (true);

DROP POLICY IF EXISTS "authenticated full access follow_ups" ON public.follow_ups;
CREATE POLICY "authenticated full access follow_ups"
    ON public.follow_ups FOR ALL TO authenticated
    USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon read follow_ups" ON public.follow_ups;
CREATE POLICY "anon read follow_ups"
    ON public.follow_ups FOR SELECT TO anon
    USING (true);

-- 5. Grants
GRANT ALL ON public.email_templates TO anon, authenticated;
GRANT ALL ON public.email_logs TO anon, authenticated;
GRANT ALL ON public.follow_ups TO anon, authenticated;

-- 6. Seed sample templates (only if empty)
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

-- ==========================================
-- END OF EMAIL CENTER SETUP
-- ==========================================
