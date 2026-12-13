/*
# Tighten grants on the platform admin setup table

1. Plain-English explanation
   The `platform_admin_setup` table stores the hashed administrator setup token. It must
   only be reachable by trusted server-side code, never by browser sessions.

2. Security changes
   - Revokes table and sequence privileges from `anon` and `authenticated`.
   - Grants full access to `service_role` only.
*/

REVOKE ALL ON public.platform_admin_setup FROM anon, authenticated;
GRANT ALL ON public.platform_admin_setup TO service_role;
