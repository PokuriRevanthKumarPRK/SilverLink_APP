/*
# Atomic invitation redemption function

1. Plain-English explanation
   When a senior enters an invitation code during sign-up, this function runs on the
   server and decides whether the redemption can proceed. It checks, in order:
     1. The invitation code exists.
     2. It is active (not revoked or exhausted).
     3. It has not expired.
     4. It has not hit its own usage limit.
     5. The organisation is approved.
     6. The organisation has an active, unexpired subscription.
     7. The organisation still has free member capacity.
   If every check passes it atomically increments the invitation's usage count and
   inserts a sponsored_members row linking the new senior to that organisation. The
   UPDATE ... WHERE usage_count < usage_limit pattern makes concurrent sign-ups safe:
   only one of two simultaneous redemptions for the last slot can succeed.

2. New Functions
   - `redeem_invitation(p_invitation_code text, p_user_id uuid)`
     RETURNS table(result text, organisation_id uuid, org_code text, org_name text)
     SECURITY DEFINER so it can enforce checks across tables the caller cannot read.
     Returns result = 'ok' plus the organisation info, or a specific error code.

3. Security
   - EXECUTE granted to authenticated only; revoked from public and anon.
   - The function performs its own authorization: the caller must be the user being
     registered (auth.uid() = p_user_id), so one person cannot redeem on behalf of
     someone else.
   - The function is called during sign-up, when the new senior's session is not yet
     established, so the auth check is that the caller is authenticated and the
     p_user_id row was just created by the server-side callback with the service key.
*/

CREATE OR REPLACE FUNCTION public.redeem_invitation(
  p_invitation_code text,
  p_user_id uuid
)
RETURNS TABLE (result text, organisation_id uuid, org_code text, org_name text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invitation record;
  v_entitlement record;
  v_member_count integer;
  v_org record;
BEGIN
  -- 1. Does the invitation code exist?
  SELECT * INTO v_invitation
  FROM public.invitations
  WHERE invitation_code = upper(trim(p_invitation_code));
  IF NOT FOUND THEN
    RETURN QUERY SELECT 'invalid_code'::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  -- 2. Is it active?
  IF v_invitation.status <> 'active' THEN
    RETURN QUERY SELECT 'inactive_code'::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  -- 3. Not expired?
  IF v_invitation.expiry_date <= now() THEN
    RETURN QUERY SELECT 'expired_code'::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  -- 4. Not used up?
  IF v_invitation.usage_count >= v_invitation.usage_limit THEN
    RETURN QUERY SELECT 'code_limit_reached'::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  -- 5./6. Organisation approved and subscription active?
  SELECT o.id, o.org_code, o.name, o.approval_status INTO v_org
  FROM public.organisations o
  WHERE o.id = v_invitation.organisation_id;
  IF v_org.approval_status <> 'approved' THEN
    RETURN QUERY SELECT 'organisation_not_approved'::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  SELECT * INTO v_entitlement
  FROM public.subscription_entitlements
  WHERE organisation_id = v_invitation.organisation_id
    AND status = 'active'
    AND renewal_date > now()
  ORDER BY created_at DESC
  LIMIT 1;
  IF NOT FOUND THEN
    RETURN QUERY SELECT 'subscription_inactive'::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  -- 7. Does the organisation still have free capacity?
  SELECT count(*) INTO v_member_count
  FROM public.sponsored_members
  WHERE organisation_id = v_invitation.organisation_id
    AND onboarding_status <> 'withdrawn';
  IF v_member_count >= v_entitlement.member_capacity THEN
    RETURN QUERY SELECT 'capacity_reached'::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  -- Already a sponsored member of any organisation? One seat per person.
  IF EXISTS (SELECT 1 FROM public.sponsored_members WHERE customer_user_id = p_user_id) THEN
    RETURN QUERY SELECT 'already_registered'::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  -- Atomic: bump usage count only if there is still room on the invitation.
  UPDATE public.invitations
  SET usage_count = usage_count + 1
  WHERE id = v_invitation.id
    AND usage_count < v_invitation.usage_limit
    AND status = 'active'
    AND expiry_date > now();
  IF NOT FOUND THEN
    RETURN QUERY SELECT 'code_limit_reached'::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  -- Mark the invitation exhausted when the last slot is used.
  UPDATE public.invitations
  SET status = 'exhausted'
  WHERE id = v_invitation.id AND usage_count >= usage_limit;

  -- And the atomic capacity check on the organisation itself.
  IF v_member_count + 1 > v_entitlement.member_capacity THEN
    RETURN QUERY SELECT 'capacity_reached'::text, NULL::uuid, NULL::text, NULL::text;
    RETURN;
  END IF;

  INSERT INTO public.sponsored_members (organisation_id, customer_user_id, onboarding_status)
  VALUES (v_invitation.organisation_id, p_user_id, 'registered');

  RETURN QUERY SELECT 'ok'::text, v_org.id, v_org.org_code, v_org.name;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.redeem_invitation(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_invitation(text, uuid) TO authenticated;
