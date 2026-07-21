import { requireDashboard } from '@/lib/dashboard'
import { ParticipantsManager } from '@/components/dashboard/ParticipantsManager'

export default async function ParticipantsPage() {
  const { organization, role } = await requireDashboard()
  return <ParticipantsManager organizationId={organization.id} role={role} />
}
