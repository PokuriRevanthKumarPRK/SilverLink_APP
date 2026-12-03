import { rankCandidates, pickSuggestedCandidate } from '@/lib/matching/engine'
import { partnerOf } from '@/lib/matching/consent'

const PROFILE_COLUMNS =
  'id, display_name, preferred_language, spoken_languages, broad_region, age_verification_status, onboarding_completed, available_for_matching, is_demo_account, avatar_color, user_interests(interest_id, preference_weight)'

const CLOSED_OR_OPEN_STATUSES = ['proposed', 'accepted', 'declined', 'ended']

export function firstNameOnly(displayName) {
  return String(displayName ?? '').trim().split(/\s+/)[0] || 'Friend'
}

export function toMatchingProfile(row) {
  const interests = (row.user_interests ?? []).map((link) => ({
    id: link.interest_id,
    weight: Number(link.preference_weight),
  }))
  return {
    id: row.id,
    display_name: row.display_name,
    spoken_languages: row.spoken_languages,
    broad_region: row.broad_region,
    age_verification_status: row.age_verification_status,
    onboarding_completed: row.onboarding_completed,
    available_for_matching: row.available_for_matching,
    is_demo_account: row.is_demo_account,
    avatar_color: row.avatar_color,
    interests,
    interestIds: interests.map((interest) => interest.id),
  }
}

export async function loadProfile(admin, userId) {
  const { data, error } = await admin
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .single()
  if (error) throw error
  return toMatchingProfile(data)
}

export async function loadInterestCatalogue(admin) {
  const { data, error } = await admin.from('interests').select('id, name_en, name_zh, name_ms, name_ta')
  if (error) throw error
  return data ?? []
}

export function interestNameFor(catalogue, interestId, locale) {
  const row = catalogue.find((interest) => interest.id === interestId)
  if (!row) return interestId
  return row[`name_${locale}`] ?? row.name_en
}

export async function loadExclusions(admin, userId) {
  const [{ data: blocks, error: blockError }, { data: matches, error: matchError }] = await Promise.all([
    admin.from('blocks').select('blocker_id, blocked_id').or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`),
    admin
      .from('matches')
      .select('user_a, user_b')
      .or(`user_a.eq.${userId},user_b.eq.${userId}`)
      .in('status', CLOSED_OR_OPEN_STATUSES),
  ])
  if (blockError) throw blockError
  if (matchError) throw matchError

  const blockedUserIds = new Set(
    (blocks ?? []).map((block) => (block.blocker_id === userId ? block.blocked_id : block.blocker_id)),
  )
  const excludedUserIds = new Set(
    (matches ?? []).map((match) => (match.user_a === userId ? match.user_b : match.user_a)),
  )
  return { blockedUserIds, excludedUserIds }
}

export async function isBlockedPair(admin, firstId, secondId) {
  const { data, error } = await admin
    .from('blocks')
    .select('id')
    .or(
      `and(blocker_id.eq.${firstId},blocked_id.eq.${secondId}),and(blocker_id.eq.${secondId},blocked_id.eq.${firstId})`,
    )
    .limit(1)
  if (error) throw error
  return (data ?? []).length > 0
}

export async function findSuggestion({ admin, userId, skipUserIds = new Set() }) {
  const user = await loadProfile(admin, userId)
  const context = { currentUserId: userId, ...(await loadExclusions(admin, userId)) }

  const { data, error } = await admin
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('onboarding_completed', true)
    .eq('available_for_matching', true)
    .in('age_verification_status', ['demo_verified', 'verified'])
    .limit(500)
  if (error) throw error

  const candidates = (data ?? []).map(toMatchingProfile)
  const ranked = rankCandidates({ user, candidates, context })
  return pickSuggestedCandidate(ranked, skipUserIds)
}

export function toPublicCandidate(entry, catalogue, locale) {
  const { candidate, sharedInterests } = entry
  return {
    id: candidate.id,
    name: firstNameOnly(candidate.display_name),
    avatarColor: candidate.avatar_color,
    isDemo: candidate.is_demo_account,
    broadRegion: candidate.broad_region,
    spokenLanguages: candidate.spoken_languages,
    sharedInterests: sharedInterests.map((id) => ({ id, name: interestNameFor(catalogue, id, locale) })),
  }
}

export async function listOpenMatches(admin, userId, catalogue, locale) {
  const { data: matches, error } = await admin
    .from('matches')
    .select('*')
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
    .in('status', ['proposed', 'accepted'])
    .order('created_at', { ascending: false })
  if (error) throw error
  if (!matches || matches.length === 0) return []

  const partnerIds = matches.map((match) => partnerOf(match, userId))
  const { data: partners, error: partnerError } = await admin
    .from('profiles')
    .select('id, display_name, avatar_color, is_demo_account')
    .in('id', partnerIds)
  if (partnerError) throw partnerError
  const partnersById = new Map((partners ?? []).map((partner) => [partner.id, partner]))

  return matches.map((match) => {
    const partnerId = partnerOf(match, userId)
    const partner = partnersById.get(partnerId)
    const iAmFirst = match.user_a === userId
    const myConsent = iAmFirst ? match.consent_a : match.consent_b
    const partnerConsent = iAmFirst ? match.consent_b : match.consent_a
    const sharedIds = match.score_breakdown?.shared ?? []
    return {
      id: match.id,
      status: match.status,
      partner: {
        id: partnerId,
        name: firstNameOnly(partner?.display_name),
        avatarColor: partner?.avatar_color ?? '#1F3A68',
        isDemo: Boolean(partner?.is_demo_account),
      },
      sharedInterests: sharedIds.map((id) => ({ id, name: interestNameFor(catalogue, id, locale) })),
      myConsent,
      partnerConsent,
      incoming: !myConsent && partnerConsent,
    }
  })
}
