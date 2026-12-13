import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

// Resolves the signed-in staff member's organisation and role, or redirects to the
// org sign-in page. Every org page calls this, so authorisation is enforced
// server-side on every request, not just in the UI.
export async function requireOrgStaff(requiredRole) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/org/sign-in')

  const { data: memberships, error } = await supabase
    .from('organisation_staff')
    .select('id, role, organisation:organisations(id, org_code, name, approval_status)')
    .eq('user_id', user.id)
  if (error) throw error

  if (!memberships || memberships.length === 0) redirect('/org/no-access')

  const membership = memberships[0]
  if (requiredRole === 'administrator' && membership.role !== 'administrator') {
    redirect('/org/no-access')
  }

  return { supabase, user, membership, organisation: membership.organisation, role: membership.role }
}

export async function isPlatformAdmin(supabase, userId) {
  const { data, error } = await supabase.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return Boolean(data)
}
