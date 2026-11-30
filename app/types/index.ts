export interface User {
id: string
  email: string
  first_name: string
  last_name: string
  name: string            // Provided by get_full_name / serializer method field
  phone_number: string    // Mapped from backend model schema
  is_active: boolean
  deletion_requested_at?: string | null
  deletion_scheduled_for?: string | null
  // How far through the 3 sign-up steps they are (red / yellow / green).
  registration_status?: 'phone_unverified' | 'fingerprint_pending' | 'complete'
  role?: string
  created_at: string      // Mapped from backend models
  contact_count?: number
  contacts?: Contact[]
  alerts?: Alert[]
  // Why the user last deactivated/deleted their own account (detail view only).
  closure_feedback?: {
    action: 'deactivate' | 'delete'
    reason: string
    details: string
    created_at: string
  } | null
}

export interface DashboardStats {
  activeAlerts: number
  // Active alerts where no contact has said "I'm on my way" yet.
  needsAttention: number
  avgResponseTime: number
  totalUsers: number
  avgContactsPerUser: number
}

export interface ActiveAlertsResponse {
  activeAlerts: Alert[]
}

export interface DashboardResponse {
  stats: DashboardStats
  alertsByType: { type: string; count: number }[]
  responseTimeTrend: { date: string; value: number }[]
  userGrowth: { month: string; count: number }[]
  recentAlerts: Alert[]
}

export interface ContactsState {
  contacts: Contact[]
  selectedContact: Contact | null
  pagination: {
    currentPage: number
    totalPages: number
    total: number
    perPage: number
  }
  loading: boolean
}

export interface Contact {
  id: string
  name: string
  phone: string
  email?: string
  isUser: boolean
  status: 'pending' | 'approved' | 'rejected'
 userId: string
  user?: { name: string }
  createdAt: string
  relation?: string
  // Alert types this contact is notified for — see utils/situations.ts.
  situations?: string[]
  // As the API actually sends them (main_admin ContactListSerializer /
  // ContactDetailSerializer).
  first_name?: string
  last_name?: string
  phone_number?: string
  country_code?: string
  email_address?: string | null
  is_user?: boolean
  contact_user?: string | null
  added_by?: { id: string; name: string } | null
  created_at?: string
}

export interface AlertContactDetail {
  id: string
  name: string
  phone: string
  notificationStatus: string  // Maps from code base definitions fallback
  verifiedAt: string | null
  token?: string
}

export interface Alert {
  id: string
  // Raw lowercase action code, as produced by AlertListSerializer
  // (`type = serializers.CharField(source='action')` over Emergency.ALERT_TYPES)
  // — not a display string. Map to a human label client-side when rendering.
  type: 'robbery' | 'health' | 'fire' | 'flood' | 'accident' | 'violence' | 'other'
  action?: string             // Handled directly inside backend views
  status: 'active' | 'resolved' | 'false_alarm'
  userId?: string
  user?: {
    id: string
    name: string
    phone: string
    email: string
  }
  location?:{ latitude: number; 
    longitude: number; 
    address: string 
  }   
  
  agency_notified_at?: string
  agency_arrived_at?: string
  resolved_at?: string
  created_at: string
  contacts_notified_details?: AlertContactDetail[]
}

// One row of a DeliveryTimingTable — a "from" event vs a "to" event, with
// the duration between them computed client-side.
export interface TimingRow {
  id: string
  subject: string
  meta?: string | null
  provider?: string | null
  from: string
  to: string | null
  status: string
}