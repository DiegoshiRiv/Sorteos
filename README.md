# Sorteos — SaaS multi-comunidad

Plataforma Next.js + Supabase para que cualquier organizador cree su comunidad, administre eventos y realice sorteos con ruleta.

## Stack

- Next.js 15 (App Router)
- Supabase Auth, Postgres (RLS), Storage
- Cloudflare Pages (preparado)

## Setup local

```bash
npm install
cp .env.example .env.local
# Edita .env.local con tu proyecto Supabase
```

Variables:

```
NEXT_PUBLIC_SUPABASE_URL=https://uxtnwlolwbcrvybzysrd.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Aplica la migración SQL en el SQL Editor de Supabase:

`supabase/migrations/20260720_init_saas.sql`

En Authentication > Providers habilita Email, Google, Discord y Facebook.
Redirect URLs: `http://localhost:3000/auth/callback`

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Rutas

| Ruta | Descripción |
|------|-------------|
| `/` | Directorio de comunidades |
| `/auth/login` | Login OAuth / email |
| `/onboarding` | Wizard crear comunidad |
| `/dashboard/*` | Panel de organización |
| `/:orgSlug` | Sitio público de la comunidad |
| `/:orgSlug/e/:eventSlug` | Registro al evento |
| `/:orgSlug/e/:eventSlug/ruleta` | Ruleta |

## Demo seed

Tras la migración existe `demo-comunidad` / evento `community-day`:

`/demo-comunidad/e/community-day`

## Roles

- **owner** — todo
- **admin** — eventos, sorteos, participantes, premios, invitaciones
- **moderator** — ver y validar registros

## Legacy

El código Vite anterior está en `_legacy/` (referencia). No forma parte del build.
