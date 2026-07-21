'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Event, Participant } from '@/lib/types'
import { canManageParticipants, canValidateRegistrations } from '@/lib/permissions'

export function ParticipantsManager({
  organizationId,
  role,
}: {
  organizationId: string
  role: string
}) {
  const canManage = canManageParticipants(role as 'owner' | 'admin' | 'moderator')
  const canValidate = canValidateRegistrations(role as 'owner' | 'admin' | 'moderator')
  const [events, setEvents] = useState<Event[]>([])
  const [eventId, setEventId] = useState('')
  const [participants, setParticipants] = useState<Participant[]>([])
  const [search, setSearch] = useState('')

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

  async function load(eid: string) {
    if (!eid) return
    const supabase = createClient()
    const { data } = await supabase
      .from('participants')
      .select('*')
      .eq('event_id', eid)
      .order('created_at', { ascending: false })
    setParticipants((data as Participant[]) ?? [])
  }

  useEffect(() => {
    void load(eventId)
    if (!eventId) return
    const supabase = createClient()
    const channel = supabase
      .channel(`dash-participants-${eventId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'participants', filter: `event_id=eq.${eventId}` },
        () => void load(eventId),
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [eventId])

  async function setStatus(id: string, status: Participant['status']) {
    if (!canValidate) return
    const supabase = createClient()
    await supabase.from('participants').update({ status }).eq('id', id)
    await load(eventId)
  }

  async function remove(id: string) {
    if (!canManage) return
    const supabase = createClient()
    await supabase.from('participants').delete().eq('id', id)
    await load(eventId)
  }

  const filtered = participants.filter((p) =>
    p.username.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Participantes</h1>
      <p className="mt-1 text-slate-600">Registros por evento. Moderadores pueden validar estados.</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <select
          className="input-field w-auto min-w-[200px]"
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
        >
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name}
            </option>
          ))}
        </select>
        <input
          className="input-field min-w-[180px] flex-1"
          placeholder="Buscar entrenador…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <p className="mt-3 text-sm text-slate-500">{filtered.length} participantes</p>

      <div className="mt-4 space-y-2">
        {filtered.map((p) => (
          <div key={p.id} className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-semibold">{p.username}</p>
              <p className="text-sm text-slate-500">
                {p.team} · {p.status}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {canValidate && p.status === 'pending' && (
                <button
                  type="button"
                  className="rounded-full border px-3 py-1 text-sm"
                  onClick={() => void setStatus(p.id, 'active')}
                >
                  Validar
                </button>
              )}
              {canManage && (
                <>
                  <button
                    type="button"
                    className="rounded-full border px-3 py-1 text-sm"
                    onClick={() => void setStatus(p.id, 'discarded')}
                  >
                    Descartar
                  </button>
                  <button
                    type="button"
                    className="rounded-full border border-red-200 px-3 py-1 text-sm text-red-600"
                    onClick={() => void remove(p.id)}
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
