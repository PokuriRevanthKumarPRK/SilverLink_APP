import { buildInterestVector, INTEREST_VOCABULARY } from './vectors.js'
import { cosineSimilarity, sharedInterestIds } from './similarity.js'

// Eligibility is checked on the server with service-role data, so these rules are the single source of truth.
export function isEligibleCandidate(candidate, { currentUserId, blockedUserIds, excludedUserIds }) {
  if (candidate.id === currentUserId) return false
  if (!candidate.onboarding_completed) return false
  if (!candidate.available_for_matching) return false
  if (!['demo_verified', 'verified'].includes(candidate.age_verification_status)) return false
  if (blockedUserIds.has(candidate.id)) return false
  if (excludedUserIds.has(candidate.id)) return false
  return candidate.interestIds.length > 0
}

// Ranks eligible candidates by cosine similarity of their weighted interest vectors.
// Candidates with no shared interest are dropped: "why we matched" must always be true.
export function rankCandidates({ user, candidates, context, vocabulary = INTEREST_VOCABULARY }) {
  const userInterestIds = user.interestIds
  const userVector = buildInterestVector(user.interests, vocabulary)

  return candidates
    .filter((candidate) => isEligibleCandidate(candidate, context))
    .map((candidate) => {
      const candidateVector = buildInterestVector(candidate.interests, vocabulary)
      const sharedInterests = sharedInterestIds(userInterestIds, candidate.interestIds)
      return {
        candidate,
        score: cosineSimilarity(userVector, candidateVector),
        sharedInterests,
      }
    })
    .filter((entry) => entry.sharedInterests.length > 0)
    .sort((first, second) => second.score - first.score || first.candidate.id.localeCompare(second.candidate.id))
}

// Picks the best-ranked candidate that has not already been shown in this search.
export function pickSuggestedCandidate(rankedEntries, skipUserIds = new Set()) {
  return rankedEntries.find((entry) => !skipUserIds.has(entry.candidate.id)) ?? null
}
