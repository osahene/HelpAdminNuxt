// Labels and colours for Pro payments (EmergencySystem account/models.py
// Subscription and Refund), shared by the Subscriptions list and a payment's page.

const BASE = 'inline-flex px-2 py-0.5 text-xs font-semibold rounded-full'
const GREEN = `${BASE} text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/10`
const RED = `${BASE} text-red-700 bg-red-50 dark:text-red-300 dark:bg-red-500/10`
const AMBER = `${BASE} text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-500/10`
const GREY = `${BASE} text-slate-600 bg-slate-100 dark:text-slate-300 dark:bg-slate-700`
const BLUE = `${BASE} text-sky-700 bg-sky-50 dark:text-sky-300 dark:bg-sky-500/10`

const STATUS_LABELS: Record<string, string> = {
  pending: 'Waiting',
  paid: 'Paid',
  failed: 'Failed',
  abandoned: 'Abandoned',
  refunded: 'Refunded',
  refunding: 'Refund in progress',
  // Refunds
  processing: 'Processing',
  processed: 'Refunded',
  'needs-attention': 'Needs attention',
}

export function usePaymentLabels() {
  const statusLabel = (s: string) => STATUS_LABELS[s] ?? s

  const statusBadge = (s: string) => {
    if (s === 'paid' || s === 'processed') return GREEN
    if (s === 'failed' || s === 'needs-attention') return RED
    if (s === 'abandoned') return GREY
    if (s === 'refunded' || s === 'refunding' || s === 'processing') return BLUE
    return AMBER
  }

  const platformLabel = (p?: string) =>
    ({ android: 'Android app', ios: 'iPhone app', web: 'Website' } as Record<string, string>)[p ?? ''] ?? ''

  return { statusLabel, statusBadge, platformLabel }
}
