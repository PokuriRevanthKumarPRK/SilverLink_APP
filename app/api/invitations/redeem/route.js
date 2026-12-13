import { NextResponse } from 'next/server'
import { jsonError, requireUser } from '@/lib/server/session'
import { createAdminClient } from '@/lib/supabase/admin'

// Redeems an organisation invitation code for the just-created senior account.
// All eligibility checks run inside the database function, atomically.
export async function POST(request) {
  const { user, errorResponse } = await requireUser()
  if (errorResponse) return errorResponse

  const body = await request.json().catch(() => null)
  const code = String(body?.code ?? '').trim()
  if (!/^[A-Za-z0-9-]{3,40}$/.test(code)) return jsonError('invalid-code', 400)

  const admin = createAdminClient()
  const { data, error } = await admin.rpc('redeem_invitation', {
    p_invitation_code: code,
    p_user_id: user.id,
  })
  if (error) throw error

  const outcome = data?.[0]
  if (!outcome || outcome.result !== 'ok') {
    return NextResponse.json({ error: outcome?.result ?? 'invalid-code' }, { status: 409 })
  }

  return NextResponse.json(
    {
      ok: true,
      organisation: { id: outcome.organisation_id, code: outcome.org_code, name: outcome.org_name },
    },
    { status: 201 },
  )
}
