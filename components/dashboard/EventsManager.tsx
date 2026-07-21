'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { slugify } from '@/lib/utils'
import type { Event } from '@/lib/types'
import { canManageEvents } from '@/lib/permissions'

export function EventsManager({
  organizationId,
  orgSlug,
  role,
}: {
  organizationId: string
  orgSlug: string
  role: string
}) {
  const canEdit = canManageEvents(role as 'owner' | 'admin' | 'moderator')
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [organizer, setOrganizer] = useState('')
  const [error, setError] = useState('')

  async function load() {
    const supabase = createClient()
    const { data } = await supabase
      .from('events')
      .select('*')
      .eq('organization_id', organizationId)
      .order('start_date', { ascending: false })
    setEvents((data as Event[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    void load()
  }, [organizationId])

  async function createEvent(e: React.FormEvent) {
    e.preventDefault()
    if (!canEdit) return
    setError('')
    const supabase = createClient()
    const slug = slugify(name)
    const { error: err } = await supabase.from('events').insert({
      organization_id: organizationId,
      name: name.trim(),
      slug,
      city: city.trim() || null,
      organizer_name: organizer.trim() || null,
      active: true,
      start_date: new Date().toISOString(),
      end_date: new Date(Date.now() + 7 * 86400000).toISOString(),
      description: '',
    })
    if (err) {
      setError(err.message)
      return
    }
    setName('')
    setCity('')
    setOrganizer('')
    await load()
  }

  async function toggleActive(ev: Event) {
    if (!canEdit) return
    const supabase = createClient()
    await supabase.from('events').update({ active: !ev.active }).eq('id', ev.id)
    await load()
  }

  async function remove(id: string) {
    if (!canEdit) return
    if (!confirm('¿Eliminar evento y sus participantes?')) return
    const supabase = createClient()
    await supabase.from('events').delete().eq('id', id)
    await load()
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Eventos</h1>
      <p className="mt-1 text-slate-600">Una comunidad puede tener múltiples eventos.</p>

      {canEdit && (
        <form onSubmit={createEvent} className="card-surface mt-6 grid gap-3 p-5 sm:grid-cols-2">
          <input
            className="input-field"
            placeholder="Nombre del evento"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            className="input-field"
            placeholder="Ciudad"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
          <input
            className="input-field sm:col-span-2"
            placeholder="Organizador"
            value={organizer}
            onChange={(e) => setOrganizer(e.target.value)}
          />
          {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}
          <button type="submit" className="btn-primary sm:col-span-2 sm:justify-self-start">
            Crear evento
          </button>
        </form>
      )}

      <div className="mt-6 space-y-3">
        {loading && <p className="text-slate-500">Cargando…</p>}
        {!loading && !events.length && (
          <div className="card-surface p-6 text-slate-600">No hay eventos todavía.</div>
        )}
        {events.map((ev) => (
          <div key={ev.id} className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-semibold text-slate-900">{ev.name}</p>
              <p className="text-sm text-slate-500">
                /{orgSlug}/e/{ev.slug}
                {ev.city ? ` · ${ev.city}` : ''}
                {ev.active ? ' · activo' : ' · inactivo'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/${orgSlug}/e/${ev.slug}`}
                className="rounded-full border px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
              >
                Abrir
              </Link>
              <Link
                href={`/${orgSlug}/e/${ev.slug}/ruleta`}
                className="rounded-full border px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
              >
                Ruleta
              </Link>
              {canEdit && (
                <>
                  <button
                    type="button"
                    className="rounded-full border px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
                    onClick={() => void toggleActive(ev)}
                  >
                    {ev.active ? 'Desactivar' : 'Activar'}
                  </button>
                  <button
                    type="button"
                    className="rounded-full border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
                    onClick={() => void remove(ev.id)}
                  >
                    Eliminar
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
