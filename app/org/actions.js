'use server'

import { redirect } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { requireOrgStaff } from '@/lib/server/org-guard'
import { generateInvitationCode } from '@/lib/server/org-data'

// Generates an organisation-linked invitation code. The organisation id comes from
// the server-side staff record, never from the client.
export async function createInvitation(formData) {
  const { user } = await requireOrgStaff('administrator')

  const days = Number(formData.get('expiryDays') ?? 30)
  const limit = Number(formData.get('usageLimit') ?? 10)
  const expiry = new Date(Date.now() + Math.min(Math.max(days, 1), 365) * 24 * 60 * 60 * 1000)

  const admin = createAdminClient()
  const { data: staff, error: staffError } = await admin
    .from('organisation_staff')
    .select('organisation_id')
    .eq('user_id', user.id)
    .limit(1)
  if (staffError) throw staffError
  const organisationId = staff?.[0]?.organisation_id
  if (!organisationId) return

  const { data: org, error: orgError } = await admin
    .from('organisations')
    .select('org_code')
    .eq('id', organisationId)
    .single()
  if (orgError) throw orgError

  await admin.from('invitations').insert({
    organisation_id: organisationId,
    invitation_code: generateInvitationCode(org.org_code),
    expiry_date: expiry.toISOString(),
    usage_limit: Math.min(Math.max(limit, 1), 500),
    created_by: user.id,
  })

  redirect('/org/invitations')
}

export async function revokeInvitation(formData) {
  const { user } = await requireOrgStaff('administrator')
  const invitationId = formData.get('invitationId')

  const admin = createAdminClient()
  const { data: staff, error: staffError } = await admin
    .from('organisation_staff')
    .select('organisation_id')
    .eq('user_id', user.id)
    .limit(1)
  if (staffError) throw staffError
  const organisationId = staff?.[0]?.organisation_id
  if (!organisationId) return

  await admin
    .from('invitations')
    .update({ status: 'revoked' })
    .eq('id', invitationId)
    .eq('organisation_id', organisationId)
    .eq('status', 'active')

  redirect('/org/invitations')
}

// Submits a new organisation registration request. Always created as pending.
export async function submitOrganisationRegistration(formData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/org/sign-in?register=1')

  const name = String(formData.get('name') ?? '').trim()
  const address = String(formData.get('address') ?? '').trim()
  const contactEmail = String(formData.get('contactEmail') ?? '').trim()
  const contactPhone = String(formData.get('contactPhone') ?? '').trim() || null

  if (!name || !address || !contactEmail) redirect('/org/register?error=missing')

  const admin = createAdminClient()
  const { count, error: countError } = await admin
    .from('organisations')
    .select('id', { count: 'exact', head: true })
  if (countError) throw countError

  const orgCode = `AAC-${String((count ?? 0) + 1).padStart(3, '0')}`
  const { error: insertError } = await admin.from('organisations').insert({
    org_code: orgCode,
    name,
    address,
    contact_email: contactEmail,
    contact_phone: contactPhone,
    administrator_id: user.id,
  })
  if (insertError) redirect('/org/register?error=duplicate')

  await admin.from('organisation_staff').insert({
    organisation_id: (await admin.from('organisations').select('id').eq('org_code', orgCode).single()).id,
    user_id: user.id,
    role: 'administrator',
  })

  redirect('/org/pending')
}
