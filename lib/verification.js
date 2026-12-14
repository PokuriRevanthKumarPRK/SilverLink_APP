export const MINIMUM_AGE = 60

// Only the outcome is kept. The year of birth is used for this check and is never stored.
export function checkAgeEligibility(yearOfBirth, now = new Date()) {
  const year = Number(yearOfBirth)
  const currentYear = now.getFullYear()
  if (!Number.isInteger(year) || year < currentYear - 120 || year > currentYear) {
    return { eligible: false, error: 'invalid-year' }
  }
  const approximateAge = currentYear - year
  return { eligible: approximateAge >= MINIMUM_AGE, error: null }
}

// Verification providers sit behind one interface, so Singpass or Yoti can be added later
// without changing the onboarding flow. Only the demo provider is implemented here.
export const demoAgeVerificationProvider = {
  id: 'demo',
  isSimulated: true,
  label: 'Demo verification',
  status: 'demo_verified',
}

export function getAgeVerificationProvider() {
  return demoAgeVerificationProvider
}
