import { requireDashboard } from '@/lib/dashboard'
import { PrizesManager } from '@/components/dashboard/PrizesManager'

export default async function PrizesPage() {
  const { organization, role } = await requireDashboard()
  return <PrizesManager organizationId={organization.id} role={role} />
}
