import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function requireUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/sign-in')
  return { supabase, user }
}

export async function requireOnboardedUser() {
  const { supabase, user } = await requireUser()
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*, user_interests(interest_id)')
    .eq('id', user.id)
    .single()
  if (error) throw error
  if (!profile.onboarding_completed) redirect('/onboarding')
  return { supabase, user, profile }
}
