import { randomBytes } from 'node:crypto'
import { DEMO_FRIENDS } from '@/lib/demo/friends'

export const DEMO_EMAIL_DOMAIN = 'silverlink-demo.org'

// Creates the fictional friends once, so the demo always has people to connect with.
export async function ensureDemoFriends(admin) {
  const { count, error } = await admin
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('is_demo_account', true)
    .eq('available_for_matching', true)
  if (error) throw error
  if ((count ?? 0) >= DEMO_FRIENDS.length) return

  for (const friend of DEMO_FRIENDS) {
    const { data, error: createError } = await admin.auth.admin.createUser({
      email: `friend-${friend.slug}@${DEMO_EMAIL_DOMAIN}`,
      password: randomBytes(24).toString('base64url'),
      email_confirm: true,
      user_metadata: { display_name: friend.displayName, preferred_language: friend.preferredLanguage },
    })
    if (createError && !/already/i.test(createError.message)) throw createError
    if (!data?.user) continue

    const userId = data.user.id
    await admin
      .from('profiles')
      .update({
        spoken_languages: friend.spokenLanguages,
        broad_region: friend.broadRegion,
        avatar_color: friend.avatarColor,
        is_demo_account: true,
        onboarding_completed: true,
        available_for_matching: true,
        age_verification_status: 'demo_verified',
        age_verified_at: new Date().toISOString(),
      })
      .eq('id', userId)
    await admin
      .from('user_interests')
      .upsert(friend.interests.map((interestId) => ({ user_id: userId, interest_id: interestId })))
  }
}
