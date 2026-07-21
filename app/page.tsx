import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export default async function HomePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: orgs } = await supabase
    .from('organizations')
    .select('id, slug, name, logo_url, city, primary_color')
    .order('created_at', { ascending: false })
    .limit(24)

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10">
      <header className="mb-12 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-700/70">
            Sorteos
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
            Comunidades y eventos
          </h1>
          <p className="mt-3 max-w-xl text-slate-600">
            Crea tu comunidad, organiza eventos y realiza sorteos con ruleta en vivo.
          </p>
        </div>
        <div className="flex gap-3">
          {user ? (
            <Link href="/dashboard" className="btn-primary">
              Ir al dashboard
            </Link>
          ) : (
            <Link href="/auth/login" className="btn-primary">
              Iniciar sesión
            </Link>
          )}
        </div>
      </header>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Comunidades</h2>
        {!orgs?.length ? (
          <div className="card-surface p-8 text-center text-slate-600">
            Aún no hay comunidades. Inicia sesión y crea la primera.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {orgs.map((org) => (
              <Link
                key={org.id}
                href={`/${org.slug}`}
                className="card-surface block overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div
                  className="h-2 w-full"
                  style={{ background: org.primary_color || '#0ea5e9' }}
                />
                <div className="flex items-center gap-3 p-4">
                  {org.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={org.logo_url}
                      alt=""
                      className="h-12 w-12 rounded-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white"
                      style={{ background: org.primary_color || '#0ea5e9' }}
                    >
                      {org.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-slate-900">{org.name}</p>
                    <p className="text-sm text-slate-500">
                      /{org.slug}
                      {org.city ? ` · ${org.city}` : ''}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
