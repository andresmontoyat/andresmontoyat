import React from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { act, fireEvent, render } from '@testing-library/react'
import SeasonDecor, { whoamiFor } from './SeasonDecor'
import translations from '../../i18n/translations'

const t = translations.es
const BIRTHDAY_2026 = new Date(2026, 3, 16, 12)

beforeEach(() => {
  document.body.innerHTML = `
    <figure class="hero-portrait"></figure>
    <span data-season="whoami">${t.hero.whoami}</span>
    <div data-season="candles"></div>`
})

const prop = name => document.querySelector(`[data-season-prop="${name}"]`)
const whoami = () => document.querySelector('[data-season="whoami"]').textContent
const mount = season => render(<SeasonDecor season={season} t={t} now={() => BIRTHDAY_2026} />, {
  container: document.body.appendChild(document.createElement('div')),
})

describe('SeasonDecor', () => {
  it('should put a santa hat on the portrait and move whoami to the north pole at christmas', () => {
    mount('christmas')

    expect(prop('santa-hat')).not.toBeNull()
    expect(whoami()).toBe(t.hero.whoamiXmas)
  })

  it('should put back the original whoami when the season goes', () => {
    const { unmount } = mount('christmas')

    unmount()

    expect(whoami()).toBe(t.hero.whoami)
  })

  it('should hang a web and set a pumpkin by the portrait at halloween', () => {
    mount('halloween')

    expect(prop('web')).not.toBeNull()
    expect(prop('pumpkin')).not.toBeNull()
    expect(whoami()).toBe(t.hero.whoami)
  })

  it('should wear a party hat and light candles on the birthday', () => {
    mount('birthday')

    expect(prop('party-hat')).not.toBeNull()
    expect(prop('candles').dataset.out).toBe('false')
    expect(whoami()).toBe('uptime: 40 años · sin downtime 🎂')
  })

  it('should blow the candles out when the years stat is hovered', () => {
    mount('birthday')

    act(() => { fireEvent.pointerEnter(document.querySelector('[data-season="candles"]')) })

    expect(prop('candles').dataset.out).toBe('true')
  })

  it('should leave the hero alone when an anchor is missing', () => {
    document.body.innerHTML = ''

    expect(() => mount('christmas')).not.toThrow()
  })
})

describe('whoamiFor', () => {
  it('should give no line outside christmas and the birthday', () => {
    expect(whoamiFor('halloween', t, BIRTHDAY_2026)).toBeNull()
  })
})
