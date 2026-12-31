// Simon for the Player 2 lock: the pad lights a sequence of face buttons, the visitor repeats it, and each
// round adds one. Pure, so the rules are testable without a page.
export const BUTTONS = ['A', 'B', 'X', 'Y']
export const ROUNDS = 5

// press() answers 'ok' (right, keep going), 'next' (round done, a longer one follows), 'won', 'fail',
// or 'idle' when no game is running.
export function createSimon({ rand = Math.random } = {}) {
  let seq = []
  let at = 0
  let playing = false
  const add = () => { seq = seq.concat(BUTTONS[Math.floor(rand() * BUTTONS.length)]) }

  return {
    start() {
      seq = []
      at = 0
      playing = true
      add()
      return seq
    },
    sequence: () => seq,
    press(button) {
      if (!playing) return 'idle'
      if (button !== seq[at]) { playing = false; return 'fail' }
      at += 1
      if (at < seq.length) return 'ok'
      if (seq.length === ROUNDS) { playing = false; return 'won' }
      at = 0
      add()
      return 'next'
    },
  }
}
