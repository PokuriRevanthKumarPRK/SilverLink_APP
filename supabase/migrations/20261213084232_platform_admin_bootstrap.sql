/*
# Platform administrator bootstrap helper

1. Plain-English explanation
   Allows the project owner to become the SilverLink Platform Administrator through a
   one-time, server-side setup keyed by an environment variable, without exposing a
   hardcoded password or a user-editable role field.

2. New Functions
   - `claim_platform_admin_role(p_setup_token text)`
     SECURITY DEFINER. If `p_setup_token` matches the value stored in the
     `platform_admin_setup` table (which the server writes from the
     SILVERLINK_ADMIN_SETUP_TOKEN environment variable), and the caller has not
     already claimed the role, and nobody has claimed it before, the caller's user id
     is inserted into `platform_admins`.

3. Security
   - EXECUTE revoked from PUBLIC and anon; granted to authenticated only.
   - The token comparison is done inside the database, so the token never appears in a
     query result or log.
   - Only the first claim succeeds; the row in platform_admin_setup flips to claimed.
*/

CREATE TABLE IF NOT EXISTS public.platform_admin_setup (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  setup_token_hash text NOT NULL,
  claimed boolean NOT NULL DEFAULT false,
  claimed_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.platform_admin_setup ENABLE ROW LEVEL SECURITY;
-- No policies: only the service role touches this table.

GRANT EXECUTE ON FUNCTION public.redeem_invitation(text, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.claim_platform_admin_role(p_setup_token text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row record;
BEGIN
  SELECT * INTO v_row FROM public.platform_admin_setup WHERE id = 1;
  IF NOT FOUND THEN
    RETURN 'setup_not_initialised';
  END IF;
  IF v_row.claimed THEN
    RETURN 'already_claimed';
  END IF;
  IF crypt(p_setup_token, v_row.setup_token_hash) <> v_row.setup_token_hash THEN
    RETURN 'invalid_token';
  END IF;

  INSERT INTO public.platform_admins (user_id)
  VALUES (auth.uid())
  ON CONFLICT (user_id) DO NOTHING;

  UPDATE public.platform_admin_setup
  SET claimed = true, claimed_by = auth.uid()
  WHERE id = 1;

  RETURN 'ok';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_platform_admin_role(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_platform_admin_role(text) TO authenticated;
