export const INTEREST_VOCABULARY = [
  'gardening',
  'cooking',
  'music',
  'walking',
  'reading',
  'chess',
  'travelling',
  'exercise',
  'art',
  'photography',
  'pets',
  'traditional_culture',
  'mahjong',
  'tai_chi',
]

function clampWeight(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 1
  return Math.min(1, Math.max(0, number))
}

// Accepts interest ids or { id, weight } objects and returns a fixed-length weighted vector.
export function buildInterestVector(interests, vocabulary = INTEREST_VOCABULARY) {
  const weights = new Map()

  for (const interest of interests) {
    const id = typeof interest === 'string' ? interest : interest.id
    if (!vocabulary.includes(id)) continue
    const weight = typeof interest === 'string' ? 1 : clampWeight(interest.weight)
    weights.set(id, weight)
  }

  return vocabulary.map((id) => weights.get(id) ?? 0)
}
