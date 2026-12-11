# Seasonal effects — design

Status: approved 2026-12-10. Small change.

## Intent

A personal detail, discreet: the site greets a visitor with a light seasonal touch on three dates a year and
otherwise looks exactly as it does today. It must never get in the way of reading the site or of its
Lighthouse scores.

## Seasons

| Season | Window (local date, inclusive) | Effect |
|---|---|---|
| Christmas | 1 Dec – 6 Jan | snow: ~50 small, slow, semi-transparent flakes |
| Halloween | 24 – 31 Oct | dry leaves drifting down, same density and pace |
| Birthday | 16 Apr | soft confetti |

The date is read in the visitor's browser on every visit: the site is static, a build-time date would freeze.

## Goals, non-goals, anti-goals

- Goal: on during the window, off the rest of the year, with no deploy in between.
- Goal: a visitor can switch it off; the choice is remembered per season.
- Non-goal: the game. Not for now.
- Anti-goal: anything that blocks a click, covers text, moves for a visitor who asked for reduced motion,
  or adds a CSP hash.

## Approaches

1. **One canvas overlay owned by a toggle in the nav (picked).** A React component next to the theme toggle
   resolves the season, shows the on/off button only while a season is active, and portals a single
   fixed, `pointer-events: none` canvas into the body. One island that already exists, no inline script,
   one draw loop.
2. CSS-only particles (dozens of animated elements). No JS, but many DOM nodes, no density control per
   viewport and harder to stop cleanly.
3. A separate Astro island per season. Three copies of the same loop for three particle shapes.

## Decisions

- `src/seasonal/season.js`: pure `seasonFor(date)` and `resolveSeason(date, override)`.
- `src/seasonal/particles.js`: pure create/step for each season's particles; drawing kept thin.
- `SeasonToggle.jsx` sits beside `ThemeToggle` in the desktop nav and in the mobile menu; it renders
  nothing outside a season.
- The off switch is stored as `cam-season-off` = the season it hid, so hiding the snow does not hide
  the birthday.
- `prefers-reduced-motion: reduce` → no canvas at all.
- Local preview, dev server only (`import.meta.env.DEV`, dropped from the production bundle): a season
  picker next to the toggle (`auto · christmas · halloween · birthday · off`), remembered in
  `cam-season-dev`, and `?season=<name>` in the URL. Neither exists in production.

## Revision 2026-12-10: richer seasons

After a first look the plain dots read as "poor", so each season got recognisable shapes and moments
of its own. Still decoration only: nothing blocks a click, reduced motion keeps the props but drops
every animation, and the season button hides all of it.

| Season | Falling | On the page | Hidden word |
|---|---|---|---|
| Christmas | 6-arm crystals + soft flakes | snow settles on the hero buttons, portrait and whoami (the cursor brushes it off); a garland under the nav; pixel santa hat on the portrait; whoami `@ North Pole` | `navidad` / `xmas` → aurora |
| Halloween | tumbling maple leaves + a few bats | web and spider on the portrait; pixel pumpkin whose pupils follow the cursor; flashlight on arrival (once per session); the page darkens after 6 s without mouse or scroll, and on waking stays dark 2.5 s then lifts over 3.5 s, always finishing before the idle clock restarts (mouse devices only) | `boo` → bat swarm |
| Birthday (16 Apr) | 3D-flipping confetti | confetti cannons on load; pixel party hat; candles over the years stat that blow out on hover; whoami `uptime: {age} years`, age worked out from 1986-04-16 | `cumple` / `birthday` → more cannons |

The hat, web and pumpkin sit on the desktop portrait, so phones get the falling particles and the
whoami line only.

## Left to the builder

Particle colours per theme, exact sizes and speeds, the icon per season.
