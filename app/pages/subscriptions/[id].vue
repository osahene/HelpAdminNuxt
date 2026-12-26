<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <button
          class="p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all"
          @click="navigateTo('/subscriptions')"
        >
          <ArrowLeftIcon class="h-4 w-4" />
        </button>
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-xl font-bold text-slate-900 dark:text-white">
              {{ pay ? `GH₵${pay.amount_ghs}` : 'Payment' }}
              <span v-if="pay" class="font-normal text-slate-500">· {{ pay.period === 'year' ? 'Yearly' : 'Monthly' }} Pro</span>
            </h1>
            <span v-if="pay" :class="statusBadge(pay.status)">{{ statusLabel(pay.status) }}</span>
          </div>
          <p class="text-xs text-slate-400 mt-0.5 font-mono">{{ pay?.reference }}</p>
        </div>
      </div>
      <button
        :disabled="checking || !pay"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-white dark:bg-slate-800 ring-1 ring-slate-200 dark:ring-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-50"
        :title="`Ask ${provider} now how this payment (and any refund) stands`"
        @click="check"
      >
        <ArrowPathIcon :class="['h-4 w-4', checking && 'animate-spin']" /> Check with {{ provider }}
      </button>
    </div>

    <div v-if="loading && !pay" class="text-sm text-slate-500">Loading…</div>
    <div v-else-if="loadError" class="text-sm text-red-600">{{ loadError }}</div>

    <template v-if="pay">
      <!-- What went wrong, first -->
      <div
        v-if="pay.status !== 'paid' && pay.status !== 'refunded' && (pay.error || pay.gateway_response)"
        class="rounded-2xl p-4 bg-red-50 dark:bg-red-500/10 ring-1 ring-red-200 dark:ring-red-500/30"
      >
        <p class="text-sm font-semibold text-red-700 dark:text-red-300">Why it didn’t go through</p>
        <p class="text-sm text-red-700 dark:text-red-200 mt-1">{{ pay.error || pay.gateway_response }}</p>
        <p v-if="pay.error && pay.gateway_response && pay.error !== pay.gateway_response" class="text-xs text-red-600/80 mt-1">
          Paystack said: {{ pay.gateway_response }}
        </p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <!-- Payment -->
        <div :class="card">
          <h3 :class="cardTitle">Payment</h3>
          <dl class="space-y-2 text-sm">
            <Row label="Status"><span :class="statusBadge(pay.status)">{{ statusLabel(pay.status) }}</span></Row>
            <Row label="Amount">GH₵{{ pay.amount_ghs }}<span v-if="pay.fees_ghs" class="text-slate-400"> (Paystack fee GH₵{{ pay.fees_ghs }})</span></Row>
            <Row label="Plan">
              {{ pay.period === 'year' ? 'Yearly' : 'Monthly' }}
              <span v-if="pay.is_student" class="text-violet-600"> · student{{ pay.discount_code ? ` (${pay.discount_code})` : '' }}</span>
            </Row>
            <Row label="Paid with">{{ pay.method || '—' }}</Row>
            <Row label="Started from">{{ platformLabel(pay.platform) || '—' }}</Row>
            <Row label="Started">{{ dateTime(pay.created_at) }}</Row>
            <Row label="Paid">{{ dateTime(pay.paid_at) }}</Row>
            <Row label="Pro from → to">{{ date(pay.starts_at) }} → {{ date(pay.ends_at) }}</Row>
            <Row v-if="pay.refunded_amount" label="Refunded">{{ ghs(pay.refunded_amount) }}</Row>
            <Row label="Paystack’s word">{{ pay.gateway_response || '—' }}</Row>
            <Row label="Last checked">{{ dateTime(pay.checked_at) }}</Row>
          </dl>
        </div>

        <!-- Customer -->
        <div :class="card">
          <h3 :class="cardTitle">Customer</h3>
          <dl class="space-y-2 text-sm">
            <Row label="Name">
              <NuxtLink :to="`/users/${pay.user_id}`" class="text-sky-600 hover:underline">{{ pay.user_name || '—' }}</NuxtLink>
            </Row>
            <Row label="Phone">{{ pay.user_phone || '—' }}</Row>
            <Row label="Email">{{ pay.user_email || '—' }}</Row>
            <Row label="Plan now">
              <PlanBadge :plan="pay.user_plan" />
              <span v-if="pay.user_plan === 'pro'" class="text-slate-500 text-xs ml-1">until {{ date(pay.user_pro_until) }}</span>
            </Row>
          </dl>
          <h3 :class="[cardTitle, 'mt-5']">{{ provider }} details</h3>
          <dl class="space-y-2 text-sm">
            <Row v-for="(value, key) in shownDetails" :key="key" :label="detailLabel(String(key))">
              <span class="break-all">{{ value }}</span>
            </Row>
            <Row v-if="pay.store" label="Product"><span class="font-mono">{{ pay.store_product_id }}</span></Row>
            <Row :label="pay.store ? 'Order ID' : 'Transaction ID'">
              <span class="font-mono break-all">{{ (pay.store ? pay.store_order_id : pay.paystack_id) || '—' }}</span>
            </Row>
          </dl>
        </div>

        <!-- History -->
        <div :class="card">
          <h3 :class="cardTitle">What happened</h3>
          <ol class="relative border-l border-slate-200 dark:border-slate-700 ml-1.5 space-y-3">
            <li v-for="(h, i) in [...(pay.history || [])].reverse()" :key="i" class="ml-4">
              <span class="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full ring-2 ring-white dark:ring-slate-800" :class="dotColor(h.event)" />
              <p class="text-sm font-medium text-slate-800 dark:text-slate-100 capitalize">{{ h.event }}</p>
              <p v-if="h.detail" class="text-xs text-slate-500 dark:text-slate-400">{{ h.detail }}</p>
              <p class="text-xs text-slate-400">{{ dateTime(h.at) }}</p>
            </li>
            <li v-if="!(pay.history || []).length" class="ml-4 text-sm text-slate-400">Nothing recorded.</li>
          </ol>
          <template v-if="pay.details?.steps?.length">
            <h3 :class="[cardTitle, 'mt-5']">Paystack’s steps</h3>
            <ul class="space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <li v-for="(step, i) in pay.details.steps" :key="i">
                <span class="font-mono text-slate-400">{{ step.time ?? '' }}s</span> {{ step.message || step.type }}
              </li>
            </ul>
          </template>
        </div>
      </div>

      <!-- Refunds -->
      <div :class="card">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 :class="cardTitle" class="!mb-0">Refunds</h3>
          <span v-if="pay.status === 'paid' && !pay.store" class="text-xs text-slate-500">Can still refund {{ ghs(pay.refundable) }}</span>
        </div>
        <p v-if="pay.store" class="text-sm text-slate-500 dark:text-slate-400 mb-3">
          Bought in the app through {{ provider }}. Refunds are made by {{ provider }}: the customer asks
          {{ pay.store === 'app_store' ? 'Apple (reportaproblem.apple.com)' : 'Google (Play Store › Payments, or play.google.com/store/account)' }}.
          When a refund goes through, the Pro time is taken back here by itself.
        </p>

        <table v-if="pay.refunds?.length" class="min-w-full text-sm mb-4">
          <thead>
            <tr class="text-left text-xs uppercase tracking-wide text-slate-400">
              <th class="py-2 pr-4">Asked</th><th class="py-2 pr-4">Amount</th><th class="py-2 pr-4">Status</th>
              <th class="py-2 pr-4">Reason</th><th class="py-2 pr-4">By</th><th class="py-2">Pro time</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
            <tr v-for="r in pay.refunds" :key="r.id" class="align-top">
              <td class="py-2 pr-4 text-slate-500 whitespace-nowrap">{{ dateTime(r.created_at) }}</td>
              <td class="py-2 pr-4 font-mono">GH₵{{ r.amount_ghs }}</td>
              <td class="py-2 pr-4">
                <span :class="statusBadge(r.status)">{{ statusLabel(r.status) }}</span>
                <span v-if="r.processed_at" class="block text-xs text-slate-400 mt-0.5">{{ dateTime(r.processed_at) }}</span>
                <span v-if="r.error" class="block text-xs text-red-500 mt-0.5">{{ r.error }}</span>
                <span v-if="r.status === 'needs-attention'" class="block text-xs text-red-500 mt-0.5">
                  Open this refund in the Paystack dashboard to finish it.
                </span>
              </td>
              <td class="py-2 pr-4 text-slate-700 dark:text-slate-200 max-w-xs">{{ r.reason }}</td>
              <td class="py-2 pr-4 text-xs text-slate-500">{{ r.requested_by }}</td>
              <td class="py-2 text-xs text-slate-500">
                {{ r.pro_removed_at ? 'Taken back' : r.remove_pro ? 'Taken back once refunded' : 'Kept' }}
              </td>
            </tr>
          </tbody>
        </table>
        <p v-else class="text-sm text-slate-400 mb-4">No refunds.</p>

        <!-- New refund -->
        <div v-if="pay.status === 'paid' && pay.refundable > 0">
          <div v-if="!pay.can_refund" class="text-xs text-slate-500">
            Only the super admin can refund a payment. Pass the customer’s complaint on with this payment’s reference.
          </div>
          <div v-else class="rounded-xl ring-1 ring-slate-200 dark:ring-slate-700 p-4 space-y-3">
            <p class="text-sm font-semibold text-slate-800 dark:text-slate-100">Refund this payment</p>
            <p class="text-xs text-slate-500">
              Paystack sends the money back the way it was paid (the same MoMo wallet or card). It can take a few
              days; this page shows its progress. This can’t be undone.
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <label class="text-xs text-slate-500">
                Amount (GH₵)
                <input
                  v-model="refund.amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  :max="pay.refundable / 100"
                  :class="input"
                />
              </label>
              <label class="text-xs text-slate-500 sm:col-span-3">
                The customer’s complaint (why we’re refunding)
                <input v-model="refund.reason" placeholder="e.g. Charged twice — reported by phone on 22 Dec" :class="input" />
              </label>
            </div>
            <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input v-model="refund.removePro" type="checkbox" class="accent-sky-500" />
              Also take back the Pro time this payment bought (once the refund goes through)
            </label>
            <button
              :disabled="refunding || !refund.reason.trim() || !(Number(refund.amount) > 0)"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-red-600 hover:bg-red-700 text-white shadow-sm disabled:opacity-50"
              @click="startRefund"
            >
              <ReceiptRefundIcon class="h-4 w-4" />
              {{ refunding ? 'Asking Paystack…' : `Refund GH₵${Number(refund.amount || 0).toFixed(2)}` }}
            </button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onMounted, reactive, ref } from 'vue'
