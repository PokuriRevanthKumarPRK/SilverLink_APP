import { NextResponse } from 'next/server'
import { isUuid, jsonError, requireUser } from '@/lib/server/session'
import { validateReport } from '@/lib/validation'

export async function POST(request) {
  const { user, supabase, errorResponse } = await requireUser()
  if (errorResponse) return errorResponse

  const body = await request.json().catch(() => null)
  if (!isUuid(body?.userId) || body.userId === user.id) return jsonError('invalid-user', 400)

  const category = body.category
  const description = String(body.description ?? '').trim()
  const validationError = validateReport({ category, description })
  if (validationError) return jsonError(validationError, 400)

  const { error } = await supabase.from('reports').insert({
    reporter_id: user.id,
    reported_user_id: body.userId,
    category,
    description,
  })
  if (error) throw error

  return NextResponse.json({ ok: true }, { status: 201 })
}
