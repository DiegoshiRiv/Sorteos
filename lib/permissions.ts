import type { OrgRole } from '@/lib/types'

const ROLE_RANK: Record<OrgRole, number> = {
  moderator: 1,
  admin: 2,
  owner: 3,
}

export function hasMinRole(role: OrgRole | null | undefined, min: OrgRole): boolean {
  if (!role) return false
  return ROLE_RANK[role] >= ROLE_RANK[min]
}

export function canManageEvents(role: OrgRole | null | undefined) {
  return hasMinRole(role, 'admin')
}

export function canManageParticipants(role: OrgRole | null | undefined) {
  return hasMinRole(role, 'admin')
}

export function canValidateRegistrations(role: OrgRole | null | undefined) {
  return hasMinRole(role, 'moderator')
}

export function canManageAdmins(role: OrgRole | null | undefined) {
  return hasMinRole(role, 'owner')
}

export function canEditSettings(role: OrgRole | null | undefined) {
  return hasMinRole(role, 'admin')
}

export function canDeleteOrganization(role: OrgRole | null | undefined) {
  return role === 'owner'
}
