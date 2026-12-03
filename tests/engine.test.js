import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rankCandidates, pickSuggestedCandidate } from '../lib/matching/engine.js'

function person(id, interests, overrides = {}) {
  return {
    id,
    onboarding_completed: true,
    available_for_matching: true,
    age_verification_status: 'demo_verified',
    interests: interests.map((interestId) => ({ id: interestId, weight: 1 })),
    interestIds: interests,
    ...overrides,
  }
}

const user = person('me', ['gardening', 'music'])
const baseContext = { currentUserId: 'me', blockedUserIds: new Set(), excludedUserIds: new Set() }

test('ranks the closer interest match first', () => {
  const candidates = [
    person('weak', ['gardening', 'chess', 'art', 'pets']),
    person('strong', ['gardening', 'music']),
  ]
  const ranked = rankCandidates({ user, candidates, context: baseContext })
  assert.deepEqual(ranked.map((entry) => entry.candidate.id), ['strong', 'weak'])
  assert.ok(ranked[0].score > ranked[1].score)
})

test('drops candidates with no shared interest, so every match has a reason', () => {
  const ranked = rankCandidates({ user, candidates: [person('stranger', ['chess'])], context: baseContext })
  assert.equal(ranked.length, 0)
})

test('filters out the current user, blocked users and excluded users', () => {
  const candidates = [
    person('me', ['gardening']),
    person('blocked', ['gardening']),
    person('excluded', ['music']),
    person('ok', ['music']),
  ]
  const ranked = rankCandidates({
    user,
    candidates,
    context: {
      currentUserId: 'me',
      blockedUserIds: new Set(['blocked']),
      excludedUserIds: new Set(['excluded']),
    },
  })
  assert.deepEqual(ranked.map((entry) => entry.candidate.id), ['ok'])
})

test('filters out people who are not onboarded, unavailable or unverified', () => {
  const candidates = [
    person('not-onboarded', ['music'], { onboarding_completed: false }),
    person('unavailable', ['music'], { available_for_matching: false }),
    person('unverified', ['music'], { age_verification_status: 'unverified' }),
    person('verified', ['music'], { age_verification_status: 'verified' }),
  ]
  const ranked = rankCandidates({ user, candidates, context: baseContext })
  assert.deepEqual(ranked.map((entry) => entry.candidate.id), ['verified'])
})

test('find another person skips the people already shown', () => {
  const candidates = [person('first', ['music', 'gardening']), person('second', ['music'])]
  const ranked = rankCandidates({ user, candidates, context: baseContext })
  const firstChoice = pickSuggestedCandidate(ranked)
  const secondChoice = pickSuggestedCandidate(ranked, new Set([firstChoice.candidate.id]))
  assert.equal(firstChoice.candidate.id, 'first')
  assert.equal(secondChoice.candidate.id, 'second')
  assert.equal(pickSuggestedCandidate(ranked, new Set(['first', 'second'])), null)
})
