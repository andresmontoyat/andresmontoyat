import { describe, expect, it } from 'vitest'
import { loadGame, saveGame, SAVE_KEY } from './save.js'

function memoryStorage(initial = {}) {
  const data = { ...initial }
  return {
    getItem: k => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v) },
    data,
  }
}

const throwing = {
  getItem: () => { throw new Error('SecurityError') },
  setItem: () => { throw new Error('QuotaExceededError') },
}

const SAVED = { done: ['tul-2022'], pos: { x: 120, y: 340 }, finaleSeen: false }

describe('saveGame and loadGame', () => {
  it('should read back what was saved', () => {
    const storage = memoryStorage()

    saveGame(storage, SAVED)

    expect(loadGame(storage)).toEqual(SAVED)
  })

  it('should start empty when nothing was saved', () => {
    expect(loadGame(memoryStorage())).toEqual({ done: [], pos: null, finaleSeen: false })
  })

  it('should start empty when the saved value is not valid json', () => {
    expect(loadGame(memoryStorage({ [SAVE_KEY]: '{oops' }))).toEqual({ done: [], pos: null, finaleSeen: false })
  })

  it('should drop malformed fields from the saved value', () => {
    const storage = memoryStorage({ [SAVE_KEY]: JSON.stringify({ done: 'x', pos: { x: 'a' }, finaleSeen: 1 }) })

    expect(loadGame(storage)).toEqual({ done: [], pos: null, finaleSeen: false })
  })

  it('should start empty without failing when storage throws', () => {
    expect(loadGame(throwing)).toEqual({ done: [], pos: null, finaleSeen: false })
  })

  it('should not fail when storage refuses to write', () => {
    expect(() => saveGame(throwing, SAVED)).not.toThrow()
  })

  it('should start empty when there is no storage at all', () => {
    expect(loadGame(null)).toEqual({ done: [], pos: null, finaleSeen: false })
  })
})
