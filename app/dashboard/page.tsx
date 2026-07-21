import Link from 'next/link'
import { requireDashboard } from '@/lib/dashboard'
import { createClient } from '@/lib/supabase/server'

export default async function DashboardHomePage() {
  const { organization, role } = await requireDashboard()
  const supabase = await createClient()

  const { data: events } = await supabase
    .from('events')
    .select('id')
    .eq('organization_id', organization.id)

  const eventIds = (events ?? []).map((e) => e.id)

  const [{ count: eventsCount }, { count: participantsCount }, { count: prizesCount }, { count: membersCount }] =
    await Promise.all([
      supabase
        .from('events')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', organization.id),
      eventIds.length
        ? supabase
            .from('participants')
            .select('*', { count: 'exact', head: true })
            .in('event_id', eventIds)
        : Promise.resolve({ count: 0 }),
      eventIds.length
        ? supabase
            .from('prizes')
            .select('*', { count: 'exact', head: true })
            .in('event_id', eventIds)
        : Promise.resolve({ count: 0 }),
      supabase
        .from('organization_members')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', organization.id),
    ])

  const cards = [
    { label: 'Eventos', value: eventsCount ?? 0, href: '/dashboard/events' },
    { label: 'Participantes', value: participantsCount ?? 0, href: '/dashboard/participants' },
    { label: 'Premios', value: prizesCount ?? 0, href: '/dashboard/prizes' },
    { label: 'Administradores', value: membersCount ?? 0, href: '/dashboard/admins' },
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Resumen</h1>
      <p className="mt-1 text-slate-600">
        Bienvenido a {organization.name}. Tu rol: <strong>{role}</strong>.
      </p>

      {organization.banner_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={organization.banner_url}
          alt=""
          className="mt-6 h-40 w-full rounded-xl object-cover"
        />
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="card-surface p-5 transition hover:-translate-y-0.5"
          >
            <p className="text-sm text-slate-500">{card.label}</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{card.value}</p>
          </Link>
        ))}
      </div>

      <div className="card-surface mt-8 p-5">
        <p className="font-semibold text-slate-900">Enlace público</p>
        <p className="mt-1 font-mono text-sky-700">/{organization.slug}</p>
        <Link href={`/${organization.slug}`} className="btn-primary mt-4 inline-flex">
          Abrir comunidad
        </Link>
      </div>
    </div>
  )
}
