/*
# Enable RLS and tenant-isolation policies on SilverLink Org tables

1. Plain-English explanation
   Locks every new organisation table so staff only ever see their own organisation's
   data. Administrators get more permissions than volunteers. Platform administrators
   (rows in `platform_admins`, writable only server-side) can see everything.

2. Security changes
   - RLS enabled on organisations, platform_admins, organisation_staff,
     sponsored_members, invitations, subscription_entitlements.
   - Staff-scoped SELECT on all six tables.
   - Any authenticated user can submit an organisation registration (INSERT) but
     approval_status is forced to 'pending' via a WITH CHECK.
   - Only organisation administrators can insert invitations or revoke them.
   - organisation_staff writes are server-only (WITH CHECK false / USING false) so the
     staff list cannot be edited from the browser to escalate roles.
   - platform_admins has no client write path at all; grants only SELECT to authenticated.

3. Important notes
   - The platform admin check is `EXISTS (SELECT 1 FROM platform_admins WHERE user_id = auth.uid())`
     which is safe inside RLS because platform_admins itself is locked to read-your-own-row.
*/

ALTER TABLE public.organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisation_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsored_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_entitlements ENABLE ROW LEVEL SECURITY;

-- organisations ---------------------------------------------------------------

DROP POLICY IF EXISTS "staff read own organisation" ON public.organisations;
CREATE POLICY "staff read own organisation"
ON public.organisations FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.organisation_staff s
    WHERE s.organisation_id = organisations.id AND s.user_id = auth.uid()
  )
  OR EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "anyone submits organisation request" ON public.organisations;
CREATE POLICY "anyone submits organisation request"
ON public.organisations FOR INSERT
TO authenticated
WITH CHECK (approval_status = 'pending' AND administrator_id = auth.uid());

DROP POLICY IF EXISTS "admin updates own organisation" ON public.organisations;
CREATE POLICY "admin updates own organisation"
ON public.organisations FOR UPDATE
TO authenticated
USING (
  administrator_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.organisation_staff s
    WHERE s.organisation_id = organisations.id
      AND s.user_id = auth.uid()
      AND s.role = 'administrator'
  )
)
WITH CHECK (
  administrator_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.organisation_staff s
    WHERE s.organisation_id = organisations.id
      AND s.user_id = auth.uid()
      AND s.role = 'administrator'
  )
);

-- platform_admins -------------------------------------------------------------

DROP POLICY IF EXISTS "admins read own admin row" ON public.platform_admins;
CREATE POLICY "admins read own admin row"
ON public.platform_admins FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- organisation_staff ----------------------------------------------------------

DROP POLICY IF EXISTS "staff read own org staff" ON public.organisation_staff;
CREATE POLICY "staff read own org staff"
ON public.organisation_staff FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.organisation_staff me
    WHERE me.organisation_id = organisation_staff.organisation_id AND me.user_id = auth.uid()
  )
  OR EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "no client staff inserts" ON public.organisation_staff;
CREATE POLICY "no client staff inserts"
ON public.organisation_staff FOR INSERT
TO authenticated
WITH CHECK (false);

DROP POLICY IF EXISTS "no client staff updates" ON public.organisation_staff;
CREATE POLICY "no client staff updates"
ON public.organisation_staff FOR UPDATE
TO authenticated
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "no client staff deletes" ON public.organisation_staff;
CREATE POLICY "no client staff deletes"
ON public.organisation_staff FOR DELETE
TO authenticated
USING (false);

-- sponsored_members -----------------------------------------------------------

DROP POLICY IF EXISTS "staff read own members" ON public.sponsored_members;
CREATE POLICY "staff read own members"
ON public.sponsored_members FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.organisation_staff s
    WHERE s.organisation_id = sponsored_members.organisation_id AND s.user_id = auth.uid()
  )
  OR EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid())
);

-- invitations ------------------------------------------------------------------

DROP POLICY IF EXISTS "staff read own invitations" ON public.invitations;
CREATE POLICY "staff read own invitations"
ON public.invitations FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.organisation_staff s
    WHERE s.organisation_id = invitations.organisation_id AND s.user_id = auth.uid()
  )
  OR EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "admin creates own invitations" ON public.invitations;
CREATE POLICY "admin creates own invitations"
ON public.invitations FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.organisation_staff s
    WHERE s.organisation_id = invitations.organisation_id
      AND s.user_id = auth.uid()
      AND s.role = 'administrator'
  )
);

DROP POLICY IF EXISTS "admin revokes own invitations" ON public.invitations;
CREATE POLICY "admin revokes own invitations"
ON public.invitations FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.organisation_staff s
    WHERE s.organisation_id = invitations.organisation_id
      AND s.user_id = auth.uid()
      AND s.role = 'administrator'
  )
)
WITH CHECK (
  status = 'revoked'
  AND EXISTS (
    SELECT 1 FROM public.organisation_staff s
    WHERE s.organisation_id = invitations.organisation_id
      AND s.user_id = auth.uid()
      AND s.role = 'administrator'
  )
);

-- subscription_entitlements ----------------------------------------------------

DROP POLICY IF EXISTS "staff read own entitlements" ON public.subscription_entitlements;
CREATE POLICY "staff read own entitlements"
ON public.subscription_entitlements FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.organisation_staff s
    WHERE s.organisation_id = subscription_entitlements.organisation_id AND s.user_id = auth.uid()
  )
  OR EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid())
);
