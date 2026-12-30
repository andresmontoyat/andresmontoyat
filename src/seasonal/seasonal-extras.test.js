import { describe, expect, it } from 'vitest'
import { ageOn } from './age.js'
import {
  nextDarkness, IDLE_AFTER, WAKE_DELAY, bulbIntensity, CHASE_SPEED, BULB_FLOOR,
} from './scene.js'
import { createKeywordWatcher, KEYWORDS } from './keywords.js'
import {
  createPile, depthAt, landAt, sweepAt, shakeOff, slidePile, COL, MAX_DEPTH,
} from './snowpile.js'
import {
  CANDLES, PARTY_HAT, PUMPKIN, SANTA_HAT, runsOf,
} from './pixelArt.js'

describe('ageOn', () => {
  it('should count the new year on the birthday itself', () => {
    expect(ageOn(new Date(2026, 3, 16))).toBe(40)
  })

  it('should not count it the day before', () => {
    expect(ageOn(new Date(2026, 3, 15))).toBe(39)
  })

  it('should keep counting in later years without a change', () => {
    expect(ageOn(new Date(2031, 3, 16))).toBe(45)
  })
})

describe('createKeywordWatcher', () => {
  const typeAll = (watch, text) => [...text].map(watch).filter(Boolean)

  it('should answer with the word once it is typed', () => {
    expect(typeAll(createKeywordWatcher(KEYWORDS.christmas), 'feliz navidad')).toEqual(['navidad'])
  })

  it('should ignore case', () => {
    expect(typeAll(createKeywordWatcher(KEYWORDS.halloween), 'BOO')).toEqual(['boo'])
  })

  it('should stay quiet for other words', () => {
    expect(typeAll(createKeywordWatcher(KEYWORDS.birthday), 'hola mundo')).toEqual([])
  })

  it('should fire again when the word is typed a second time', () => {
    expect(typeAll(createKeywordWatcher(KEYWORDS.halloween), 'booboo')).toEqual(['boo', 'boo'])
  })
})

describe('snowpile', () => {
  it('should start flat with one column every COL px', () => {
    expect(createPile(COL * 10)).toEqual(Array(10).fill(0))
  })

  it('should pile snow where a flake lands and a little either side', () => {
    const pile = landAt(createPile(40), COL * 5, 2)

    expect(depthAt(pile, COL * 5)).toBe(2)
    expect(depthAt(pile, COL * 4)).toBe(1)
    expect(depthAt(pile, COL * 8)).toBe(0)
  })

  it('should never pile higher than MAX_DEPTH', () => {
    const pile = Array.from({ length: 50 }).reduce(p => landAt(p, 10, 3), createPile(40))

    expect(Math.max(...pile)).toBe(MAX_DEPTH)
  })

  it('should ignore a flake that lands off the edge', () => {
    const pile = createPile(40)

    expect(landAt(pile, 400, 2)).toBe(pile)
  })

  it('should brush the snow off near the cursor and report how much fell', () => {
    const pile = landAt(createPile(80), 40, 4)

    const { pile: swept, removed } = sweepAt(pile, 40, 12)

    expect(depthAt(swept, 40)).toBe(0)
    expect(removed).toBeGreaterThan(4)
  })
})

describe('pixel art', () => {
  it.each([
    ['santa hat', SANTA_HAT], ['party hat', PARTY_HAT], ['pumpkin', PUMPKIN], ['candles', CANDLES],
  ])('should draw the %s on a rectangular grid with known colours', (_, art) => {
    const width = art.rows[0].length

    expect(art.rows.every(r => r.length === width)).toBe(true)
    expect(runsOf(art.rows).every(run => art.palette[run.c])).toBe(true)
  })

  it('should merge a row of one colour into a single run', () => {
    expect(runsOf(['.RRR.G'])).toEqual([{
      x: 1, y: 0, w: 3, c: 'R',
    }, {
      x: 5, y: 0, w: 1, c: 'G',
    }])
  })
})

