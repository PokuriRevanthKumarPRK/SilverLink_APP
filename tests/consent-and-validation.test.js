import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyConsent } from '../lib/matching/consent.js'
import { validateRegistration, validateInterestIds, validateReport } from '../lib/validation.js'
import { checkAgeEligibility, MINIMUM_AGE } from '../lib/verification.js'

const pendingMatch = { user_a: 'alice', user_b: 'bob', consent_a: false, consent_b: false, status: 'proposed' }

test('a match is accepted only after both people consent', () => {
  const afterAlice = { ...pendingMatch, ...applyConsent(pendingMatch, 'alice', true) }
  assert.equal(afterAlice.status, 'proposed')
  const afterBob = { ...afterAlice, ...applyConsent(afterAlice, 'bob', true) }
  assert.equal(afterBob.status, 'accepted')
})

test('declining ends the proposal immediately', () => {
  assert.equal(applyConsent(pendingMatch, 'bob', false).status, 'declined')
})

test('a consent from the second user is recorded on the second side', () => {
  const result = applyConsent(pendingMatch, 'bob', true)
  assert.equal(result.consent_b, true)
  assert.equal(result.consent_a, undefined)
})

test('registration rejects a short password and an invalid email', () => {
  const errors = validateRegistration({ email: 'not-an-email', password: 'short', displayName: 'Ah Kow' })
  assert.equal(errors.email, 'enter-email')
  assert.equal(errors.password, 'password-too-short')
  assert.equal(errors.displayName, undefined)
})

test('registration requires a display name', () => {
  assert.equal(validateRegistration({ email: 'a@b.co', password: 'longenough', displayName: '   ' }).displayName, 'enter-name')
})

test('interest selection needs at least one known interest', () => {
  assert.equal(validateInterestIds([]), 'choose-interests')
  assert.equal(validateInterestIds(['not-real']), 'choose-interests')
  assert.equal(validateInterestIds(['music', 'chess']), null)
})

test('reports need a known category and a bounded description', () => {
  assert.equal(validateReport({ category: 'spam', description: '' }), 'choose-category')
  assert.equal(validateReport({ category: 'harassment', description: 'x'.repeat(1001) }), 'description-too-long')
  assert.equal(validateReport({ category: 'harassment', description: 'Rude messages' }), null)
})

test('age eligibility starts at 65 and does not store the year itself', () => {
  const now = new Date('2026-12-04T00:00:00Z')
  assert.equal(checkAgeEligibility(2026 - MINIMUM_AGE, now).eligible, true)
  assert.equal(checkAgeEligibility(2026 - MINIMUM_AGE + 1, now).eligible, false)
  assert.equal(checkAgeEligibility('abc', now).error, 'invalid-year')
  assert.equal(checkAgeEligibility(2030, now).error, 'invalid-year')
})
