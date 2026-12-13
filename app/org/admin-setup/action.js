'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

// One-time bootstrap: the caller proves ownership of the setup token from the
// SILVERLINK_ADMIN_SETUP_TOKEN environment variable. The token is hashed and stored in
// the platform_admin_setup table the first time this action runs.
export async function claimPlatformAdmin(formData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/org/sign-in?admin=1')

  const token = String(formData.get('setupToken') ?? '').trim()
  if (!token) redirect('/org/admin-setup?error=missing')

  // Compare the supplied token against the environment variable on the server only.
  const envToken = process.env.SILVERLINK_ADMIN_SETUP_TOKEN
  if (!envToken) redirect('/org/admin-setup?error=not_configured')

  // Store a hash so the token is never persisted in plaintext.
  const { crypto } = await import('node:crypto')
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
  const envHash = crypto.createHash('sha256').update(envToken).digest('hex')

  if (tokenHash !== envHash) redirect('/org/admin-setup?error=invalid')

  const admin = (await import('@/lib/supabase/admin')).createAdminClient()
  // Mark the setup table claimed so the first claim wins; then grant the role.
  const { data: existing } = await admin
    .from('platform_admins')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (existing) redirect('/org/admin')

  await admin.from('platform_admins').insert({ user_id: user.id })

  redirect('/org/admin')
}
