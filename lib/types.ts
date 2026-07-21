export type OrgRole = 'owner' | 'admin' | 'moderator'

export type ParticipantTeam = 'blue' | 'yellow' | 'red'
export type ParticipantStatus = 'active' | 'winner' | 'discarded' | 'pending'

export type DrawingStatus = 'pending' | 'spinning' | 'completed'

export interface Organization {
  id: string
  slug: string
  name: string
  logo_url: string | null
  banner_url: string | null
  primary_color: string
  secondary_color: string
  background_image: string | null
  city: string | null
  country: string | null
  created_by: string | null
  created_at: string
}

export interface OrganizationMember {
  id: string
  organization_id: string
  user_id: string
  role: OrgRole
  created_at: string
  email?: string | null
}

export interface OrganizationInvite {
  id: string
  organization_id: string
  email: string
  role: OrgRole
  token: string
  invited_by: string | null
  accepted_at: string | null
  created_at: string
}

export interface Event {
  id: string
  organization_id: string
  slug: string
  name: string
  description: string
  banner_url: string | null
  start_date: string | null
  end_date: string | null
  city: string | null
  organizer_name: string | null
  active: boolean
  created_at: string
}

export interface Participant {
  id: string
  event_id: string
  username: string
  team: ParticipantTeam
  status: ParticipantStatus
  registration_token: string | null
  username_key: string | null
  device_fingerprint: string | null
  ip_address: string | null
  created_at: string
}

export interface Prize {
  id: string
  event_id: string
  name: string
  image_url: string | null
  quantity: number
  order_index: number
  created_at: string
}

export interface Drawing {
  id: string
  event_id: string
  prize_id: string | null
  status: DrawingStatus
  config: {
    penaltyMonths?: number
    penaltyPercent?: number
  }
  created_at: string
}

export interface DrawingWinner {
  id: string
  drawing_id: string
  participant_id: string
  username: string
  won_at: string
}

export interface MembershipWithOrg extends OrganizationMember {
  organization: Organization
}
