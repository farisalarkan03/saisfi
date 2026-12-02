import type { Theme, InvitationMeta, Section, NewSection } from './sections'

export interface TemplateRow {
  id: string
  name: string
  description: string | null
  thumbnail_url: string | null
  default_theme: Theme
  default_sections: NewSection[]
  is_active: boolean
  sort_order: number
}

export interface InvitationRow {
  id: string
  owner_id: string
  slug: string
  title: string
  template_id: string
  theme: Theme
  sections: Section[]
  meta: InvitationMeta
  wa_message_template: string
  is_published: boolean
  event_date: string | null
  share_token?: string | null
  created_at: string
  updated_at: string
}

export interface GuestRow {
  id: string
  invitation_id: string
  name: string
  phone: string | null
  slug: string
  group_name: string | null
  wa_sent_at: string | null
  opened_at: string | null
  open_count: number
  created_at: string
}

// Hasil RPC get_public_invitation
export interface PublicInvitation {
  id: string
  slug: string
  title: string
  template_id: string
  theme: Theme
  sections: Section[]
  meta: InvitationMeta
  event_date: string | null
  guest_name: string | null
}
