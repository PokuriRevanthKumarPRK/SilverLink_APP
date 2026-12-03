import { NextResponse } from 'next/server'
import { currentLocale, jsonError, requireUser } from '@/lib/server/session'
import { createAdminClient } from '@/lib/supabase/admin'
import { ensureDemoFriends } from '@/lib/server/demo'
import { findSuggestion, loadInterestCatalogue, loadProfile, toPublicCandidate } from '@/lib/server/matching'

const MAX_SKIPPED_IDS = 50

export async function GET(request) {
  const { user, errorResponse } = await requireUser()
  if (errorResponse) return errorResponse

  const admin = createAdminClient()
  const me = await loadProfile(admin, user.id)
  if (!me.onboarding_completed) return jsonError('onboarding-required', 403)

  await ensureDemoFriends(admin)

  const skipParam = new URL(request.url).searchParams.get('skip') ?? ''
  const skipUserIds = new Set(skipParam.split(',').filter(Boolean).slice(0, MAX_SKIPPED_IDS))
  const entry = await findSuggestion({ admin, userId: user.id, skipUserIds })
  if (!entry) return NextResponse.json({ candidate: null })

  const catalogue = await loadInterestCatalogue(admin)
  const locale = await currentLocale()
  return NextResponse.json({ candidate: toPublicCandidate(entry, catalogue, locale) })
}
