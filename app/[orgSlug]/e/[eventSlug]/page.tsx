import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { EventRegistrationPage } from '@/components/sorteos/EventRegistrationPage'
import type { Event, Organization, Prize } from '@/lib/types'

export default async function EventPage({
  params,
}: {
  params: Promise<{ orgSlug: string; eventSlug: string }>
}) {
  const { orgSlug, eventSlug } = await params
  const supabase = await createClient()

  const { data: org } = await supabase
    .from('organizations')
    .select('*')
    .eq('slug', orgSlug)
    .maybeSingle()
  if (!org) notFound()

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('organization_id', org.id)
    .eq('slug', eventSlug)
    .maybeSingle()
  if (!event) notFound()

  const { data: prizes } = await supabase
    .from('prizes')
    .select('*')
    .eq('event_id', event.id)
    .order('order_index')

  return (
    <EventRegistrationPage
      organization={org as Organization}
      event={event as Event}
      prizes={(prizes as Prize[]) ?? []}
    />
  )
}
