-- ============================================================
-- AURORACRM - REMOVE FIXED/SAMPLE CONTACTS
-- Run this ONCE in the Supabase SQL Editor.
--
-- Clears out all seeded sample contacts (and their dependent
-- leads / deals) so the CRM starts empty and every contact
-- comes from the customer inquiry form (/inquiry).
--
-- Also enforces a unique email on contacts so repeat
-- submissions of the inquiry form update the same contact
-- instead of creating duplicates.
-- ============================================================

-- 1. Delete the seeded rows.
--    leads and deals reference contacts, so delete children
--    first (or rely on the existing CASCADE rules).
DELETE FROM public.deals
WHERE lead_id IN (SELECT id FROM public.leads);

DELETE FROM public.leads;

DELETE FROM public.contacts;

-- 2. Unique email constraint (needed by the inquiry form's
--    "upsert on email" behavior).
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'contacts_email_unique'
    ) THEN
        ALTER TABLE public.contacts
            ADD CONSTRAINT contacts_email_unique UNIQUE (email);
    END IF;
END $$;

-- Clean up any duplicate emails BEFORE the case-insensitive unique
-- index, otherwise the index creation would fail on legacy data.
DELETE FROM public.contacts a
USING public.contacts b
WHERE a.id > b.id
  AND lower(a.email) = lower(b.email);

-- Case-insensitive unique index so Jane@x.com and jane@x.com
-- resolve to the same contact.
CREATE UNIQUE INDEX IF NOT EXISTS contacts_email_unique_ci
    ON public.contacts (lower(email));

-- Reload the schema cache so PostgREST picks everything up.
NOTIFY pgrst, 'reload schema';

-- ============================================================
-- VERIFY — should return zero rows everywhere:
--   SELECT count(*) FROM public.contacts;
--   SELECT count(*) FROM public.leads;
--   SELECT count(*) FROM public.deals;
-- ============================================================
