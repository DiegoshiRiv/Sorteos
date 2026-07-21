import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { MembershipWithOrg, Organization, OrgRole } from '@/lib/types'

export type DashboardContext = {
  userId: string
  email: string | null
  membership: MembershipWithOrg
  organization: Organization
  role: OrgRole
}

export async function requireDashboard(): Promise<DashboardContext> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login?next=/dashboard')

  const { data: memberships } = await supabase
    .from('organization_members')
    .select('*, organization:organizations(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })

  if (!memberships?.length) redirect('/onboarding')

  const membership = memberships[0] as unknown as MembershipWithOrg
  const organization = membership.organization

  return {
    userId: user.id,
    email: user.email ?? null,
    membership,
    organization,
    role: membership.role,
  }
}
