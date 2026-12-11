# Seasonal Effects Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Snow at Christmas, falling leaves at Halloween and confetti on 16 April, as a discreet canvas overlay with an on/off button beside the theme toggle, plus a dev-only season picker.

**Architecture:** Pure season and particle logic in `src/seasonal/`. A `SeasonToggle` React component inside the existing Nav island resolves the season on mount, renders the button and portals one fixed, click-through canvas into the body.

**Tech Stack:** Astro, React 18, Vitest + Testing Library, Tailwind.

**Spec:** `docs/superpowers/specs/2026-12-10-seasonal-effects-design.md`

## Global Constraints

- Windows (local date, inclusive): christmas 1 Dec – 6 Jan; halloween 24 – 31 Oct; birthday 16 Apr.
- Storage keys: `cam-season-off` (value = hidden season), `cam-season-dev` (dev override). All storage access in try/catch.
- `prefers-reduced-motion: reduce` → no canvas.
- Dev picker and `?season=` exist only under `import.meta.env.DEV`.
- No inline scripts (CSP): everything ships in the Nav island bundle.
- Canvas: `position: fixed; inset: 0; pointer-events: none; aria-hidden`.
- Commits GPG-signed, no AI attribution; `src/config/features.js` never committed.

## Review Focus

- Year wrap: 31 Dec and 1 Jan are Christmas; 7 Jan is not → `season.test.js`.
- Off switch for one season must not hide another → `SeasonToggle.test.jsx`.
- Invalid override value (`?season=foo`, stale storage) falls back to the date → `season.test.js`.
- Window resize keeps particles inside the viewport → `particles.test.js` (step wraps to bounds).
- Server render outputs nothing (no hydration mismatch) → `SeasonToggle.test.jsx` with `renderToString`.

---

### Task 1: Season resolution

**Files:** Create `src/seasonal/season.js`, `src/seasonal/season.test.js`

**Interfaces — Produces:**
- `SEASONS = ['christmas', 'halloween', 'birthday']`
- `seasonFor(date: Date) → 'christmas'|'halloween'|'birthday'|null`
- `resolveSeason(date: Date, override: string|null) → season|null` — override `'off'` → null, a valid season → it, anything else → `seasonFor(date)`.

- [ ] Tests: Dec 1, Dec 31, Jan 1, Jan 6 → christmas; Nov 30, Jan 7 → null; Oct 24, Oct 31 → halloween; Oct 23, Nov 1 → null; Apr 16 → birthday; Apr 15, Apr 17 → null; override 'halloween' in June → halloween; 'off' in December → null; 'foo' in December → christmas.
- [ ] Run `npx vitest run src/seasonal/season.test.js` → FAIL, then implement, then PASS.

### Task 2: Particles

**Files:** Create `src/seasonal/particles.js`, `src/seasonal/particles.test.js`

**Interfaces — Produces:**
- `createParticles(season, { w, h }, rand = Math.random) → Particle[]` (count scales with area, max 60, min 20)
- `stepParticles(particles, dt, { w, h }) → Particle[]` — new array; a particle past the bottom re-enters at the top, x wraps horizontally.
- `drawParticles(ctx, particles, season)` — snow: white circles; leaves: rotated ellipses in ambers/browns; confetti: small rotated rects in brand colours.

- [ ] Tests: count within [20, 60]; deterministic with fixed `rand`; step moves y down; particle below `h` comes back above 0; x stays within [0, w] after wrap.
- [ ] Run, fail, implement, pass.

### Task 3: Toggle, canvas, dev picker, Nav wiring

**Files:** Create `src/components/react/SeasonToggle.jsx`, `SeasonToggle.test.jsx`; modify `Nav.jsx` (beside both `<ThemeToggle>`), `src/i18n/translations.js` (`nav.seasonHide`, `nav.seasonShow`, en + es).

**Interfaces — Consumes:** Tasks 1 and 2.

- [ ] Tests (fake timers / fixed `now` prop): renders nothing on server; renders nothing outside a season; in December shows the button labelled `seasonHide` and a canvas; click hides the canvas and stores `cam-season-off=christmas`; stored `cam-season-off=halloween` does not hide christmas; reduced motion → button but no canvas; dev picker changes season and stores `cam-season-dev`.
- [ ] Implement, run full `npx vitest run`, `npm run lint` on new files, build with the committed `features.js` (CSP check).
- [ ] Commit `feat(site): seasonal snow, leaves and birthday confetti`.
