import { requireDashboard } from '@/lib/dashboard'
import { SettingsForm } from '@/components/dashboard/SettingsForm'

export default async function SettingsPage() {
  const { organization, role } = await requireDashboard()
  return <SettingsForm organization={organization} role={role} />
}
