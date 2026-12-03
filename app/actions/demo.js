'use server'

import { randomBytes, randomUUID } from 'node:crypto'
import { redirect } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { DEMO_EMAIL_DOMAIN, ensureDemoFriends } from '@/lib/server/demo'

// Creates a private demo account for this visitor, ready to use without a real identity.
export async function startDemoSession() {
  const admin = createAdminClient()
  const email = `visitor-${randomUUID()}@${DEMO_EMAIL_DOMAIN}`
  const password = randomBytes(24).toString('base64url')

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: 'Demo visitor', preferred_language: 'en' },
  })
  if (error || !data.user) {
    throw new Error('Could not start the demo account')
  }

  await ensureDemoFriends(admin)

  const userId = data.user.id
  await admin
    .from('profiles')
    .update({
      is_demo_account: true,
      onboarding_completed: true,
      available_for_matching: false,
      age_verification_status: 'demo_verified',
      age_verified_at: new Date().toISOString(),
      spoken_languages: ['en'],
      broad_region: 'prefer_not_to_say',
    })
    .eq('id', userId)
  await admin.from('user_interests').insert([
    { user_id: userId, interest_id: 'gardening' },
    { user_id: userId, interest_id: 'music' },
    { user_id: userId, interest_id: 'cooking' },
  ])

  const supabase = await createClient()
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
  if (signInError) {
    throw new Error('Could not sign in to the demo account')
  }

  redirect('/home')
}
