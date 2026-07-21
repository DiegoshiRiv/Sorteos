'use client'

import { useState } from 'react'
import type { ParticipantTeam } from '@/lib/types'

const TEAMS: {
  value: ParticipantTeam
  label: string
  color: string
  icon: string
}[] = [
  { value: 'blue', label: 'Sabiduría', color: '#3b82f6', icon: '/teams/articuno.png' },
  { value: 'yellow', label: 'Instinto', color: '#eab308', icon: '/teams/zapdos.png' },
  { value: 'red', label: 'Valor', color: '#ef4444', icon: '/teams/moltres.png' },
]

export function RegistrationForm({
  eventName,
  alreadyRegistered,
  onRegister,
  onViewRoulette,
}: {
  eventName: string
  alreadyRegistered: boolean
  onRegister: (username: string, team: ParticipantTeam) => Promise<void>
  onViewRoulette?: () => void
}) {
  const [username, setUsername] = useState('')
  const [team, setTeam] = useState<ParticipantTeam | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!team) {
      setError('Selecciona un equipo')
      return
    }
    if (username.trim().length < 2) {
      setError('Escribe tu nombre de entrenador')
      return
    }
    setLoading(true)
    try {
      await onRegister(username.trim(), team)
      setDone(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar')
    } finally {
      setLoading(false)
    }
  }

  if (alreadyRegistered || done) {
    return (
      <div className="card-surface p-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/teams/pokebola.png" alt="" className="mx-auto h-16 w-16" />
        <h2 className="mt-4 text-xl font-bold text-slate-900">¡Ya estás registrado!</h2>
        <p className="mt-2 text-slate-600">Espera el sorteo de {eventName}.</p>
        {onViewRoulette && (
          <button type="button" className="btn-primary mt-6" onClick={onViewRoulette}>
            Ver ruleta
          </button>
        )}
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="card-surface space-y-5 p-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Registro</h2>
        <p className="text-sm text-slate-600">{eventName}</p>
      </div>

      <label className="block text-sm font-medium">
        Nombre de entrenador
        <input
          className="input-field mt-1"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Tu nick en Pokémon GO"
          maxLength={32}
          required
        />
      </label>

      <div>
        <p className="mb-2 text-sm font-medium">Equipo</p>
        <div className="grid grid-cols-3 gap-2">
          {TEAMS.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTeam(t.value)}
              className="rounded-xl border-2 p-3 transition"
              style={{
                borderColor: team === t.value ? t.color : '#e2e8f0',
                background: team === t.value ? `${t.color}22` : 'white',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.icon} alt="" className="mx-auto h-12 w-12 object-contain" />
              <span className="mt-2 block text-xs font-semibold">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button type="submit" className="btn-primary w-full" disabled={loading}>
        {loading ? 'Registrando…' : 'Registrarme al sorteo'}
      </button>
    </form>
  )
}
