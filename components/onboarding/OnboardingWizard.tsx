'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { slugify } from '@/lib/utils'

const STEPS = ['Nombre', 'Logo', 'Banner', 'Ciudad', 'Colores'] as const

export function OnboardingWizard({ userId }: { userId: string }) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [bannerFile, setBannerFile] = useState<File | null>(null)
  const [city, setCity] = useState('')
  const [country, setCountry] = useState('MX')
  const [primary, setPrimary] = useState('#0ea5e9')
  const [secondary, setSecondary] = useState('#0369a1')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const slug = useMemo(() => slugify(name) || 'mi-comunidad', [name])

  async function upload(bucket: string, file: File, orgSlug: string) {
    const supabase = createClient()
    const ext = file.name.split('.').pop() || 'png'
    const path = `${orgSlug}/${Date.now()}.${ext}`
    const { error: upErr } = await supabase.storage.from(bucket).upload(path, file, {
      upsert: true,
    })
    if (upErr) throw upErr
    const { data } = supabase.storage.from(bucket).getPublicUrl(path)
    return data.publicUrl
  }

  async function finish() {
    setError('')
    setLoading(true)
    try {
      const supabase = createClient()
      let logo_url: string | null = null
      let banner_url: string | null = null
      if (logoFile) logo_url = await upload('org-logos', logoFile, slug)
      if (bannerFile) banner_url = await upload('org-banners', bannerFile, slug)

      const { data, error: insertErr } = await supabase
        .from('organizations')
        .insert({
          name: name.trim(),
          slug,
          city: city.trim() || null,
          country: country.trim() || null,
          primary_color: primary,
          secondary_color: secondary,
          logo_url,
          banner_url,
          created_by: userId,
        })
        .select('slug')
        .single()

      if (insertErr) throw insertErr
      router.push('/dashboard')
      router.refresh()
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la comunidad')
    } finally {
      setLoading(false)
    }
  }

  function next() {
    if (step === 0 && !name.trim()) {
      setError('Escribe el nombre de tu comunidad')
      return
    }
    setError('')
    if (step === STEPS.length - 1) {
      void finish()
      return
    }
    setStep((s) => s + 1)
  }

  return (
    <div className="card-surface mx-auto max-w-lg p-8">
      <p className="text-sm font-semibold uppercase tracking-widest text-sky-700/70">
        Paso {step + 1} de {STEPS.length}
      </p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Crea tu comunidad</h1>
      <p className="mt-1 text-slate-600">{STEPS[step]}</p>

      <div className="mt-4 flex gap-1">
        {STEPS.map((_, i) => (
          <div
            key={STEPS[i]}
            className="h-1.5 flex-1 rounded-full"
            style={{
              background: i <= step ? 'var(--org-primary)' : '#e2e8f0',
            }}
          />
        ))}
      </div>

      <div className="mt-8 space-y-4">
        {step === 0 && (
          <>
            <label className="block text-sm font-medium text-slate-700">
              Nombre de la comunidad
              <input
                className="input-field mt-1"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="GDL Pokémon"
                autoFocus
              />
            </label>
            <p className="text-sm text-slate-500">
              URL: <span className="font-mono text-sky-700">/{slug}</span>
            </p>
          </>
        )}
        {step === 1 && (
          <label className="block text-sm font-medium text-slate-700">
            Logo (opcional)
            <input
              className="mt-2 block w-full text-sm"
              type="file"
              accept="image/*"
              onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
            />
          </label>
        )}
        {step === 2 && (
          <label className="block text-sm font-medium text-slate-700">
            Banner (opcional)
            <input
              className="mt-2 block w-full text-sm"
              type="file"
              accept="image/*"
              onChange={(e) => setBannerFile(e.target.files?.[0] ?? null)}
            />
          </label>
        )}
        {step === 3 && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Ciudad
              <input
                className="input-field mt-1"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Guadalajara"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              País
              <input
                className="input-field mt-1"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="MX"
              />
            </label>
          </div>
        )}
        {step === 4 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Color principal
              <input
                className="mt-2 h-12 w-full cursor-pointer"
                type="color"
                value={primary}
                onChange={(e) => setPrimary(e.target.value)}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Color secundario
              <input
                className="mt-2 h-12 w-full cursor-pointer"
                type="color"
                value={secondary}
                onChange={(e) => setSecondary(e.target.value)}
              />
            </label>
            <div
              className="col-span-full rounded-xl p-6 text-white"
              style={{ background: `linear-gradient(135deg, ${primary}, ${secondary})` }}
            >
              Vista previa · {name || 'Tu comunidad'}
            </div>
          </div>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      <div className="mt-8 flex justify-between gap-3">
        <button
          type="button"
          className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-40"
          disabled={step === 0 || loading}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
        >
          Atrás
        </button>
        <button type="button" className="btn-primary" disabled={loading} onClick={next}>
          {loading ? 'Creando…' : step === STEPS.length - 1 ? 'Crear comunidad' : 'Siguiente'}
        </button>
      </div>
    </div>
  )
}
