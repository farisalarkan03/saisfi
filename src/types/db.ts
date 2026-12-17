import type { PlanCode } from '@/lib/plans'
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
  plan_code: PlanCode
  revision_used: number
  revision_limit: number | null
  has_published_once: boolean
  auto_scroll: boolean
  auto_scroll_speed: 'slow' | 'medium'
  qr_checkin_enabled: boolean
  created_by_admin: boolean
  /** Salinan data yang sedang tayang (dikunci untuk paket Silver). */
  published_snapshot?: {
    title?: string
    template_id?: string
    theme?: Theme
    sections?: Section[]
    meta?: Partial<InvitationMeta>
  } | null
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
  qr_token?: string | null
  checked_in_at?: string | null
  checked_in_pax?: number | null
  created_at: string
}

export interface RsvpRow {
  id: string
  invitation_id?: string
  guest_id?: string | null
  guest_name: string
  attending: boolean
  pax: number
  message: string | null
  sticker_id: string | null
  owner_reply: string | null
  owner_replied_at: string | null
  created_at: string
}

export interface OrderRow {
  id: string
  user_id: string
  invitation_id: string | null
  plan_code: Exclude<PlanCode, 'free'>
  service_mode: 'self_service' | 'done_for_you'
  amount_idr: number
  payment_method: string
  payment_status: 'pending' | 'paid' | 'expired' | 'failed'
  gateway_ref: string | null
  checkout_url: string | null
  customer_note: string | null
  paid_at: string | null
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
  plan_code?: PlanCode
  auto_scroll?: boolean
  auto_scroll_speed?: 'slow' | 'medium'
  qr_checkin_enabled?: boolean
  guest_name: string | null
  guest_qr_token?: string | null
  guest_checked_in_at?: string | null
}
