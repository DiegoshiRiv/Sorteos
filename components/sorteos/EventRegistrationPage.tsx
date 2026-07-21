'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Event, Organization, Prize } from '@/lib/types'
import { ThemeProvider, useOrgTheme } from '@/components/theme/ThemeProvider'
import { RegistrationForm } from '@/components/sorteos/RegistrationForm'
import { useEventParticipants } from '@/hooks/useEventParticipants'

function EventBody({
  organization,
  event,
  prizes,
}: {
  organization: Organization
  event: Event
  prizes: Prize[]
}) {
  const theme = useOrgTheme()
  const router = useRouter()
  const { register, isAlreadyRegistered, activePlayers, loading } = useEventParticipants(event.id)

  return (
    <main className="mx-auto min-h-screen max-w-lg px-4 py-8">
      <header className="mb-6 text-center">
        {theme.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={theme.logoUrl} alt="" className="mx-auto h-16 w-16 rounded-full object-cover" />
        ) : (
          <div
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full text-2xl font-bold text-white"
            style={{ background: theme.primary }}
          >
            {organization.name.slice(0, 1)}
          </div>
        )}
        <p className="mt-3 text-sm font-semibold uppercase tracking-widest text-slate-500">
          {organization.name}
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">{event.name}</h1>
        {event.description && <p className="mt-2 text-slate-600">{event.description}</p>}
        <p className="mt-1 text-sm text-slate-500">
          {[event.city, event.organizer_name].filter(Boolean).join(' · ')}
        </p>
      </header>

      {event.banner_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={event.banner_url}
          alt=""
          className="mb-6 h-36 w-full rounded-xl object-cover"
        />
      )}

      {!event.active && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Este evento no está activo para registros nuevos.
        </div>
      )}

      {loading ? (
        <p className="text-center text-slate-500">Cargando…</p>
      ) : (
        <RegistrationForm
          eventName={event.name}
          alreadyRegistered={isAlreadyRegistered()}
          onRegister={register}
          onViewRoulette={() => router.push(`/${organization.slug}/e/${event.slug}/ruleta`)}
        />
      )}

      <div className="card-surface mt-6 p-4">
        <p className="font-semibold text-slate-800">En juego: {activePlayers.length}</p>
        {prizes.length > 0 && (
          <ul className="mt-2 space-y-1 text-sm text-slate-600">
            {prizes.map((p) => (
              <li key={p.id}>
                🎁 {p.name} ×{p.quantity}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 flex justify-center gap-4 text-sm">
        <Link href={`/${organization.slug}`} className="text-sky-700 hover:underline">
          ← Comunidad
        </Link>
        <Link
          href={`/${organization.slug}/e/${event.slug}/ruleta`}
          className="text-sky-700 hover:underline"
        >
          Ruleta
        </Link>
      </div>
    </main>
  )
}

export function EventRegistrationPage({
  organization,
  event,
  prizes,
}: {
  organization: Organization
  event: Event
  prizes: Prize[]
}) {
  return (
    <ThemeProvider organization={organization}>
      <EventBody organization={organization} event={event} prizes={prizes} />
    </ThemeProvider>
  )
}