import { ArrowLeftIcon, ArrowPathIcon, ReceiptRefundIcon } from '@heroicons/vue/24/outline'
import PlanBadge from '~/components/admin/PlanBadge.vue'

// One Pro payment: what Paystack said, every change, and refunds
// (EmergencySystem main_admin/views.py SubscriptionDetailView / RefundView).

definePageMeta({ layout: 'admin' })

// Paystack, or the store the app bought it through.
const provider = computed(() => ({ google_play: 'Google Play', app_store: 'the App Store' } as Record<string, string>)[pay.value?.store] || 'Paystack')

const { $api } = useNuxtApp()
const route = useRoute()
const id = String(route.params.id)
const { statusBadge, statusLabel, platformLabel } = usePaymentLabels()

const card = 'bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/60 dark:ring-slate-700/60 shadow-sm p-5'
const cardTitle = 'text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3'
const input = 'mt-1 w-full py-2 px-3 text-sm bg-slate-50 dark:bg-slate-700/60 border border-slate-200/80 dark:border-slate-600/60 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-400'

const pay = ref<any>(null)
const loading = ref(false)
const loadError = ref('')
const checking = ref(false)
const refunding = ref(false)
const refund = reactive({ amount: '', reason: '', removePro: true })

const ghs = (pesewas?: number) => (pesewas == null ? '—' : `GH₵${(pesewas / 100).toFixed(2)}`)
const date = (d?: string) => (d ? new Date(d).toLocaleDateString() : '—')
const dateTime = (d?: string) => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—')

