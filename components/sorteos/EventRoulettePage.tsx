'use client'

import Link from 'next/link'
import type { Event, Organization } from '@/lib/types'
import { ThemeProvider } from '@/components/theme/ThemeProvider'
import { WinnerRoulette } from '@/components/sorteos/WinnerRoulette'
import { useEventParticipants } from '@/hooks/useEventParticipants'
import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'

function RouletteBody({
  organization,
  event,
}: {
  organization: Organization
  event: Event
}) {
  const { activePlayers, markWinner, refresh } = useEventParticipants(event.id)
  const [canSpin, setCanSpin] = useState(false)

  useEffect(() => {
    void (async () => {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        setCanSpin(false)
        return
      }
      const { data } = await supabase
        .from('organization_members')
        .select('role')
        .eq('organization_id', organization.id)
        .eq('user_id', user.id)
        .maybeSingle()
      setCanSpin(data?.role === 'owner' || data?.role === 'admin')
    })()
  }, [organization.id])

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 py-8">
      <div className="mb-6 text-center">
        <p className="text-sm uppercase tracking-widest text-slate-500">{organization.name}</p>
        <h1 className="text-3xl font-bold text-slate-900">Ruleta · {event.name}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {canSpin ? 'Modo organizador: puedes girar.' : 'Modo espectador.'}
        </p>
      </div>

      <WinnerRoulette
        players={activePlayers}
        canSpin={canSpin}
        onWinner={async (winner) => {
          await markWinner(winner.id, winner.username)
          await refresh()
        }}
      />

      <div className="mt-6 flex justify-center gap-4 text-sm">
        <Link
          href={`/${organization.slug}/e/${event.slug}`}
          className="text-sky-700 hover:underline"
        >
          ← Registro
        </Link>
        <Link href="/dashboard" className="text-sky-700 hover:underline">
          Dashboard
        </Link>
      </div>
    </main>
  )
}

export function EventRoulettePage({
  organization,
  event,
}: {
  organization: Organization
  event: Event
}) {
  return (
    <ThemeProvider organization={organization}>
      <RouletteBody organization={organization} event={event} />
    </ThemeProvider>
  )
}
