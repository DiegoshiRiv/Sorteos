'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { OrganizationInvite, OrgRole } from '@/lib/types'
import { canManageAdmins } from '@/lib/permissions'

type MemberRow = {
  id: string
  user_id: string
  role: OrgRole
  created_at: string
}

export function AdminsManager({
  organizationId,
  role,
}: {
  organizationId: string
  role: string
}) {
  const canInvite = canManageAdmins(role as OrgRole) || role === 'admin'
  const isOwner = role === 'owner'
  const [members, setMembers] = useState<MemberRow[]>([])
  const [invites, setInvites] = useState<OrganizationInvite[]>([])
  const [email, setEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'admin' | 'moderator'>('admin')
  const [error, setError] = useState('')
  const [inviteLink, setInviteLink] = useState('')

  async function load() {
    const supabase = createClient()
    const [{ data: m }, { data: i }] = await Promise.all([
      supabase
        .from('organization_members')
        .select('id, user_id, role, created_at')
        .eq('organization_id', organizationId)
        .order('created_at'),
      supabase
        .from('organization_invites')
        .select('*')
        .eq('organization_id', organizationId)
        .is('accepted_at', null)
        .order('created_at', { ascending: false }),
    ])
    setMembers((m as MemberRow[]) ?? [])
    setInvites((i as OrganizationInvite[]) ?? [])
  }

  useEffect(() => {
    void load()
  }, [organizationId])

  async function invite(e: React.FormEvent) {
    e.preventDefault()
    if (!canInvite) return
    setError('')
    setInviteLink('')
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    const { data, error: err } = await supabase
      .from('organization_invites')
      .insert({
        organization_id: organizationId,
        email: email.trim().toLowerCase(),
        role: inviteRole,
        invited_by: user?.id ?? null,
      })
      .select('token')
      .single()
    if (err) {
      setError(err.message)
      return
    }
    const link = `${window.location.origin}/auth/accept-invite?token=${data.token}`
    setInviteLink(link)
    setEmail('')
    await load()
  }

  async function removeMember(id: string, memberRole: OrgRole) {
    if (!isOwner || memberRole === 'owner') return
    if (!confirm('¿Quitar este administrador?')) return
    const supabase = createClient()
    await supabase.from('organization_members').delete().eq('id', id)
    await load()
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Administradores</h1>
      <p className="mt-1 text-slate-600">
        Owner: todo · Admin: eventos/sorteos/participantes · Moderator: ver y validar registros.
      </p>

      {canInvite && (
        <form onSubmit={invite} className="card-surface mt-6 flex flex-wrap gap-3 p-5">
          <input
            className="input-field min-w-[220px] flex-1"
            type="email"
            required
            placeholder="correo@ejemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <select
            className="input-field w-auto"
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as 'admin' | 'moderator')}
          >
            <option value="admin">Admin</option>
            <option value="moderator">Moderator</option>
          </select>
          <button type="submit" className="btn-primary">
            Invitar
          </button>
          {error && <p className="w-full text-sm text-red-600">{error}</p>}
          {inviteLink && (
            <p className="w-full break-all text-sm text-emerald-700">
              Enlace de invitación: {inviteLink}
            </p>
          )}
        </form>
      )}

      <h2 className="mt-8 font-semibold text-slate-800">Miembros</h2>
      <div className="mt-3 space-y-2">
        {members.map((m) => (
          <div key={m.id} className="card-surface flex items-center justify-between gap-3 p-4">
            <div>
              <p className="font-mono text-sm text-slate-700">{m.user_id.slice(0, 8)}…</p>
              <p className="text-sm capitalize text-slate-500">{m.role}</p>
            </div>
            {isOwner && m.role !== 'owner' && (
              <button
                type="button"
                className="text-sm text-red-600 hover:underline"
                onClick={() => void removeMember(m.id, m.role)}
              >
                Quitar
              </button>
            )}
          </div>
        ))}
      </div>

      <h2 className="mt-8 font-semibold text-slate-800">Invitaciones pendientes</h2>
      <div className="mt-3 space-y-2">
        {!invites.length && <p className="text-sm text-slate-500">Ninguna.</p>}
        {invites.map((inv) => (
          <div key={inv.id} className="card-surface p-4 text-sm">
            <p className="font-medium">{inv.email}</p>
            <p className="text-slate-500">{inv.role}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
