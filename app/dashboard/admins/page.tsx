import { requireDashboard } from '@/lib/dashboard'
import { AdminsManager } from '@/components/dashboard/AdminsManager'

export default async function AdminsPage() {
  const { organization, role } = await requireDashboard()
  return <AdminsManager organizationId={organization.id} role={role} />
}
