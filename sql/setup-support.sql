-- ==========================================
-- AURORACRM - AI SUPPORT TABLES
-- Run this in the Supabase SQL Editor.
-- Safe to re-run: everything is idempotent.
-- ==========================================

-- 1. Support tickets
CREATE TABLE IF NOT EXISTS public.support_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
    conversation_id UUID,
    subject TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    priority TEXT NOT NULL DEFAULT 'medium'
        CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    status TEXT NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'escalated', 'resolved')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Customer conversations (AI chatbot sessions)
CREATE TABLE IF NOT EXISTS public.conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
    channel TEXT NOT NULL DEFAULT 'chat',
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'escalated', 'closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Messages inside conversations
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('customer', 'ai', 'agent')),
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Backfill conversation_id on tickets (safe re-run)
ALTER TABLE public.support_tickets
    DROP CONSTRAINT IF EXISTS support_tickets_conversation_id_fkey;
ALTER TABLE public.support_tickets
    ADD CONSTRAINT support_tickets_conversation_id_fkey
    FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE SET NULL;

-- 4. RLS policies (same open pattern as other tables)
DROP POLICY IF EXISTS "authenticated full access support_tickets" ON public.support_tickets;
CREATE POLICY "authenticated full access support_tickets"
    ON public.support_tickets FOR ALL TO authenticated
    USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon read support_tickets" ON public.support_tickets;
CREATE POLICY "anon read support_tickets"
    ON public.support_tickets FOR SELECT TO anon
    USING (true);

DROP POLICY IF EXISTS "authenticated full access conversations" ON public.conversations;
CREATE POLICY "authenticated full access conversations"
    ON public.conversations FOR ALL TO authenticated
    USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon read conversations" ON public.conversations;
CREATE POLICY "anon read conversations"
    ON public.conversations FOR SELECT TO anon
    USING (true);

DROP POLICY IF EXISTS "authenticated full access messages" ON public.messages;
CREATE POLICY "authenticated full access messages"
    ON public.messages FOR ALL TO authenticated
    USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon read messages" ON public.messages;
CREATE POLICY "anon read messages"
    ON public.messages FOR SELECT TO anon
    USING (true);

-- 5. Grants
GRANT ALL ON public.support_tickets TO anon, authenticated;
GRANT ALL ON public.conversations TO anon, authenticated;
GRANT ALL ON public.messages TO anon, authenticated;

-- 6. Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_messages_conversation
    ON public.messages (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_tickets_status
    ON public.support_tickets (status, priority);

-- 7. Seed sample tickets (only if empty)
INSERT INTO public.support_tickets (contact_id, subject, description, priority, status)
SELECT
    c.id,
    t.subject,
    t.description,
    t.priority,
    t.status
FROM (VALUES
    ('Login not working', 'Customer cannot sign in after password reset.', 'high', 'open'),
    ('Billing question', 'Asks about the difference between Pro and Enterprise invoices.', 'medium', 'open'),
    ('API rate limit complaints', 'Hitting rate limits during peak hours.', 'urgent', 'escalated'),
    ('Feature request: dark mode', 'Wants dark mode in the reporting dashboard.', 'low', 'open'),
    ('Data export stuck', 'CSV export has been pending for 2 hours.', 'high', 'resolved')
) AS t(subject, description, priority, status)
CROSS JOIN (SELECT id FROM public.contacts ORDER BY created_at LIMIT 1) c
WHERE NOT EXISTS (SELECT 1 FROM public.support_tickets LIMIT 1);

-- ==========================================
-- END OF AI SUPPORT SETUP
-- ==========================================
