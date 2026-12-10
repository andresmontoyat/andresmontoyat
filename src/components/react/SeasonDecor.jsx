import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ageOn } from '../../seasonal/age.js'
import {
  CANDLES, PARTY_HAT, PUMPKIN, SANTA_HAT, runsOf,
} from '../../seasonal/pixelArt.js'

function PixelArt({
  art, px, className = '', style, children,
}) {
  const w = art.rows[0].length
  const h = art.rows.length
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w * px}
      height={h * px}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {runsOf(art.rows).map(r => <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={art.palette[r.c]} />)}
      {children}
    </svg>
  )
}

function useAnchor(selector) {
  const [el, setEl] = useState(null)
  useEffect(() => setEl(document.querySelector(selector)), [selector])
  return el
}

// Swaps the hero's whoami line for the season's and puts the original back when the season goes.
function useWhoami(text) {
  useEffect(() => {
    const el = text && document.querySelector('[data-season="whoami"]')
    if (!el) return undefined
    const original = el.textContent
    el.textContent = text
    return () => { el.textContent = original }
  }, [text])
}

export function whoamiFor(season, t, date) {
  if (season === 'christmas') return t.hero.whoamiXmas
  if (season === 'birthday') return t.hero.whoamiBirthday.replace('{age}', ageOn(date))
  return null
}

const PROP = 'absolute pointer-events-none z-20 drop-shadow-[0_4px_6px_rgba(0,0,0,0.35)]'

// Pupils follow the cursor; moved by attribute so the pointer never re-renders React.
function Pumpkin() {
  const ref = useRef(null)
  useEffect(() => {
    const onMove = (e) => {
      const box = ref.current?.getBoundingClientRect()
      if (!box) return
      const dx = e.clientX - (box.left + box.width / 2)
      const dy = e.clientY - (box.top + box.height / 2)
      const d = Math.hypot(dx, dy) || 1
      ref.current.querySelectorAll('[data-pupil]').forEach((p) => {
        p.setAttribute('transform', `translate(${((dx / d) * 0.45).toFixed(2)} ${((dy / d) * 0.35).toFixed(2)})`)
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])
  return (
    <span ref={ref} data-season-prop="pumpkin" className={PROP} style={{ right: '-30px', bottom: '-38px' }}>
      <PixelArt art={PUMPKIN} px={5} style={{ filter: 'drop-shadow(0 0 8px rgba(251,146,60,0.65))' }}>
        {PUMPKIN.pupils.map(p => <rect key={p.x} data-pupil x={p.x} y={p.y} width={0.8} height={0.8} fill="#431407" />)}
      </PixelArt>
    </span>
  )
}

const WEB = 120
const WEB_ANGLES = [90, 112.5, 135, 157.5, 180].map(a => (a * Math.PI) / 180)
const webPoint = (a, r) => [WEB + Math.cos(a) * r, Math.sin(a) * r]

function Spider() {
  return (
    <g className="season-bob">
      <line x1={72} y1={0} x2={72} y2={64} stroke="rgba(30,41,59,0.6)" strokeWidth={0.6} />
      <g stroke="#111827" strokeWidth={1} fill="none">
        {[-1, 1].map(side => [0, 1, 2, 3].map(i => (
          <polyline key={`${side}-${i}`} points={`72,${64 + i * 1.6} ${72 + side * 6},${60 + i * 2.4} ${72 + side * 9},${64 + i * 3}`} />
        )))}
      </g>
      <ellipse cx={72} cy={66} rx={3.6} ry={4.4} fill="#111827" />
      <circle cx={72} cy={61} r={2.2} fill="#111827" />
    </g>
  )
}

function SpiderWeb() {
  const rings = [22, 44, 68, 94].map(r => WEB_ANGLES.map(a => webPoint(a, r).map(n => n.toFixed(1)).join(',')).join(' '))
  return (
    <svg
      data-season-prop="web"
      width={WEB}
      height={WEB}
      viewBox={`0 0 ${WEB} ${WEB}`}
      aria-hidden="true"
      className="absolute top-0 right-0 z-20 pointer-events-none overflow-visible"
    >
      <g stroke="rgba(30,41,59,0.55)" strokeWidth={0.8} fill="none">
        {WEB_ANGLES.map((a) => {
          const [x, y] = webPoint(a, WEB * 1.05)
          return <line key={a} x1={WEB} y1={0} x2={x} y2={y} />
        })}
        {rings.map(points => <polyline key={points} points={points} />)}
      </g>
      <Spider />
    </svg>
  )
}

const RELIGHT_MS = 2500

// Hovering the years stat blows the candles out; they light again a moment later.
function Candles({ anchor }) {
  const [out, setOut] = useState(false)
  useEffect(() => {
    let timer
    const blow = () => {
      setOut(true)
      clearTimeout(timer)
      timer = setTimeout(() => setOut(false), RELIGHT_MS)
    }
    anchor.addEventListener('pointerenter', blow)
    return () => {
      anchor.removeEventListener('pointerenter', blow)
      clearTimeout(timer)
    }
  }, [anchor])
  return (
    <span data-season-prop="candles" data-out={out} className="absolute left-0 bottom-full mb-1 pointer-events-none" aria-hidden="true">
      <PixelArt art={CANDLES} px={4}>
        {CANDLES.flames.map(x => (out ? (
          <g key={x}>
            {[0, 1, 2].map(i => <circle key={i} className="season-smoke" style={{ animationDelay: `${i * 0.15}s` }} cx={x + 1} cy={1.5} r={0.6} fill="#94a3b8" />)}
          </g>
        ) : (
          <g key={x} className="season-flicker">
            <rect x={x} y={0} width={2} height={2} fill="#fb923c" />
            <rect x={x + 0.5} y={0.8} width={1} height={1.2} fill="#fde047" />
          </g>
        )))}
      </PixelArt>
    </span>
  )
}

function PortraitProps({ season }) {
  if (season === 'christmas') {
    return <span data-season-prop="santa-hat" className={PROP} style={{ left: '27%', top: '8px', transform: 'rotate(-8deg)' }}><PixelArt art={SANTA_HAT} px={6} /></span>
  }
  if (season === 'birthday') {
    return <span data-season-prop="party-hat" className={PROP} style={{ left: '37%', top: '-18px', transform: 'rotate(10deg)' }}><PixelArt art={PARTY_HAT} px={6} /></span>
  }
  if (season === 'halloween') return <><SpiderWeb /><Pumpkin /></>
  return null
}

// The season's props placed on the hero itself: on the portrait, the whoami line and the years stat.
export default function SeasonDecor({ season, t, now = () => new Date() }) {
  const portrait = useAnchor('.hero-portrait')
  const years = useAnchor('[data-season="candles"]')
  useWhoami(whoamiFor(season, t, now()))
  return (
    <>
      {portrait && createPortal(<PortraitProps season={season} />, portrait)}
      {years && season === 'birthday' && createPortal(<Candles anchor={years} />, years)}
    </>
  )
}
