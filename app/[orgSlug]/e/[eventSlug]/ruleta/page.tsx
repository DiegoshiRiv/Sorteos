import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { EventRoulettePage } from '@/components/sorteos/EventRoulettePage'
import type { Event, Organization } from '@/lib/types'

export default async function RoulettePage({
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

  return (
    <EventRoulettePage
      organization={org as Organization}
      event={event as Event}
    />
  )
}