const DETAIL_LABELS: Record<string, string> = {
  channel: 'Channel',
  bank: 'Network / bank',
  brand: 'Card',
  last4: 'Last 4',
  mobile_money_number: 'MoMo number',
  country: 'Country',
  email: 'Email given to Paystack',
  ip_address: 'IP address',
  paid_at: 'Paystack paid at',
  message: 'Message',
}
const detailLabel = (key: string) => DETAIL_LABELS[key] ?? key
const shownDetails = computed(() => {
  // purchase_token: Google's long purchase token, kept for checks only.
  const { steps, purchase_token, ...rest } = pay.value?.details || {}
  return rest
})

const dotColor = (event: string) => {
  if (event === 'paid' || event === 'refund processed') return 'bg-emerald-500'
  if (event.includes('fail') || event.includes('attention')) return 'bg-red-500'
  if (event.startsWith('refund') || event.includes('taken back')) return 'bg-sky-500'
  return 'bg-slate-300 dark:bg-slate-500'
}

const show = (data: any) => {
  pay.value = data
  if (!refund.amount && data.refundable) refund.amount = (data.refundable / 100).toFixed(2)
}

const load = async () => {
  loading.value = true
  loadError.value = ''
  try {
    show((await $api.subscriptionsId(id)).data)
  } catch (err: any) {
    loadError.value = err?.response?.data?.error || 'Could not load this payment.'
  } finally {
    loading.value = false
  }
}

