import { NextResponse } from 'next/server'
import { isUuid, jsonError, requireUser } from '@/lib/server/session'
import { createAdminClient } from '@/lib/supabase/admin'

// Blocking is immediate: it cancels open proposals and calls between the two people
// and keeps them out of each other's future suggestions.
export async function POST(request) {
  const { user, supabase, errorResponse } = await requireUser()
  if (errorResponse) return errorResponse

  const body = await request.json().catch(() => null)
  const blockedId = body?.userId
  if (!isUuid(blockedId) || blockedId === user.id) return jsonError('invalid-user', 400)

  const { error } = await supabase.from('blocks').insert({ blocker_id: user.id, blocked_id: blockedId })
  if (error && error.code !== '23505') throw error

  const admin = createAdminClient()
  const { error: cancelError } = await admin
    .from('matches')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .or(
      `and(user_a.eq.${user.id},user_b.eq.${blockedId}),and(user_a.eq.${blockedId},user_b.eq.${user.id})`,
    )
    .in('status', ['proposed', 'accepted'])
  if (cancelError) throw cancelError

  return NextResponse.json({ ok: true })
}
