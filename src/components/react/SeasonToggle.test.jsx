import React from 'react'
import {
  afterEach, beforeEach, describe, expect, it, vi,
} from 'vitest'
import { renderToString } from 'react-dom/server'
import { fireEvent, render, screen } from '@testing-library/react'
import SeasonToggle from './SeasonToggle'
import SeasonCanvas from './SeasonCanvas'
import useSeason, { DEV_KEY, OFF_KEY } from '../../seasonal/useSeason'
import translations from '../../i18n/translations'

const t = translations.en
const DECEMBER = new Date(2026, 11, 10, 12)
const JULY = new Date(2026, 6, 1, 12)

function Harness({ now }) {
  const seasonal = useSeason(() => now)
  const showSeason = seasonal.season && !seasonal.hidden && !seasonal.reduced
  return (
    <>
      <SeasonToggle seasonal={seasonal} t={t} />
      {showSeason && <SeasonCanvas season={seasonal.season} />}
    </>
  )
}

const canvas = () => document.body.querySelector('canvas[data-season]')

function setReducedMotion(reduce) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduce })
}

beforeEach(() => {
  window.localStorage.clear()
  window.history.replaceState(null, '', '/')
  setReducedMotion(false)
})

afterEach(() => {
  delete window.matchMedia
})

describe('SeasonToggle', () => {
  it('should render no season on the server so hydration matches', () => {
    const html = renderToString(<Harness now={DECEMBER} />)

    expect(html).not.toContain(t.nav.seasonHide)
  })

  it('should show no button outside a season', () => {
    render(<Harness now={JULY} />)

    expect(screen.queryByRole('button', { name: t.nav.seasonHide })).not.toBeInTheDocument()
    expect(canvas()).toBeNull()
  })

  it('should snow in december with a button to hide it', () => {
    render(<Harness now={DECEMBER} />)

    expect(screen.getByRole('button', { name: t.nav.seasonHide })).toBeInTheDocument()
    expect(canvas().dataset.season).toBe('christmas')
  })

  it('should hide the snow and remember it when clicked', () => {
    render(<Harness now={DECEMBER} />)

    fireEvent.click(screen.getByRole('button', { name: t.nav.seasonHide }))

    expect(canvas()).toBeNull()
    expect(window.localStorage.getItem(OFF_KEY)).toBe('christmas')
    expect(screen.getByRole('button', { name: t.nav.seasonShow })).toBeInTheDocument()
  })

  it('should not let a hidden halloween hide the christmas snow', () => {
    window.localStorage.setItem(OFF_KEY, 'halloween')

    render(<Harness now={DECEMBER} />)

    expect(canvas()).not.toBeNull()
  })

  it('should keep the button but drop the motion when reduced motion is asked for', () => {
    setReducedMotion(true)

    render(<Harness now={DECEMBER} />)

    expect(screen.getByRole('button', { name: t.nav.seasonHide })).toBeInTheDocument()
    expect(canvas()).toBeNull()
  })

  it('should let the dev picker force a season and remember it', () => {
    render(<Harness now={JULY} />)

    fireEvent.change(screen.getByRole('combobox', { name: 'Season (dev)' }), { target: { value: 'birthday' } })

    expect(canvas().dataset.season).toBe('birthday')
    expect(window.localStorage.getItem(DEV_KEY)).toBe('birthday')
  })

  it('should let the url force a season on the dev server', () => {
    window.history.replaceState(null, '', '/?season=halloween')

    render(<Harness now={JULY} />)

    expect(canvas().dataset.season).toBe('halloween')
  })
})
