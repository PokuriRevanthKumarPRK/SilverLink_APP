// SilverLink Org — server helpers for reading organisation data with the service key.
// The org dashboard aggregates across profiles, matches and invitations, which the
// staff-scoped anon policies cannot always reach, so these reads use the admin client.
import { createAdminClient } from '@/lib/supabase/admin'

export const SUBSCRIPTION_PLANS = [
  { id: 'starter', label: 'Starter', capacity: 50 },
  { id: 'growth', label: 'Growth', capacity: 100 },
  { id: 'enterprise', label: 'Enterprise', capacity: 250 },
]

export function planCapacity(plan) {
  return SUBSCRIPTION_PLANS.find((entry) => entry.id === plan)?.capacity ?? 0
}

export function generateInvitationCode(orgCode) {
  const random = Math.random().toString(36).slice(2, 6).toUpperCase().padStart(4, '0')
  return `SL-${orgCode}-${random}`
}

export async function loadOrganisationSnapshot(admin, organisationId) {
  const [{ data: org, error: orgError }, { data: entitlement, error: entError }, { count: memberCount, error: memberError }] =
    await Promise.all([
      admin.from('organisations').select('*').eq('id', organisationId).single(),
      admin
        .from('subscription_entitlements')
        .select('*')
        .eq('organisation_id', organisationId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      admin.from('sponsored_members').select('id', { count: 'exact', head: true }).eq('organisation_id', organisationId),
    ])
  if (orgError) throw orgError
  if (entError) throw entError
  if (memberError) throw memberError

  const capacity = entitlement?.member_capacity ?? 0
  const used = memberCount ?? 0
  return {
    organisation: org,
    entitlement,
    memberCount: used,
    capacity,
    availableSlots: Math.max(0, capacity - used),
  }
}

export async function loadMembersWithProfiles(admin, organisationId) {
  const { data, error } = await admin
    .from('sponsored_members')
    .select(
      'id, registration_date, onboarding_status, customer_user_id, profiles(display_name, onboarding_completed, age_verification_status, available_for_matching, preferred_language)',
    )
    .eq('organisation_id', organisationId)
    .order('registration_date', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function loadInvitations(admin, organisationId) {
  const { data, error } = await admin
    .from('invitations')
    .select('id, invitation_code, expiry_date, usage_limit, usage_count, status, created_at')
    .eq('organisation_id', organisationId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function loadMatchingStats(admin, organisationId) {
  const { data: members, error } = await admin
    .from('sponsored_members')
    .select('customer_user_id')
    .eq('organisation_id', organisationId)
  if (error) throw error

  const userIds = (members ?? []).map((row) => row.customer_user_id)
  if (userIds.length === 0) {
    return { totalMembers: 0, onboardedMembers: 0, availableForMatching: 0, totalMatches: 0, acceptedMatches: 0, avgCompatibility: null }
  }

  const [{ data: profiles, error: profileError }, { data: matches, error: matchError }] = await Promise.all([
    admin
      .from('profiles')
      .select('id, onboarding_completed, available_for_matching')
      .in('id', userIds),
    admin
      .from('matches')
      .select('id, status, compatibility_score, user_a, user_b')
      .or(`user_a.in.(${userIds.join(',')}),user_b.in.(${userIds.join(',')})`),
  ])
  if (profileError) throw profileError
  if (matchError) throw matchError

  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]))
  const onboarded = (profiles ?? []).filter((profile) => profile.onboarding_completed).length
  const available = (profiles ?? []).filter((profile) => profile.onboarding_completed && profile.available_for_matching).length

  const relevantMatches = (matches ?? []).filter((match) => {
    const other = match.user_a !== match.user_b ? null : null
    // Count only matches where at least one side belongs to this organisation.
    return userIds.includes(match.user_a) || userIds.includes(match.user_b) || other
  })
  const accepted = relevantMatches.filter((match) => match.status === 'accepted')
  const scores = relevantMatches.map((match) => Number(match.compatibility_score)).filter((score) => Number.isFinite(score))

  return {
    totalMembers: userIds.length,
    onboardedMembers: onboarded,
    availableForMatching: available,
    totalMatches: relevantMatches.length,
    acceptedMatches: accepted.length,
    avgCompatibility: scores.length > 0 ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null,
  }
}
