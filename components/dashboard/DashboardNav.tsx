'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Organization, OrgRole } from '@/lib/types'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/dashboard', label: 'Resumen' },
  { href: '/dashboard/events', label: 'Eventos' },
  { href: '/dashboard/participants', label: 'Participantes' },
  { href: '/dashboard/prizes', label: 'Premios' },
  { href: '/dashboard/admins', label: 'Administradores' },
  { href: '/dashboard/settings', label: 'Configuración' },
]

export function DashboardNav({
  organization,
  role,
  email,
}: {
  organization: Organization
  role: OrgRole
  email: string | null
}) {
  const pathname = usePathname()
  const router = useRouter()

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  return (
    <header className="border-b border-sky-100 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          {organization.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={organization.logo_url}
              alt=""
              className="h-10 w-10 rounded-full object-cover"
            />
          ) : (
            <div
              className="flex h-10 w-10 items-center justify-center rounded-full font-bold text-white"
              style={{ background: organization.primary_color }}
            >
              {organization.name.slice(0, 1)}
            </div>
          )}
          <div>
            <p className="font-semibold text-slate-900">{organization.name}</p>
            <p className="text-xs text-slate-500">
              {role} · {email}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/${organization.slug}`}
            className="rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
          >
            Ver sitio
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
          >
            Salir
          </button>
        </div>
      </div>
      <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
        {LINKS.map((link) => {
          const active =
            link.href === '/dashboard'
              ? pathname === '/dashboard'
              : pathname.startsWith(link.href)
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition',
                active
                  ? 'bg-[var(--org-primary)] text-white'
                  : 'text-slate-600 hover:bg-sky-50',
              )}
            >
              {link.label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}
