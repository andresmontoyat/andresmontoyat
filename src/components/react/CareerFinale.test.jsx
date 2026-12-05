import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import CareerFinale from './CareerFinale'

const SUMMARY = {
  years: 19,
  roles: 11,
  groups: [
    { id: 'languages', label: { en: 'Languages', es: 'Lenguajes' }, items: ['Java', 'Kotlin'] },
    { id: 'data', label: { en: 'Data & messaging', es: 'Datos y mensajería' }, items: ['Kafka'] },
  ],
}

describe('CareerFinale', () => {
  it('should summarize years, roles and the grouped stack', () => {
    render(<CareerFinale summary={SUMMARY} lang="en" onClose={() => {}} />)

    expect(screen.getByRole('dialog')).toHaveTextContent('19 years')
    expect(screen.getByRole('dialog')).toHaveTextContent('11 roles')
    expect(screen.getByText('Languages')).toBeInTheDocument()
    expect(screen.getByText('Java · Kotlin')).toBeInTheDocument()
  })

  it('should link the cv of the current language and the contact section', () => {
    render(<CareerFinale summary={SUMMARY} lang="es" onClose={() => {}} />)

    expect(screen.getByRole('link', { name: /descargar cv/i })).toHaveAttribute('href', '/CarlosMontoya_CV_ES.pdf')
    expect(screen.getByRole('link', { name: /contactar/i })).toHaveAttribute('href', '/es/#contact')
  })

  it('should close when the player keeps exploring', () => {
    const onClose = vi.fn()
    render(<CareerFinale summary={SUMMARY} lang="en" onClose={onClose} />)

    fireEvent.click(screen.getByRole('button', { name: /keep exploring/i }))

    expect(onClose).toHaveBeenCalled()
  })
})
