import { redirect } from 'next/navigation'
import { AppShell } from '@/components/app-shell'
import { OnboardingForm } from '@/components/onboarding-form'
import { requireUser } from '@/lib/server/page-guard'
import { currentLocale } from '@/lib/server/session'

export default async function OnboardingPage() {
  const { supabase, user } = await requireUser()
  const locale = await currentLocale()

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('display_name, spoken_languages, broad_region, onboarding_completed, user_interests(interest_id)')
    .eq('id', user.id)
    .single()
  if (profileError) throw profileError
  if (profile.onboarding_completed) redirect('/home')

  const { data: interests, error: interestsError } = await supabase
    .from('interests')
    .select('id, name_en, name_zh, name_ms, name_ta')
    .order('name_en')
  if (interestsError) throw interestsError

  return (
    <AppShell>
      <OnboardingForm
        locale={locale}
        interests={interests}
        initialName={profile.display_name}
        initialLanguages={profile.spoken_languages}
        initialRegion={profile.broad_region}
        initialInterestIds={profile.user_interests.map((row) => row.interest_id)}
      />
    </AppShell>
  )
}
