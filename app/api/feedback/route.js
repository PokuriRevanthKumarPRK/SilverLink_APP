import { NextResponse } from 'next/server'
import { isUuid, jsonError, requireUser } from '@/lib/server/session'

const FEEDBACK_TYPES = ['enjoyed', 'connect_again', 'find_different']

export async function POST(request) {
  const { user, supabase, errorResponse } = await requireUser()
  if (errorResponse) return errorResponse

  const body = await request.json().catch(() => null)
  if (!isUuid(body?.matchId) || !FEEDBACK_TYPES.includes(body?.feedbackType)) {
    return jsonError('invalid-feedback', 400)
  }

  // RLS only allows feedback from a participant of the match.
  const { error } = await supabase.from('feedback').insert({
    user_id: user.id,
    match_id: body.matchId,
    feedback_type: body.feedbackType,
  })
  if (error) throw error

  return NextResponse.json({ ok: true }, { status: 201 })
}
