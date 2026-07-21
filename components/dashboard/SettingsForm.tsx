'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Organization } from '@/lib/types'
import { canEditSettings } from '@/lib/permissions'

export function SettingsForm({
  organization,
  role,
}: {
  organization: Organization
  role: string
}) {
  const canEdit = canEditSettings(role as 'owner' | 'admin' | 'moderator')
  const router = useRouter()
  const [form, setForm] = useState({
    name: organization.name,
    city: organization.city ?? '',
    country: organization.country ?? '',
    primary_color: organization.primary_color,
    secondary_color: organization.secondary_color,
    logo_url: organization.logo_url ?? '',
    banner_url: organization.banner_url ?? '',
    background_image: organization.background_image ?? '',
  })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function upload(bucket: string, file: File) {
    const supabase = createClient()
    const ext = file.name.split('.').pop() || 'png'
    const path = `${organization.slug}/${Date.now()}.${ext}`
    const { error: upErr } = await supabase.storage.from(bucket).upload(path, file, { upsert: true })
    if (upErr) throw upErr
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!canEdit) return
    setLoading(true)
    setError('')
    setMessage('')
    const supabase = createClient()
    const { error: err } = await supabase
      .from('organizations')
      .update({
        name: form.name.trim(),
        city: form.city.trim() || null,
        country: form.country.trim() || null,
        primary_color: form.primary_color,
        secondary_color: form.secondary_color,
        logo_url: form.logo_url || null,
        banner_url: form.banner_url || null,
        background_image: form.background_image || null,
      })
      .eq('id', organization.id)
    setLoading(false)
    if (err) {
      setError(err.message)
      return
    }
    setMessage('Guardado. Los cambios se reflejan en toda la app.')
    router.refresh()
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Configuración</h1>
      <p className="mt-1 text-slate-600">Personaliza la identidad visual de tu comunidad.</p>

      <form onSubmit={save} className="card-surface mt-6 grid gap-4 p-5 sm:grid-cols-2">
        <label className="block text-sm font-medium sm:col-span-2">
          Nombre
          <input
            className="input-field mt-1"
            disabled={!canEdit}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <label className="block text-sm font-medium">
          Ciudad
          <input
            className="input-field mt-1"
            disabled={!canEdit}
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
        </label>
        <label className="block text-sm font-medium">
          País
          <input
            className="input-field mt-1"
            disabled={!canEdit}
            value={form.country}
            onChange={(e) => setForm({ ...form, country: e.target.value })}
          />
        </label>
        <label className="block text-sm font-medium">
          Color principal
          <input
            type="color"
            className="mt-2 h-12 w-full"
            disabled={!canEdit}
            value={form.primary_color}
            onChange={(e) => setForm({ ...form, primary_color: e.target.value })}
          />
        </label>
        <label className="block text-sm font-medium">
          Color secundario
          <input
            type="color"
            className="mt-2 h-12 w-full"
            disabled={!canEdit}
            value={form.secondary_color}
            onChange={(e) => setForm({ ...form, secondary_color: e.target.value })}
          />
        </label>

        {canEdit && (
          <>
            <label className="block text-sm font-medium">
              Subir logo
              <input
                type="file"
                accept="image/*"
                className="mt-2 block w-full text-sm"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  try {
                    const url = await upload('org-logos', file)
                    setForm((f) => ({ ...f, logo_url: url }))
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Error al subir logo')
                  }
                }}
              />
            </label>
            <label className="block text-sm font-medium">
              Subir banner
              <input
                type="file"
                accept="image/*"
                className="mt-2 block w-full text-sm"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  try {
                    const url = await upload('org-banners', file)
                    setForm((f) => ({ ...f, banner_url: url }))
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Error al subir banner')
                  }
                }}
              />
            </label>
            <label className="block text-sm font-medium sm:col-span-2">
              Subir fondo
              <input
                type="file"
                accept="image/*"
                className="mt-2 block w-full text-sm"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  try {
                    const url = await upload('org-backgrounds', file)
                    setForm((f) => ({ ...f, background_image: url }))
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Error al subir fondo')
                  }
                }}
              />
            </label>
          </>
        )}

        {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}
        {message && <p className="text-sm text-emerald-600 sm:col-span-2">{message}</p>}

        {canEdit && (
          <button type="submit" className="btn-primary sm:col-span-2 sm:justify-self-start" disabled={loading}>
            {loading ? 'Guardando…' : 'Guardar cambios'}
          </button>
        )}
      </form>
    </div>
  )
}
