import { notFound } from 'next/navigation'
import { AppShell } from '@/components/app-shell'
import { CallRoom } from '@/components/call-room'
import { requireOnboardedUser } from '@/lib/server/page-guard'
import { isUuid, currentLocale } from '@/lib/server/session'
import { listOpenMatches, loadInterestCatalogue } from '@/lib/server/matching'
import { createAdminClient } from '@/lib/supabase/admin'

export default async function CallPage({ params }) {
  const { id } = await params
  if (!isUuid(id)) notFound()

  const { user } = await requireOnboardedUser()
  const admin = createAdminClient()
  const locale = await currentLocale()
  const catalogue = await loadInterestCatalogue(admin)
  const matches = await listOpenMatches(admin, user.id, catalogue, locale)
  const match = matches.find((entry) => entry.id === id && entry.status === 'accepted')
  if (!match) notFound()

  return (
    <AppShell>
      <CallRoom match={match} userId={user.id} />
    </AppShell>
  )
}
