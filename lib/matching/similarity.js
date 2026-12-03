export function cosineSimilarity(first, second) {
  if (first.length !== second.length) {
    throw new Error('Vectors must have the same length')
  }

  let dot = 0
  let firstMagnitude = 0
  let secondMagnitude = 0

  for (let index = 0; index < first.length; index += 1) {
    dot += first[index] * second[index]
    firstMagnitude += first[index] * first[index]
    secondMagnitude += second[index] * second[index]
  }

  if (firstMagnitude === 0 || secondMagnitude === 0) return 0
  return dot / (Math.sqrt(firstMagnitude) * Math.sqrt(secondMagnitude))
}

export function sharedInterestIds(firstIds, secondIds) {
  const second = new Set(secondIds)
  return [...new Set(firstIds)].filter((id) => second.has(id)).sort()
}
