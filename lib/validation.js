import { INTEREST_VOCABULARY } from './matching/vectors.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const MIN_PASSWORD_LENGTH = 8
export const MAX_INTERESTS = 14

export function validateRegistration({ email, password, displayName }) {
  const errors = {}
  if (!EMAIL_PATTERN.test(String(email ?? '').trim())) {
    errors.email = 'enter-email'
  }
  if (String(password ?? '').length < MIN_PASSWORD_LENGTH) {
    errors.password = 'password-too-short'
  }
  const name = String(displayName ?? '').trim()
  if (name.length < 1 || name.length > 60) {
    errors.displayName = 'enter-name'
  }
  return errors
}

export function validateDisplayName(value) {
  const name = String(value ?? '').trim()
  return name.length >= 1 && name.length <= 60 ? null : 'enter-name'
}

export function validateInterestIds(ids) {
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > MAX_INTERESTS) {
    return 'choose-interests'
  }
  const allValid = ids.every((id) => INTEREST_VOCABULARY.includes(id))
  return allValid ? null : 'choose-interests'
}

export function validateReport({ category, description }) {
  const allowed = ['harassment', 'scam_or_money', 'inappropriate_content', 'underage_user', 'other']
  if (!allowed.includes(category)) return 'choose-category'
  if (String(description ?? '').length > 1000) return 'description-too-long'
  return null
}
