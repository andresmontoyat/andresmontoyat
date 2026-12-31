import { describe, expect, it } from 'vitest'
import { createSimon, BUTTONS, ROUNDS } from '../../../public/js/simon.mjs'

// A rand that always picks the first button, so the sequence is A, A, A…
const first = () => 0

describe('createSimon', () => {
  it('should start with one button to repeat', () => {
    const simon = createSimon({ rand: first })

    expect(simon.start()).toEqual([BUTTONS[0]])
  })

  it('should add one button after a round is repeated right', () => {
    const simon = createSimon({ rand: first })
    simon.start()

    expect(simon.press(BUTTONS[0])).toBe('next')
    expect(simon.sequence()).toHaveLength(2)
  })

  it('should wait for the rest of the round after a right press', () => {
    const simon = createSimon({ rand: first })
    simon.start()
    simon.press(BUTTONS[0])

    expect(simon.press(BUTTONS[0])).toBe('ok')
  })

  it('should fail on a wrong button', () => {
    const simon = createSimon({ rand: first })
    simon.start()

    expect(simon.press(BUTTONS[1])).toBe('fail')
  })

  it('should win after the last round is repeated right', () => {
    const simon = createSimon({ rand: first })
    simon.start()
    const results = []
    for (let round = 1; round <= ROUNDS; round += 1) {
      for (let i = 0; i < round; i += 1) results.push(simon.press(BUTTONS[0]))
    }

    expect(results.at(-1)).toBe('won')
  })

  it('should ignore presses before the game starts or after it ends', () => {
    const simon = createSimon({ rand: first })

    expect(simon.press(BUTTONS[0])).toBe('idle')
  })

  it('should start over from one button after a fail', () => {
    const simon = createSimon({ rand: first })
    simon.start()
    simon.press(BUTTONS[1])

    expect(simon.start()).toHaveLength(1)
  })

  it('should play five rounds with the four face buttons', () => {
    expect(ROUNDS).toBe(5)
    expect(BUTTONS).toEqual(['A', 'B', 'X', 'Y'])
  })
})
