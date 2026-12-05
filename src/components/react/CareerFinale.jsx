import React, { useEffect, useRef } from 'react'

// The end of the career run: shown over the canvas once every house's host has been talked to.
// It sums up the run and hands the visitor the two things the game was leading to: the CV in the
// current language and the contact section.
const COPY = {
  en: {
    title: '★ Career cleared ★',
    years: n => `${n} years`,
    roles: n => `${n} roles`,
    cv: 'Download CV',
    contact: 'Get in touch',
    close: 'Keep exploring',
  },
  es: {
    title: '★ Carrera completada ★',
    years: n => `${n} años`,
    roles: n => `${n} roles`,
    cv: 'Descargar CV',
    contact: 'Contactar',
    close: 'Seguir explorando',
  },
}

export default function CareerFinale({ summary, lang, onClose }) {
  const copy = COPY[lang] || COPY.en
  const closeRef = useRef(null)
  useEffect(() => { closeRef.current?.focus() }, [])
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="career-finale-title"
      className="absolute inset-0 z-10 flex items-center justify-center bg-ink-950/85 p-4"
    >
      <div className="max-h-full w-full max-w-md overflow-y-auto rounded-lg border border-accent bg-bg p-5 text-text">
        <h2 id="career-finale-title" className="font-pixel text-sm uppercase tracking-[2px] text-accent text-center">
          {copy.title}
        </h2>
        <p className="mt-3 text-center font-mono text-sm">
          {copy.years(summary.years)} · {copy.roles(summary.roles)}
        </p>
        <dl className="mt-4 space-y-2 font-mono text-xs">
          {summary.groups.map(g => (
            <div key={g.id}>
              <dt className="font-bold text-accent">{g.label[lang] || g.label.en}</dt>
              <dd className="text-muted">{g.items.join(' · ')}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <a
            href={`/CarlosMontoya_CV_${lang === 'es' ? 'ES' : 'EN'}.pdf`}
            download
            className="rounded-full bg-accent px-4 py-2 text-xs font-bold text-bg"
          >
            {copy.cv}
          </a>
          <a href={`/${lang === 'es' ? 'es' : 'en'}/#contact`} className="rounded-full border border-accent px-4 py-2 text-xs font-bold text-accent">
            {copy.contact}
          </a>
          <button ref={closeRef} type="button" onClick={onClose} className="rounded-full border border-border px-4 py-2 text-xs text-muted">
            {copy.close}
          </button>
        </div>
      </div>
    </div>
  )
}