const check = async () => {
  checking.value = true
  try {
    show((await $api.subscriptionsIdCheck(id)).data)
    useToast().add({ title: 'Checked with Paystack', color: 'success' })
  } catch (err: any) {
    useToast().add({ title: 'Could not check', description: err?.response?.data?.error || 'Try again.', color: 'error' })
  } finally {
    checking.value = false
  }
}

const startRefund = async () => {
  const amount = Number(refund.amount)
  const message = `Refund GH₵${amount.toFixed(2)} to ${pay.value.user_name || 'this customer'}?`
    + (refund.removePro ? ' Their Pro time from this payment will be taken back once it goes through.' : '')
    + ' This can’t be undone.'
  if (!confirm(message)) return
  refunding.value = true
  try {
    const response = await $api.subscriptionsIdRefund(id, {
      amount_ghs: amount.toFixed(2),
      reason: refund.reason.trim(),
      remove_pro: refund.removePro,
    })
    show(response.data)
    refund.reason = ''
    useToast().add({ title: 'Refund asked', description: 'Paystack is processing it. This page shows its progress.', color: 'success' })
  } catch (err: any) {
    const data = err?.response?.data
    if (data?.reference) show(data) // Paystack refused: the failed refund is listed with its reason
    const description = data?.error || data?.reason?.[0] || data?.amount_ghs?.[0] || 'Try again.'
    useToast().add({ title: 'Refund not made', description, color: 'error' })
  } finally {
    refunding.value = false
  }
}

onMounted(load)

// A label / value line in the cards.
const Row = defineComponent({
  props: { label: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h('div', { class: 'flex justify-between gap-4' }, [
      h('dt', { class: 'text-slate-500 dark:text-slate-400 shrink-0' }, props.label),
      h('dd', { class: 'text-right text-slate-800 dark:text-slate-100' }, slots.default?.()),
    ])
  },
})
</script>
