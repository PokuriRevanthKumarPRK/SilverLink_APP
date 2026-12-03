import { AppShell } from '@/components/app-shell'
import { ProfileForm } from '@/components/profile-form'
import { requireOnboardedUser } from '@/lib/server/page-guard'
import { translate } from '@/lib/i18n/messages'
import { currentLocale } from '@/lib/server/session'

export default async function ProfilePage() {
  const { supabase, profile } = await requireOnboardedUser()
  const locale = await currentLocale()
  const t = (key) => translate(locale, key)

  const { data: interests, error } = await supabase
    .from('interests')
    .select('id, name_en, name_zh, name_ms, name_ta')
    .order('name_en')
  if (error) throw error

  return (
    <AppShell>
      <div className="mx-auto flex max-w-2xl flex-col gap-10">
        <h1 className="text-4xl font-bold text-foreground">{t('profileTitle')}</h1>
        <ProfileForm
          locale={locale}
          interests={interests}
          initialName={profile.display_name}
          initialLanguages={profile.spoken_languages}
          initialRegion={profile.broad_region}
          initialAvailable={profile.available_for_matching}
          initialInterestIds={profile.user_interests.map((row) => row.interest_id)}
          isVerified={profile.age_verification_status !== 'unverified'}
        />
        <section aria-labelledby="privacy-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6">
          <h2 id="privacy-heading" className="text-2xl font-bold text-foreground">{t('privacyTitle')}</h2>
          <p className="text-lg leading-relaxed text-foreground">{t('privacyBody')}</p>
          <h2 className="text-2xl font-bold text-foreground">{t('supportTitle')}</h2>
          <p className="text-lg leading-relaxed text-foreground">{t('supportBody')}</p>
        </section>
      </div>
    </AppShell>
  )
}
