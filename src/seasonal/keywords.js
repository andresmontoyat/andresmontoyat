// The hidden words each season answers to when typed anywhere on the page.
export const KEYWORDS = Object.freeze({
  christmas: ['navidad', 'xmas', 'christmas'],
  halloween: ['boo', 'halloween'],
  birthday: ['cumple', 'birthday'],
})

const BUFFER = 12

// Feed it one typed character at a time; it answers with the word just completed, or null.
export function createKeywordWatcher(words) {
  let typed = ''
  return (char) => {
    typed = (typed + char.toLowerCase()).slice(-BUFFER)
    const hit = words.find(w => typed.endsWith(w)) || null
    if (hit) typed = ''
    return hit
  }
}
