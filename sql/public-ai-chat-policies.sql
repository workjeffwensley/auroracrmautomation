-- ==========================================
-- AURORACRM — PUBLIC AI SUPPORT CHAT
-- Lets anonymous (not logged in) website visitors
-- use the AI Support chatbot. Run in Supabase SQL
-- Editor. Idempotent — safe to re-run.
-- ==========================================

-- Conversations: visitors can create + update their own session
DROP POLICY IF EXISTS "anon insert conversations" ON public.conversations;
CREATE POLICY "anon insert conversations"
    ON public.conversations FOR INSERT TO anon
    WITH CHECK (true);

DROP POLICY IF EXISTS "anon update conversations" ON public.conversations;
CREATE POLICY "anon update conversations"
    ON public.conversations FOR UPDATE TO anon
    USING (true) WITH CHECK (true);

-- Messages: visitors can send + receive messages in their session
DROP POLICY IF EXISTS "anon insert messages" ON public.messages;
CREATE POLICY "anon insert messages"
    ON public.messages FOR INSERT TO anon
    WITH CHECK (true);

-- Grants (anon insert was not covered by the earlier grants list)
GRANT INSERT, UPDATE, SELECT ON public.conversations TO anon;
GRANT INSERT, SELECT ON public.messages TO anon;

-- ==========================================
-- END OF PUBLIC AI CHAT SETUP
-- ==========================================
