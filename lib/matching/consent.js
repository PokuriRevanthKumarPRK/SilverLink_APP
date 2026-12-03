// A match becomes "accepted" only when both people have consented to a video call.
export function applyConsent(match, userId, accepted) {
  if (!accepted) {
    return { status: 'declined' }
  }

  const isFirstUser = userId === match.user_a
  const consentA = isFirstUser ? true : match.consent_a
  const consentB = isFirstUser ? match.consent_b : true

  return {
    consent_a: consentA,
    consent_b: consentB,
    status: consentA && consentB ? 'accepted' : 'proposed',
  }
}

export function partnerOf(match, userId) {
  return match.user_a === userId ? match.user_b : match.user_a
}
