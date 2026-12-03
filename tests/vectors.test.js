import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildInterestVector, INTEREST_VOCABULARY } from '../lib/matching/vectors.js'
import { cosineSimilarity, sharedInterestIds } from '../lib/matching/similarity.js'

test('builds a fixed-length vector with weights in the right positions', () => {
  const vector = buildInterestVector([{ id: 'music', weight: 0.5 }, 'gardening'])
  assert.equal(vector.length, INTEREST_VOCABULARY.length)
  assert.equal(vector[INTEREST_VOCABULARY.indexOf('music')], 0.5)
  assert.equal(vector[INTEREST_VOCABULARY.indexOf('gardening')], 1)
  assert.equal(vector[INTEREST_VOCABULARY.indexOf('chess')], 0)
})

test('ignores unknown interest ids and clamps weights to 0..1', () => {
  const vector = buildInterestVector([{ id: 'skydiving', weight: 1 }, { id: 'chess', weight: 4 }, { id: 'art', weight: -2 }])
  assert.equal(vector[INTEREST_VOCABULARY.indexOf('chess')], 1)
  assert.equal(vector[INTEREST_VOCABULARY.indexOf('art')], 0)
  assert.equal(vector.filter((value) => value > 0).length, 1)
})

test('cosine similarity is 1 for identical vectors and 0 for disjoint ones', () => {
  assert.ok(Math.abs(cosineSimilarity([1, 0, 1], [1, 0, 1]) - 1) < 1e-9)
  assert.equal(cosineSimilarity([1, 0, 0], [0, 1, 0]), 0)
})

test('cosine similarity returns 0 for an empty interest vector', () => {
  assert.equal(cosineSimilarity([0, 0], [1, 1]), 0)
})

test('cosine similarity rejects vectors of different lengths', () => {
  assert.throws(() => cosineSimilarity([1, 2], [1]))
})

test('shared interests are the sorted intersection of ids', () => {
  assert.deepEqual(sharedInterestIds(['music', 'art', 'chess'], ['chess', 'music', 'cooking']), ['chess', 'music'])
})
