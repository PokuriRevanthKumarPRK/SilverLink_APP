/*
# Create profile rows automatically for new users

1. Plain-English explanation
   When someone signs up (senior, org staff, or demo account), a matching row in
   `profiles` is created automatically from their auth metadata, so onboarding and
   org dashboards always have a profile to read.

2. New objects
   - Function `public.handle_new_user()` + trigger on `auth.users` AFTER INSERT.
   - The display name and preferred language come from the signup metadata.

3. Security
   - SECURITY DEFINER is required because the auth trigger runs before a user session
     exists. It only inserts into public.profiles using the new user's own id.
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, preferred_language)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'display_name', ''), 'Friend'),
    COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'preferred_language', ''), 'en')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();
