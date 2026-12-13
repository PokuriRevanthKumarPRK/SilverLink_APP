/*
# Create SilverLink Customer tables

1. Plain-English explanation
   The SilverLink Customer application (senior-facing) reads and writes these tables.
   The database is currently empty, so this migration creates the tables the existing
   code expects. Nothing is modified or dropped; everything here is new.

2. New Tables
   - `profiles`            One row per senior member. The `id` matches the auth user id.
   - `interests`           Catalogue of interests (English/Chinese/Malay/Tamil names).
   - `user_interests`      Links a senior to interests they selected, with a weight.
   - `matches`             Pairwise match proposals between two seniors, with consent state.
   - `blocks`              Safety blocks between two seniors.
   - `reports`             Safety reports filed by a senior about another user.
   - `feedback`            Post-call feedback on a match.
   - `call_sessions`       Video call sessions belonging to a match.

3. Security
   - RLS enabled on every table.
   - Seniors can read and update their own profile row, and manage their own interests,
     blocks, reports and feedback.
   - Seniors can read the profile rows of onboarded, matchable seniors and the match rows
     they participate in, which the matching and messaging screens need.
   - All tables granted to `authenticated` only (the app requires sign-in).

4. Important notes
   - `matches` has a unique constraint on (user_a, user_b) in a canonical order enforced
     via a check that user_a < user_b, so the same pair cannot create duplicate matches.
*/

-- profiles -------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Friend',
  preferred_language text NOT NULL DEFAULT 'en',
  spoken_languages text[] NOT NULL DEFAULT '{en}',
  broad_region text NOT NULL DEFAULT 'prefer_not_to_say',
  avatar_color text NOT NULL DEFAULT '#1F3A68',
  age_verification_status text NOT NULL DEFAULT 'unverified'
    CHECK (age_verification_status IN ('unverified', 'pending', 'verified', 'demo_verified', 'rejected')),
  age_verified_at timestamptz,
  onboarding_completed boolean NOT NULL DEFAULT false,
  available_for_matching boolean NOT NULL DEFAULT true,
  is_demo_account boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "read onboarded or own profile" ON public.profiles;
CREATE POLICY "read onboarded or own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (
  auth.uid() = id
  OR (
    onboarding_completed = true
    AND available_for_matching = true
    AND age_verification_status IN ('verified', 'demo_verified')
  )
);

DROP POLICY IF EXISTS "insert own profile" ON public.profiles;
CREATE POLICY "insert own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update own profile" ON public.profiles;
CREATE POLICY "update own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Trigger to keep updated_at fresh -------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
CREATE TRIGGER profiles_set_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- interests ------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.interests (
  id text PRIMARY KEY,
  name_en text NOT NULL,
  name_zh text NOT NULL,
  name_ms text NOT NULL,
  name_ta text NOT NULL
);

ALTER TABLE public.interests ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.interests TO authenticated;

DROP POLICY IF EXISTS "interests readable by all authenticated" ON public.interests;
CREATE POLICY "interests readable by all authenticated"
ON public.interests FOR SELECT
TO authenticated
USING (true);

-- user_interests -------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.user_interests (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  interest_id text NOT NULL REFERENCES public.interests(id) ON DELETE CASCADE,
  preference_weight integer NOT NULL DEFAULT 3
    CHECK (preference_weight BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, interest_id)
);

ALTER TABLE public.user_interests ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON public.user_interests TO authenticated;

DROP POLICY IF EXISTS "read any user interests" ON public.user_interests;
CREATE POLICY "read any user interests"
ON public.user_interests FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "manage own user interests" ON public.user_interests;
CREATE POLICY "manage own user interests"
ON public.user_interests FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete own user interests" ON public.user_interests;
CREATE POLICY "delete own user interests"
ON public.user_interests FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- matches --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_b uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  consent_a boolean NOT NULL DEFAULT false,
  consent_b boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'proposed'
    CHECK (status IN ('proposed', 'accepted', 'declined', 'ended')),
  compatibility_score numeric(5, 4),
  score_breakdown jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (user_a < user_b),
  UNIQUE (user_a, user_b)
);

ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.matches TO authenticated;

DROP POLICY IF EXISTS "participants read matches" ON public.matches;
CREATE POLICY "participants read matches"
ON public.matches FOR SELECT
TO authenticated
USING (auth.uid() = user_a OR auth.uid() = user_b);

DROP POLICY IF EXISTS "participants propose matches" ON public.matches;
CREATE POLICY "participants propose matches"
ON public.matches FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_a OR auth.uid() = user_b);

DROP POLICY IF EXISTS "participants update matches" ON public.matches;
CREATE POLICY "participants update matches"
ON public.matches FOR UPDATE
TO authenticated
USING (auth.uid() = user_a OR auth.uid() = user_b)
WITH CHECK (auth.uid() = user_a OR auth.uid() = user_b);

-- blocks ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (blocker_id <> blocked_id),
  UNIQUE (blocker_id, blocked_id)
);

ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.blocks TO authenticated;

DROP POLICY IF EXISTS "read own blocks" ON public.blocks;
CREATE POLICY "read own blocks"
ON public.blocks FOR SELECT
TO authenticated
USING (auth.uid() = blocker_id OR auth.uid() = blocked_id);

DROP POLICY IF EXISTS "insert own blocks" ON public.blocks;
CREATE POLICY "insert own blocks"
ON public.blocks FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = blocker_id);

-- reports --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reported_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category text NOT NULL,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.reports TO authenticated;

DROP POLICY IF EXISTS "insert own reports" ON public.reports;
CREATE POLICY "insert own reports"
ON public.reports FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = reporter_id);

-- feedback -------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  match_id uuid NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  feedback_type text NOT NULL CHECK (feedback_type IN ('enjoyed', 'connect_again', 'find_different')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, match_id)
);

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.feedback TO authenticated;

DROP POLICY IF EXISTS "insert own feedback" ON public.feedback;
CREATE POLICY "insert own feedback"
ON public.feedback FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- call_sessions --------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.call_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  call_mode text NOT NULL DEFAULT 'live' CHECK (call_mode IN ('live', 'demo')),
  call_status text NOT NULL DEFAULT 'ongoing' CHECK (call_status IN ('ongoing', 'ended')),
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz
);

ALTER TABLE public.call_sessions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.call_sessions TO authenticated;

DROP POLICY IF EXISTS "participants read call sessions" ON public.call_sessions;
CREATE POLICY "participants read call sessions"
ON public.call_sessions FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.matches m
    WHERE m.id = call_sessions.match_id
      AND (m.user_a = auth.uid() OR m.user_b = auth.uid())
  )
);

DROP POLICY IF EXISTS "participants start call sessions" ON public.call_sessions;
CREATE POLICY "participants start call sessions"
ON public.call_sessions FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.matches m
    WHERE m.id = call_sessions.match_id
      AND (m.user_a = auth.uid() OR m.user_b = auth.uid())
  )
);

DROP POLICY IF EXISTS "participants update call sessions" ON public.call_sessions;
CREATE POLICY "participants update call sessions"
ON public.call_sessions FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.matches m
    WHERE m.id = call_sessions.match_id
      AND (m.user_a = auth.uid() OR m.user_b = auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.matches m
    WHERE m.id = call_sessions.match_id
      AND (m.user_a = auth.uid() OR m.user_b = auth.uid())
  )
);
