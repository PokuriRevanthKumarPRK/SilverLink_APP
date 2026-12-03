import { NextResponse } from 'next/server'
import { isUuid, jsonError, requireUser } from '@/lib/server/session'
import { createAdminClient } from '@/lib/supabase/admin'
import { isBlockedPair, loadProfile } from '@/lib/server/matching'
import { partnerOf } from '@/lib/matching/consent'

async function loadParticipatingMatch(admin, matchId, userId) {
  const { data: match, error } = await admin.from('matches').select('*').eq('id', matchId).maybeSingle()
  if (error) throw error
  if (!match || ![match.user_a, match.user_b].includes(userId)) return null
  return match
}

// Starts a call only when both people have accepted. Demo partners use a simulated call.
export async function POST(request) {
  const { user, errorResponse } = await requireUser()
  if (errorResponse) return errorResponse

  const body = await request.json().catch(() => null)
  if (!isUuid(body?.matchId)) return jsonError('invalid-match', 400)

  const admin = createAdminClient()
  const match = await loadParticipatingMatch(admin, body.matchId, user.id)
  if (!match) return jsonError('not-found', 404)
  if (match.status !== 'accepted') return jsonError('match-not-accepted', 409)
  if (await isBlockedPair(admin, match.user_a, match.user_b)) return jsonError('not-available', 409)

  const partner = await loadProfile(admin, partnerOf(match, user.id))
  const callMode = partner.is_demo_account ? 'demo' : 'live'

  const { data: call, error } = await admin
    .from('call_sessions')
    .insert({ match_id: match.id, call_mode: callMode })
    .select('id, call_mode')
    .single()
  if (error) throw error

  return NextResponse.json({ call: { id: call.id, mode: call.call_mode } }, { status: 201 })
}

export async function PATCH(request) {
  const { user, errorResponse } = await requireUser()
  if (errorResponse) return errorResponse

  const body = await request.json().catch(() => null)
  if (!isUuid(body?.callId)) return jsonError('invalid-call', 400)

  const admin = createAdminClient()
  const { data: call, error } = await admin
    .from('call_sessions')
    .select('id, match_id')
    .eq('id', body.callId)
    .maybeSingle()
  if (error) throw error
  if (!call || !(await loadParticipatingMatch(admin, call.match_id, user.id))) {
    return jsonError('not-found', 404)
  }

  const { error: updateError } = await admin
    .from('call_sessions')
    .update({ call_status: 'ended', ended_at: new Date().toISOString() })
    .eq('id', call.id)
  if (updateError) throw updateError

  return NextResponse.json({ ok: true })
}
