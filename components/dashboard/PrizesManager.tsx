'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Event, Prize } from '@/lib/types'
import { canManageEvents } from '@/lib/permissions'

export function PrizesManager({
  organizationId,
  role,
}: {
  organizationId: string
  role: string
}) {
  const canEdit = canManageEvents(role as 'owner' | 'admin' | 'moderator')
  const [events, setEvents] = useState<Event[]>([])
  const [eventId, setEventId] = useState('')
  const [prizes, setPrizes] = useState<Prize[]>([])
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [error, setError] = useState('')

  useEffect(() => {
    void (async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('events')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false })
      const list = (data as Event[]) ?? []
      setEvents(list)
      if (list[0]) setEventId(list[0].id)
    })()
  }, [organizationId])

  async function loadPrizes(eid: string) {
    if (!eid) return
    const supabase = createClient()
    const { data } = await supabase
      .from('prizes')
      .select('*')
      .eq('event_id', eid)
      .order('order_index')
    setPrizes((data as Prize[]) ?? [])
  }

  useEffect(() => {
    void loadPrizes(eventId)
  }, [eventId])

  async function addPrize(e: React.FormEvent) {
    e.preventDefault()
    if (!canEdit || !eventId) return
    setError('')
    const supabase = createClient()
    const { error: err } = await supabase.from('prizes').insert({
      event_id: eventId,
      name: name.trim(),
      quantity,
      order_index: prizes.length,
    })
    if (err) {
      setError(err.message)
      return
    }
    setName('')
    setQuantity(1)
    await loadPrizes(eventId)
  }

  async function remove(id: string) {
    if (!canEdit) return
    const supabase = createClient()
    await supabase.from('prizes').delete().eq('id', id)
    await loadPrizes(eventId)
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Premios</h1>
      <p className="mt-1 text-slate-600">Premios asociados a cada evento / sorteo.</p>

      <label className="mt-6 block text-sm font-medium">
        Evento
        <select
          className="input-field mt-1"
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
        >
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name}
            </option>
          ))}
        </select>
      </label>

      {canEdit && (
        <form onSubmit={addPrize} className="card-surface mt-4 flex flex-wrap gap-3 p-5">
          <input
            className="input-field min-w-[200px] flex-1"
            placeholder="Nombre del premio"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            className="input-field w-24"
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
          />
          <button type="submit" className="btn-primary">
            Agregar
          </button>
          {error && <p className="w-full text-sm text-red-600">{error}</p>}
        </form>
      )}

      <div className="mt-6 space-y-2">
        {!prizes.length && <p className="text-slate-500">Sin premios en este evento.</p>}
        {prizes.map((p) => (
          <div key={p.id} className="card-surface flex items-center justify-between p-4">
            <div>
              <p className="font-semibold">{p.name}</p>
              <p className="text-sm text-slate-500">Cantidad: {p.quantity}</p>
            </div>
            {canEdit && (
              <button
                type="button"
                className="text-sm text-red-600 hover:underline"
                onClick={() => void remove(p.id)}
              >
                Eliminar
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
