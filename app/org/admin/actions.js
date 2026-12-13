'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

async function requirePlatformAdminServer() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/org/sign-in?admin=1')

  const admin = createAdminClient()
  const { data: adminRow } = await admin.from('platform_admins').select('user_id').eq('user_id', user.id).maybeSingle()
  if (!adminRow) redirect('/org/no-access')
  return admin
}

export async function setOrganisationApproval(formData) {
  const admin = await requirePlatformAdminServer()
  const organisationId = String(formData.get('organisationId') ?? '')
  const decision = String(formData.get('decision') ?? '')

  if (!organisationId || !['approved', 'rejected', 'pending'].includes(decision)) return
  await admin.from('organisations').update({ approval_status: decision }).eq('id', organisationId)
  revalidatePath('/org/admin')
}

// Manually assigns or updates a demonstration subscription. No payment provider involved.
export async function assignDemonstrationSubscription(formData) {
  const admin = await requirePlatformAdminServer()
  const organisationId = String(formData.get('organisationId') ?? '')
  const plan = String(formData.get('plan') ?? '')
  const status = String(formData.get('status') ?? '')
  const months = Number(formData.get('months') ?? 12)

  const capacities = { starter: 50, growth: 100, enterprise: 250 }
  if (!organisationId || !capacities[plan] || !['active', 'expired', 'suspended', 'cancelled'].includes(status)) return

  // End any current active entitlement first (one active row per organisation).
  await admin
    .from('subscription_entitlements')
    .update({ status: 'cancelled' })
    .eq('organisation_id', organisationId)
    .eq('status', 'active')

  await admin.from('subscription_entitlements').insert({
    organisation_id: organisationId,
    plan,
    status,
    member_capacity: capacities[plan],
    renewal_date: new Date(Date.now() + Math.min(Math.max(months, 1), 36) * 30 * 24 * 60 * 60 * 1000).toISOString(),
    assigned_by_admin: true,
    is_demonstration: true,
  })

  revalidatePath('/org/admin')
}
