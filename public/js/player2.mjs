// Player 2 lock: the consoles and IDs stay hidden until the visitor wins a game of Simon in a popup pad.
// Unlocking is remembered for the session. Copy comes from data-* attributes on this script's tag.
import { createSimon } from './simon.mjs'

const STORE = 'p2-unlocked'
const LIT = 380
const GAP = 160
const KEYMAP = { a: 'A', b: 'B', x: 'X', y: 'Y' }
const wait = ms => new Promise((r) => { setTimeout(r, ms) })

function init() {
  const root = document.getElementById('player-2')
  if (!root) return
  const copy = document.querySelector('script[src="/js/player2.mjs"]')?.dataset ?? {}
  const q = s => root.querySelector(s)
  const lock = q('[data-p2-lock]'); const pad = q('[data-p2-pad]'); const prize = q('[data-p2-prize]')
  const won = q('[data-p2-won]'); const status = q('[data-p2-status]'); const play = q('[data-p2-play]')
  const keys = [...root.querySelectorAll('[data-p2-key]')]
  const simon = createSimon()
  let listening = false

  const say = (text, n, total) => { status.textContent = (text || '').replace('{n}', n).replace('{total}', total) }
  const enable = (on) => { listening = on; keys.forEach(el => el.toggleAttribute('disabled', !on)) }
  const light = async (k) => {
    const el = keys.find(b => b.dataset.p2Key === k)
    el.classList.add('on'); await wait(LIT); el.classList.remove('on'); await wait(GAP)
  }
  const show = async (seq) => {
    enable(false)
    say(copy.watch, seq.length, 5)
    await wait(450)
    await seq.reduce((done, k) => done.then(() => light(k)), Promise.resolve())
    if (!pad.open) return
    say(copy.turn, seq.length, 5)
    enable(true)
  }
  function unlock() {
    lock.hidden = true; prize.hidden = false; won.hidden = false; pad.close()
    root.scrollIntoView({ block: 'start' })
    try { sessionStorage.setItem(STORE, '1') } catch { /* storage blocked: unlock lasts this view */ }
  }
  function lockUp() {
    lock.hidden = false; prize.hidden = true; won.hidden = true
    try { sessionStorage.removeItem(STORE) } catch { /* nothing stored to clear */ }
  }
  const press = (k) => {
    if (!listening) return
    light(k)
    const result = simon.press(k)
    if (result === 'fail') { enable(false); say(copy.fail); play.textContent = play.dataset.retry; play.hidden = false; play.focus() }
    if (result === 'next') show(simon.sequence())
    if (result === 'won') { enable(false); setTimeout(unlock, LIT) }
  }

  let isOpen = false
  try { isOpen = !!sessionStorage.getItem(STORE) } catch { /* fall through to locked */ }
  if (isOpen) { lock.hidden = true; won.hidden = false } else lockUp()

  q('[data-p2-start]').addEventListener('click', () => {
    enable(false); say(''); play.hidden = false; pad.showModal(); play.focus()
  })
  play.addEventListener('click', () => { play.hidden = true; show(simon.start()) })
  pad.addEventListener('click', (e) => {
    if (e.target === pad) { pad.close(); return }
    const b = e.target.closest('[data-p2-key]')
    if (b) press(b.dataset.p2Key)
  })
  pad.addEventListener('close', () => enable(false))
  q('[data-p2-hide]').addEventListener('click', () => { lockUp(); q('[data-p2-start]').focus() })
  document.addEventListener('keydown', (e) => {
    const k = KEYMAP[e.key?.toLowerCase()]
    if (k && pad.open) { e.preventDefault(); press(k) }
  })
}

init()
