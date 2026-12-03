import { NextResponse } from 'next/server'
import { jsonError, requireUser } from '@/lib/server/session'
import { LOCALES } from '@/lib/locale'
import { REGION_VALUES } from '@/lib/regions'
import { validateDisplayName, validateInterestIds } from '@/lib/validation'

const AVATAR_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/

function buildProfileUpdate(body) {
  const update = {}

  if ('displayName' in body) {
    const error = validateDisplayName(body.displayName)
    if (error) return { error }
    update.display_name = body.displayName.trim()
  }
  if ('preferredLanguage' in body) {
    if (!LOCALES.includes(body.preferredLanguage)) return { error: 'invalid-language' }
    update.preferred_language = body.preferredLanguage
  }
  if ('spokenLanguages' in body) {
    const languages = body.spokenLanguages
    const valid = Array.isArray(languages) && languages.length >= 1 && languages.length <= 4 && languages.every((code) => LOCALES.includes(code))
    if (!valid) return { error: 'invalid-languages' }
    update.spoken_languages = languages
  }
  if ('broadRegion' in body) {
    if (!REGION_VALUES.includes(body.broadRegion)) return { error: 'invalid-region' }
    update.broad_region = body.broadRegion
  }
  if ('availableForMatching' in body) {
    if (typeof body.availableForMatching !== 'boolean') return { error: 'invalid-availability' }
    update.available_for_matching = body.availableForMatching
  }
  if ('avatarColor' in body) {
    if (!AVATAR_COLOR_PATTERN.test(body.avatarColor)) return { error: 'invalid-colour' }
    update.avatar_color = body.avatarColor
  }
  if ('onboardingCompleted' in body) {
    if (typeof body.onboardingCompleted !== 'boolean') return { error: 'invalid-onboarding' }
    update.onboarding_completed = body.onboardingCompleted
  }

  return { update }
}

export async function PATCH(request) {
  const { user, supabase, errorResponse } = await requireUser()
  if (errorResponse) return errorResponse

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('invalid-profile', 400)

  const { update, error } = buildProfileUpdate(body)
  if (error) return jsonError(error, 400)

  const { data: current, error: readError } = await supabase
    .from('profiles')
    .select('age_verification_status')
    .eq('id', user.id)
    .single()
  if (readError) throw readError

  if (update.onboarding_completed === true && current.age_verification_status === 'unverified') {
    return jsonError('verification-required', 403)
  }

  if ('interestIds' in body) {
    const interestError = validateInterestIds(body.interestIds)
    if (interestError) return jsonError(interestError, 400)
    const { error: deleteError } = await supabase.from('user_interests').delete().eq('user_id', user.id)
    if (deleteError) throw deleteError
    const { error: insertError } = await supabase
      .from('user_interests')
      .insert(body.interestIds.map((interestId) => ({ user_id: user.id, interest_id: interestId })))
    if (insertError) throw insertError
  }

  if (Object.keys(update).length > 0) {
    const { error: updateError } = await supabase.from('profiles').update(update).eq('id', user.id)
    if (updateError) throw updateError
  }

  return NextResponse.json({ ok: true })
}
