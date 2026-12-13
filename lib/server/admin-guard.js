import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

// Platform administrators are identified by a row in platform_admins, which has no
// client-side write policy, so this role cannot be self-assigned from the browser.
export async function requirePlatformAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/org/sign-in?admin=1')

  const admin = createAdminClient()
  const { data: adminRow } = await admin.from('platform_admins').select('user_id').eq('user_id', user.id).maybeSingle()
  if (!adminRow) redirect('/org/no-access')
  return { supabase, admin, user, role: 'platform_admin' }
}
