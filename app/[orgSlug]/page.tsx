import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { ThemeProvider } from '@/components/theme/ThemeProvider'
import type { Organization, Event } from '@/lib/types'

export default async function OrgPublicPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>
}) {
  const { orgSlug } = await params
  const supabase = await createClient()

  const { data: org } = await supabase
    .from('organizations')
    .select('*')
    .eq('slug', orgSlug)
    .maybeSingle()

  if (!org) notFound()

  const organization = org as Organization

  const { data: events } = await supabase
    .from('events')
    .select('*')
    .eq('organization_id', organization.id)
    .eq('active', true)
    .order('start_date', { ascending: true })

  return (
    <ThemeProvider organization={organization}>
      <main className="mx-auto min-h-screen max-w-3xl px-4 py-10">
        <header className="text-center">
          {organization.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={organization.logo_url}
              alt=""
              className="mx-auto h-20 w-20 rounded-full object-cover"
            />
          ) : (
            <div
              className="mx-auto flex h-20 w-20 items-center justify-center rounded-full text-3xl font-bold text-white"
              style={{ background: organization.primary_color }}
            >
              {organization.name.slice(0, 1)}
            </div>
          )}
          <h1 className="mt-4 text-4xl font-bold text-slate-900">{organization.name}</h1>
          <p className="mt-2 text-slate-600">
            {[organization.city, organization.country].filter(Boolean).join(', ')}
          </p>
        </header>

        {organization.banner_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={organization.banner_url}
            alt=""
            className="mt-8 h-48 w-full rounded-2xl object-cover"
          />
        )}

        <section className="mt-10">
          <h2 className="text-lg font-semibold text-slate-800">Eventos activos</h2>
          <div className="mt-4 space-y-3">
            {!events?.length && (
              <div className="card-surface p-6 text-slate-600">No hay eventos activos.</div>
            )}
            {(events as Event[] | null)?.map((ev) => (
              <Link
                key={ev.id}
                href={`/${organization.slug}/e/${ev.slug}`}
                className="card-surface block p-5 transition hover:-translate-y-0.5"
              >
                <p className="font-semibold text-slate-900">{ev.name}</p>
                <p className="text-sm text-slate-500">
                  {ev.city || organization.city}
                  {ev.organizer_name ? ` · ${ev.organizer_name}` : ''}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <div className="mt-8 text-center">
          <Link href="/" className="text-sm text-sky-700 hover:underline">
            ← Todas las comunidades
          </Link>
        </div>
      </main>
    </ThemeProvider>
  )
}
