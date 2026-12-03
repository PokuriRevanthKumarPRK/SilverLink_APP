import { NextResponse } from 'next/server'
import { isUuid, jsonError, requireUser } from '@/lib/server/session'
import { createAdminClient } from '@/lib/supabase/admin'
import { applyConsent } from '@/lib/matching/consent'
import { isBlockedPair } from '@/lib/server/matching'

// Lets a participant accept or decline a proposed match. Both must accept before a call can start.
export async function PATCH(request, { params }) {
  const { id } = await params
  const { user, errorResponse } = await requireUser()
  if (errorResponse) return errorResponse
  if (!isUuid(id)) return jsonError('invalid-match', 400)

  const body = await request.json().catch(() => null)
  if (typeof body?.accepted !== 'boolean') return jsonError('invalid-response', 400)

  const admin = createAdminClient()
  const { data: match, error } = await admin.from('matches').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  if (!match || ![match.user_a, match.user_b].includes(user.id)) return jsonError('not-found', 404)
  if (match.status !== 'proposed') return jsonError('match-not-open', 409)
  if (await isBlockedPair(admin, match.user_a, match.user_b)) return jsonError('not-available', 409)

  const nextState = applyConsent(match, user.id, body.accepted)
  const { data: updated, error: updateError } = await admin
    .from('matches')
    .update({ ...nextState, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('id, status')
    .single()
  if (updateError) throw updateError

  return NextResponse.json({ match: updated })
}
