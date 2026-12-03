import { NextResponse } from 'next/server'
import { currentLocale, isUuid, jsonError, requireUser } from '@/lib/server/session'
import { createAdminClient } from '@/lib/supabase/admin'
import { applyConsent } from '@/lib/matching/consent'
import { rankCandidates } from '@/lib/matching/engine'
import {
  isBlockedPair,
  listOpenMatches,
  loadExclusions,
  loadInterestCatalogue,
  loadProfile,
} from '@/lib/server/matching'

export async function GET() {
  const { user, errorResponse } = await requireUser()
  if (errorResponse) return errorResponse

  const admin = createAdminClient()
  const catalogue = await loadInterestCatalogue(admin)
  const locale = await currentLocale()
  const matches = await listOpenMatches(admin, user.id, catalogue, locale)
  return NextResponse.json({ matches })
}

// Creates a proposal from the signed-in person to a candidate they were shown.
// The server re-checks eligibility, so a stale or tampered client cannot create a match.
export async function POST(request) {
  const { user, errorResponse } = await requireUser()
  if (errorResponse) return errorResponse

  const body = await request.json().catch(() => null)
  const candidateId = body?.candidateId
  if (!isUuid(candidateId) || candidateId === user.id) {
    return jsonError('invalid-candidate', 400)
  }

  const admin = createAdminClient()
  const me = await loadProfile(admin, user.id)
  if (!me.onboarding_completed) return jsonError('onboarding-required', 403)

  if (await isBlockedPair(admin, user.id, candidateId)) {
    return jsonError('not-eligible', 409)
  }

  const candidate = await loadProfile(admin, candidateId)
  const context = { currentUserId: user.id, ...(await loadExclusions(admin, user.id)) }
  const ranked = rankCandidates({ user: me, candidates: [candidate], context })
  if (ranked.length !== 1) return jsonError('not-eligible', 409)

  const entry = ranked[0]
  let consentState = applyConsent({ user_a: user.id, user_b: candidateId, consent_a: false, consent_b: false }, user.id, true)
  // Demo friends are simulated, so they accept automatically. Real people must accept themselves.
  if (candidate.is_demo_account) {
    consentState = { ...consentState, ...applyConsent(consentState, candidateId, true) }
  }

  const { data: match, error: insertError } = await admin
    .from('matches')
    .insert({
      user_a: user.id,
      user_b: candidateId,
      consent_a: consentState.consent_a,
      consent_b: consentState.consent_b,
      status: consentState.status,
      compatibility_score: Number(entry.score.toFixed(4)),
      score_breakdown: { shared: entry.sharedInterests },
    })
    .select('id, status')
    .single()

  if (insertError) {
    if (insertError.code === '23505') return jsonError('match-exists', 409)
    throw insertError
  }

  return NextResponse.json({ match }, { status: 201 })
}
