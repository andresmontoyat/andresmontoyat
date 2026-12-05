// The game's save slot in localStorage. A private window, blocked storage or a hand-edited value
// all read as a fresh game: nothing here may throw into the game loop.
export const SAVE_KEY = 'cam-game-v1'

const EMPTY = Object.freeze({ done: [], pos: null, finaleSeen: false })

const isPos = p => p && Number.isFinite(p.x) && Number.isFinite(p.y)

function sanitize(raw) {
  if (!raw || typeof raw !== 'object') return { ...EMPTY }
  return {
    done: Array.isArray(raw.done) ? raw.done.filter(id => typeof id === 'string') : [],
    pos: isPos(raw.pos) ? { x: raw.pos.x, y: raw.pos.y } : null,
    finaleSeen: raw.finaleSeen === true,
  }
}

export function defaultStorage() {
  try { return globalThis.localStorage || null } catch { return null }
}

export function loadGame(storage = defaultStorage()) {
  try {
    const text = storage ? storage.getItem(SAVE_KEY) : null
    return text ? sanitize(JSON.parse(text)) : { ...EMPTY }
  } catch {
    return { ...EMPTY }
  }
}

export function saveGame(storage, data) {
  try {
    if (storage) storage.setItem(SAVE_KEY, JSON.stringify(sanitize(data)))
  } catch {
    // Full or blocked storage: the run goes on, it just will not survive a reload.
  }
}
