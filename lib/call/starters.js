// Curated, gentle conversation openers keyed by interest. Shown as a suggestion only, never sent automatically.
const STARTERS = {
  gardening: 'What is growing in your garden or on your balcony at the moment?',
  cooking: 'Is there a dish from your childhood that you still love to cook?',
  music: 'Which song always brings back a happy memory for you?',
  walking: 'Do you have a favourite place to walk near home?',
  reading: 'What is the best book you have read recently?',
  chess: 'Who first taught you to play chess, or what games did you play as a child?',
  travelling: 'Where is one place you would love to visit again?',
  exercise: 'What helps you stay active these days?',
  art: 'Is there an artist or style you enjoy?',
  photography: 'What is a photo you took recently that you are proud of?',
  pets: 'Do you have a pet, or a favourite animal?',
  traditional_culture: 'Which festival or tradition means the most to you?',
  mahjong: 'Do you have a favourite mahjong memory with friends or family?',
  tai_chi: 'How did you first start practising tai chi, or what would you like to try?',
}

export function conversationStarter(sharedInterestIds, offset = 0) {
  const pool = sharedInterestIds.length > 0 ? sharedInterestIds : Object.keys(STARTERS)
  const interestId = pool[offset % pool.length]
  return { interestId, text: STARTERS[interestId] ?? STARTERS.reading }
}
