/*
# Create SilverLink Org tables (part 1: tables and indexes)

1. Plain-English explanation
   Adds the organisation (B2B2C) domain: Active Ageing Centres subscribe to
   SilverLink Org, their staff manage sponsored senior members, and seniors register
   through organisation-linked invitation codes in the Customer app.

2. New Tables
   - `organisations`                One row per AAC, with approval + subscription status.
   - `platform_admins`              Marks an auth user as a SilverLink Platform Administrator.
   - `organisation_staff`           Maps an auth user to an organisation with a role
                                    ('administrator' or 'volunteer').
   - `sponsored_members`            Links a senior (Customer profile) to its sponsoring
                                    organisation, with onboarding status.
   - `invitations`                  Organisation-linked invitation codes with expiry,
                                    usage limit and usage count.
   - `subscription_entitlements`    One active entitlement per organisation, with plan,
                                    status, capacity and a demonstration flag.

3. Security
   - RLS enabled on every table in the follow-up policy migration.
   - `service_role` gets full grants because the Next.js server uses the service-role key
     for privileged operations (approval, capacity enforcement, analytics).

4. Important notes
   - `organisations.org_code` is a stable human-readable id like 'AAC-001'.
   - One active subscription entitlement per organisation via a partial unique index.
   - `invitations.invitation_code` is globally unique.
*/

CREATE TABLE IF NOT EXISTS public.organisations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_code text NOT NULL UNIQUE,
  name text NOT NULL,
  address text NOT NULL,
  contact_email text NOT NULL,
  contact_phone text,
  administrator_id uuid REFERENCES auth.users(id),
  approval_status text NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.platform_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  granted_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.organisation_staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'volunteer'
    CHECK (role IN ('administrator', 'volunteer')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organisation_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.sponsored_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  customer_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  registration_date timestamptz NOT NULL DEFAULT now(),
  onboarding_status text NOT NULL DEFAULT 'registered'
    CHECK (onboarding_status IN ('registered', 'onboarded', 'withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_user_id)
);

CREATE TABLE IF NOT EXISTS public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  invitation_code text NOT NULL UNIQUE,
  expiry_date timestamptz NOT NULL,
  usage_limit integer NOT NULL DEFAULT 1 CHECK (usage_limit > 0),
  usage_count integer NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'revoked', 'exhausted')),
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subscription_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  plan text NOT NULL
    CHECK (plan IN ('starter', 'growth', 'enterprise')),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'expired', 'suspended', 'cancelled')),
  member_capacity integer NOT NULL CHECK (member_capacity > 0),
  start_date timestamptz NOT NULL DEFAULT now(),
  renewal_date timestamptz NOT NULL,
  assigned_by_admin boolean NOT NULL DEFAULT true,
  is_demonstration boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- One active entitlement per organisation at any moment.
CREATE UNIQUE INDEX IF NOT EXISTS one_active_entitlement_per_org
ON public.subscription_entitlements (organisation_id)
WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_org_staff_user ON public.organisation_staff (user_id);
CREATE INDEX IF NOT EXISTS idx_sponsored_members_org ON public.sponsored_members (organisation_id);
CREATE INDEX IF NOT EXISTS idx_invitations_org ON public.invitations (organisation_id);
CREATE INDEX IF NOT EXISTS idx_entitlements_org ON public.subscription_entitlements (organisation_id);

GRANT SELECT, INSERT, UPDATE ON public.organisations TO authenticated;
GRANT SELECT ON public.platform_admins TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organisation_staff TO authenticated;
GRANT SELECT ON public.sponsored_members TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.invitations TO authenticated;
GRANT SELECT ON public.subscription_entitlements TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