describe('nextDarkness', () => {
  const LIGHT = { dark: 0, wake: null }
  const DARK = { dark: 1, wake: null }
  const FRAME = 0.016

  it('should stay light while the visitor was active recently', () => {
    expect(nextDarkness(LIGHT, IDLE_AFTER - 1, FRAME).dark).toBe(0)
  })

  it('should darken gradually after the idle threshold', () => {
    const { dark } = nextDarkness(LIGHT, IDLE_AFTER + 2, FRAME)

    expect(dark).toBeGreaterThan(0)
    expect(dark).toBeLessThan(1)
  })

  it('should reach full dark after a long stillness', () => {
    expect(nextDarkness(LIGHT, IDLE_AFTER + 60, FRAME).dark).toBe(1)
  })

  it('should start counting the wait on the first move', () => {
    expect(nextDarkness(DARK, 0, FRAME)).toEqual({ dark: 1, wake: FRAME, woke: false })
  })

  it('should keep the dark for a moment after the visitor moves', () => {
    const next = nextDarkness({ dark: 1, wake: WAKE_DELAY - 0.5 }, 0, FRAME)

    expect(next.dark).toBe(1)
  })

  it('should lift the dark slowly once the wait is over', () => {
    const next = nextDarkness({ dark: 1, wake: WAKE_DELAY }, 0, 0.1)

    expect(next.dark).toBeGreaterThan(0.9)
    expect(next.dark).toBeLessThan(1)
  })

  it('should keep lifting even when the visitor goes still again', () => {
    const next = nextDarkness({ dark: 0.5, wake: WAKE_DELAY + 1 }, IDLE_AFTER + 60, 0.1)

    expect(next.dark).toBeLessThan(0.5)
  })

  it('should say it woke once the page is light again', () => {
    expect(nextDarkness({ dark: 0.01, wake: WAKE_DELAY + 2 }, IDLE_AFTER + 60, 0.1))
      .toEqual({ dark: 0, wake: null, woke: true })
  })
})

describe('bulbIntensity', () => {
  const headAt = (bulb) => bulb / CHASE_SPEED

  it('lights a bulb fully while the pointer is near it', () => {
    expect(bulbIntensity(3, 0.4, true)).toBe(1)
  })

  it('lights the bulb under the chase head fully', () => {
    expect(bulbIntensity(10, headAt(10), false)).toBe(1)
  })

  it('keeps a bulb far from the chase glowing between its floor and the chase peak', () => {
    const level = bulbIntensity(30, headAt(10), false)
    expect(level).toBeGreaterThanOrEqual(BULB_FLOOR)
    expect(level).toBeLessThan(1)
  })
})

describe('shakeOff', () => {
  const surface = { left: 100, top: 200 }
  const fixed = () => 0.5
  const pile = landAt(createPile(40), 18, 6)

  it('should drop the settled snow as falling crumbs when the phone turns', () => {
    expect(shakeOff(pile, surface, fixed).length).toBeGreaterThan(0)
  })

  it('should start every crumb over the element the snow sat on', () => {
    const crumbs = shakeOff(pile, surface, fixed)

    expect(crumbs.every(c => c.x >= surface.left && c.x <= surface.left + 40 && c.y <= surface.top)).toBe(true)
  })

  it('should drop nothing from a bare element', () => {
    expect(shakeOff(createPile(40), surface, fixed)).toEqual([])
  })

  it('should drop more crumbs from a deeper pile', () => {
    const deep = landAt(landAt(pile, 18, 6), 18, 6)

    expect(shakeOff(deep, surface, fixed).length).toBeGreaterThan(shakeOff(pile, surface, fixed).length)
  })
})

describe('shakeOff lean', () => {
  const surface = { left: 100, top: 200 }
  const pile = landAt(createPile(40), 18, 6)
  const fixed = () => 0.5

  it('should throw the crumbs toward the side the phone leans', () => {
    expect(shakeOff(pile, surface, fixed, 1).every(c => c.vx > 0)).toBe(true)
    expect(shakeOff(pile, surface, fixed, -1).every(c => c.vx < 0)).toBe(true)
  })
})

describe('slidePile', () => {
  const level = () => Array(10).fill(4)
  const total = p => p.reduce((a, b) => a + b, 0)

  it('should leave the snow alone on a phone held almost straight', () => {
    expect(slidePile(level(), 0.05, 0.1).pile).toEqual(level())
  })

  it('should move the snow toward the lower side', () => {
    const { pile } = slidePile(level(), 0.6, 0.5)

    expect(pile[9]).toBeGreaterThanOrEqual(pile[0])
    expect(pile[0]).toBeLessThan(4)
  })

  it('should spill snow off the lower edge', () => {
    const { pile, spilled } = slidePile(level(), 0.6, 0.5)

    expect(spilled).toBeGreaterThan(0)
    expect(total(pile) + spilled).toBeCloseTo(total(level()))
  })

  it('should slide the other way when the phone leans the other way', () => {
    const { pile } = slidePile(level(), -0.6, 0.5)

    expect(pile[9]).toBeLessThan(4)
  })

  it('should slide faster the more the phone leans', () => {
    expect(slidePile(level(), 0.9, 0.01).spilled).toBeGreaterThan(slidePile(level(), 0.3, 0.01).spilled)
  })
})
