import React from 'react'

const ICONS = { christmas: '❄', halloween: '🎃', birthday: '🎂' }
const DEV_CHOICES = ['auto', 'christmas', 'halloween', 'birthday', 'off']

// Dev server only: forces a season to preview it any day of the year. The whole branch is dropped
// from the production bundle because import.meta.env.DEV is false there.
function DevSeasonPicker({ override, onChange }) {
  return (
    <select
      aria-label="Season (dev)"
      value={override || 'auto'}
      onChange={(e) => onChange(e.target.value)}
      className="min-h-[44px] w-16 lg:w-auto rounded-full bg-ink-800 border border-ink-600 text-muted text-xs px-2"
    >
      {DEV_CHOICES.map((c) => <option key={c} value={c}>{c}</option>)}
    </select>
  )
}

// The seasonal on/off button beside the theme toggle. Outside a season it renders nothing.
export default function SeasonToggle({ seasonal, t }) {
  const {
    season, hidden, override, toggle, setOverride,
  } = seasonal
  const label = hidden ? t.nav.seasonShow : t.nav.seasonHide
  return (
    <>
      {import.meta.env.DEV && <DevSeasonPicker override={override} onChange={setOverride} />}
      {season && (
        <button
          type="button"
          onClick={toggle}
          aria-label={label}
          aria-pressed={!hidden}
          title={label}
          className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full text-lg focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand motion-safe:transition-opacity duration-200 ${hidden ? 'opacity-40 hover:opacity-80' : 'opacity-90 hover:opacity-100'}`}
        >
          <span aria-hidden="true">{ICONS[season]}</span>
        </button>
      )}
    </>
  )
}
