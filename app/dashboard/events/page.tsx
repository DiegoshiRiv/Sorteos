import { requireDashboard } from '@/lib/dashboard'
import { EventsManager } from '@/components/dashboard/EventsManager'

export default async function EventsPage() {
  const { organization, role } = await requireDashboard()
  return (
    <EventsManager
      organizationId={organization.id}
      orgSlug={organization.slug}
      role={role}
    />
  )
}
