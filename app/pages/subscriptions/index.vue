<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-xl font-bold text-slate-900 dark:text-white">Subscriptions</h1>
      <p class="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
        Every Pro payment through Paystack — paid, waiting, failed, refunded — and student discount codes.
        Click a payment for its details, Paystack’s messages and refunds. Pioneers are set on each user’s page.
      </p>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/60 dark:ring-slate-700/60 shadow-sm p-5">
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Paying Pro users</p>
        <p class="mt-1 text-3xl font-bold font-mono text-amber-600">{{ summary.pro_users ?? '—' }}</p>
      </div>
      <div class="bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/60 dark:ring-slate-700/60 shadow-sm p-5">
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Pioneers</p>
        <p class="mt-1 text-3xl font-bold font-mono text-violet-600">{{ summary.pioneers ?? '—' }}</p>
      </div>
      <div class="bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/60 dark:ring-slate-700/60 shadow-sm p-5">
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Paid this month</p>
        <p class="mt-1 text-3xl font-bold font-mono text-emerald-600">{{ ghs(summary.paid_this_month) }}</p>
      </div>
      <div class="bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/60 dark:ring-slate-700/60 shadow-sm p-5">
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Refunded this month</p>
        <p class="mt-1 text-3xl font-bold font-mono text-slate-600 dark:text-slate-300">{{ ghs(summary.refunded_this_month) }}</p>
        <button
          v-if="summary.refunds_open"
          class="mt-1 text-xs font-medium text-sky-600 hover:underline"
          @click="filters.status = 'refunding'; loadPayments(1)"
        >
          {{ summary.refunds_open }} refund(s) in progress
        </button>
      </div>
      <div class="bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/60 dark:ring-slate-700/60 shadow-sm p-5">
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Checkouts this month</p>
        <div class="mt-2 flex flex-wrap gap-1.5">
          <button
            v-for="(n, s) in summary.by_status || {}"
            :key="s"
            :class="statusBadge(String(s))"
            @click="filters.status = String(s); loadPayments(1)"
          >
            {{ statusLabel(String(s)) }} {{ n }}
          </button>
          <span v-if="!Object.keys(summary.by_status || {}).length" class="text-sm text-slate-400">None yet</span>
        </div>
      </div>
    </div>

    <div class="flex gap-2">
      <button
        v-for="t in tabs"
        :key="t.key"
        :class="['px-4 py-2 rounded-xl text-sm font-medium transition-all', tab === t.key
          ? 'bg-sky-500 text-white shadow-sm'
          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 ring-1 ring-slate-200 dark:ring-slate-700']"
        @click="tab = t.key"
      >
        {{ t.label }}
      </button>
    </div>

    <!-- Payments -->
    <div v-if="tab === 'payments'" class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm ring-1 ring-slate-200/60 dark:ring-slate-700/60 overflow-hidden">
      <div class="flex flex-wrap items-center gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-700">
        <input
          v-model="filters.q"
          placeholder="Reference, phone, email or name"
          :class="[selectClass, 'w-64']"
          @keyup.enter="loadPayments(1)"
        />
        <select v-model="filters.status" :class="selectClass" @change="loadPayments(1)">
          <option value="all">All statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Waiting (not paid yet)</option>
          <option value="failed">Failed</option>
          <option value="abandoned">Abandoned</option>
          <option value="refunding">Refund in progress</option>
          <option value="refunded">Refunded</option>
        </select>
        <select v-model="filters.channel" :class="selectClass" @change="loadPayments(1)">
          <option value="">Any method</option>
          <option value="mobile_money">Mobile Money</option>
          <option value="card">Card</option>
          <option value="apple_pay">Apple Pay</option>
          <option value="bank_transfer">Bank transfer</option>
        </select>
        <select v-model="filters.platform" :class="selectClass" @change="loadPayments(1)">
          <option value="">App and website</option>
          <option value="android">Android app</option>
          <option value="ios">iPhone app</option>
          <option value="web">Website</option>
        </select>
        <select v-model="filters.period" :class="selectClass" @change="loadPayments(1)">
          <option value="">Monthly and yearly</option>
          <option value="month">Monthly</option>
          <option value="year">Yearly</option>
        </select>
        <select v-model="filters.student" :class="selectClass" @change="loadPayments(1)">
          <option value="">Standard and student</option>
          <option value="false">Standard</option>
          <option value="true">Student</option>
        </select>
        <label class="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input v-model="filters.active" type="checkbox" class="accent-sky-500" @change="loadPayments(1)" />
          Running now
        </label>
        <span class="ml-auto text-xs text-slate-500 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full font-medium">
          {{ payments.count }} total
        </span>
      </div>
      <DataTable :columns="paymentColumns" :data="payments.results" :loading="loading" @row-click="(row) => navigateTo(`/subscriptions/${row.id}`)">
        <template #cell-user_name="{ row }">
          <span class="text-sm font-medium text-slate-800 dark:text-slate-200">{{ row.user_name || '—' }}</span>
          <span class="block text-xs text-slate-400 font-mono">{{ row.reference }}</span>
        </template>
        <template #cell-period="{ row }">
          {{ row.period === 'year' ? 'Yearly' : 'Monthly' }}
          <span v-if="row.is_student" class="ml-1 text-xs font-semibold text-violet-600">student{{ row.discount_code ? ` · ${row.discount_code}` : '' }}</span>
        </template>
        <template #cell-amount_ghs="{ row }">
          <span class="font-mono">GH₵{{ row.amount_ghs }}</span>
        </template>
        <template #cell-status="{ row }">
          <span :class="statusBadge(row.status)">{{ statusLabel(row.status) }}</span>
          <span v-if="row.refunded_amount && row.status !== 'refunded'" class="block text-xs text-slate-500 mt-0.5">
            {{ ghs(row.refunded_amount) }} refunded
          </span>
          <span
            v-if="row.status !== 'paid' && (row.error || row.gateway_response)"
            class="block text-xs text-red-500 mt-0.5 max-w-[14rem] truncate"
            :title="row.error || row.gateway_response"
          >
            {{ row.error || row.gateway_response }}
          </span>
        </template>
        <template #cell-method="{ row }">
          <span class="text-sm">{{ row.method || '—' }}</span>
          <span class="block text-xs text-slate-400">{{ platformLabel(row.platform) }}</span>
        </template>
        <template #cell-dates="{ row }">
          <span class="text-xs text-slate-500">{{ date(row.starts_at) }} → {{ date(row.ends_at) }}</span>
        </template>
      </DataTable>
      <Pager :page="payments.page" :pages="payments.total_pages" :loading="loading" @go="loadPayments" />
    </div>

    <!-- Student codes -->
    <div v-else class="space-y-4">
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm ring-1 ring-slate-200/60 dark:ring-slate-700/60 p-5">
        <h3 class="text-sm font-semibold text-slate-900 dark:text-white mb-1">New student code</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Unlocks the student price (GH₵17 a month or GH₵150 a year) on the website’s Pro page.
          Leave the code empty to have one made up.
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input v-model="newCode.code" placeholder="Code (optional)" :class="inputClass" />
          <input v-model="newCode.note" placeholder="Note, e.g. UG Legon SRC" :class="[inputClass, 'sm:col-span-2']" />
          <input v-model.number="newCode.max_uses" type="number" min="1" placeholder="Max uses (optional)" :class="inputClass" />
          <input v-model="newCode.expires_at" type="date" :class="inputClass" title="Expires (optional)" />
        </div>
        <button
          :disabled="creating"
          class="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-sky-500 hover:bg-sky-600 text-white shadow-sm disabled:opacity-50"
          @click="createCode"
        >
          <PlusIcon class="h-4 w-4" /> Create code
        </button>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm ring-1 ring-slate-200/60 dark:ring-slate-700/60 overflow-hidden">
        <DataTable :columns="codeColumns" :data="codes.results" :loading="loading">
          <template #cell-code="{ row }">
            <span class="font-mono font-semibold text-slate-800 dark:text-slate-100">{{ row.code }}</span>
          </template>
          <template #cell-uses="{ row }">
            <span class="font-mono">{{ row.uses }}{{ row.max_uses ? ` / ${row.max_uses}` : '' }}</span>
          </template>
          <template #cell-expires_at="{ row }">
            {{ row.expires_at ? date(row.expires_at) : 'Never' }}
          </template>
          <template #cell-is_active="{ row }">
            <button
              :class="['text-xs font-medium px-2 py-1 rounded-lg', row.is_active
                ? 'text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/10'
                : 'text-slate-500 bg-slate-100 dark:bg-slate-700']"
              :title="row.is_active ? 'Click to switch off' : 'Click to switch on'"
              @click.stop="toggleCode(row)"
            >
              {{ row.is_active ? 'Active' : 'Off' }}
            </button>
          </template>
        </DataTable>
        <Pager :page="codes.page" :pages="codes.total_pages" :loading="loading" @go="loadCodes" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { h, reactive, ref, watch, onMounted, defineComponent } from 'vue'
import { PlusIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/vue/24/outline'
import DataTable from '~/components/admin/DataTable.vue'

definePageMeta({ layout: 'admin' })

const { $api } = useNuxtApp()

const tabs = [
  { key: 'payments', label: 'Payments' },
  { key: 'codes', label: 'Student codes' },
] as const
const tab = ref<'payments' | 'codes'>('payments')
const loading = ref(false)

const selectClass = 'py-2 px-3 text-sm bg-slate-50 dark:bg-slate-700/60 border border-slate-200/80 dark:border-slate-600/60 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-400'
const inputClass = 'w-full py-2 px-3 text-sm bg-slate-50 dark:bg-slate-700/60 border border-slate-200/80 dark:border-slate-600/60 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-400'

const ghs = (pesewas?: number) => (pesewas == null ? '—' : `GH₵${(pesewas / 100).toLocaleString(undefined, { maximumFractionDigits: 2 })}`)
const date = (d?: string) => (d ? new Date(d).toLocaleDateString() : '—')
// Shared with the payment page (subscriptions/[id].vue).
const { statusBadge, statusLabel, platformLabel } = usePaymentLabels()

// ── Payments ──────────────────────────────────────────────────────────────
const filters = reactive({ status: 'all', period: '', student: '', active: false, q: '', channel: '', platform: '' })
const summary = ref<Record<string, any>>({})
const payments = ref<any>({ results: [], count: 0, page: 1, total_pages: 1 })

const dateTime = (d?: string) => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—')
const paymentColumns = [
  { key: 'created_at', label: 'Started', format: (v: string) => dateTime(v) },
  { key: 'user_name', label: 'User' },
  { key: 'period', label: 'Plan' },
  { key: 'amount_ghs', label: 'Amount' },
  { key: 'status', label: 'Status' },
  { key: 'method', label: 'Paid with' },
  { key: 'dates', label: 'Pro from → to' },
]

const loadPayments = async (page = 1) => {
  loading.value = true
  try {
    const params: Record<string, any> = { page, status: filters.status }
    if (filters.period) params.period = filters.period
    if (filters.student) params.student = filters.student
    if (filters.active) params.active = 'true'
    if (filters.q.trim()) params.q = filters.q.trim()
    if (filters.channel) params.channel = filters.channel
    if (filters.platform) params.platform = filters.platform
    const response = await $api.subscriptions({ params })
    payments.value = response.data
    summary.value = response.data.summary ?? {}
  } catch (err) {
    console.error('Failed to load subscriptions:', err)
    useToast().add({ title: 'Could not load payments', color: 'error' })
  } finally {
    loading.value = false
  }
}

// ── Student codes ─────────────────────────────────────────────────────────
const codes = ref<any>({ results: [], count: 0, page: 1, total_pages: 1 })
const newCode = reactive<{ code: string, note: string, max_uses: number | null, expires_at: string }>(
  { code: '', note: '', max_uses: null, expires_at: '' })
const creating = ref(false)

const codeColumns = [
  { key: 'code', label: 'Code' },
  { key: 'note', label: 'Note', format: (v: string) => v || '—' },
  { key: 'uses', label: 'Used' },
  { key: 'expires_at', label: 'Expires' },
  { key: 'created_by', label: 'Made by', format: (v: string) => v || '—' },
  { key: 'is_active', label: 'Status' },
]

const loadCodes = async (page = 1) => {
  loading.value = true
  try {
    const response = await $api.discountCodes({ params: { page } })
    codes.value = response.data
  } catch (err) {
    console.error('Failed to load student codes:', err)
    useToast().add({ title: 'Could not load student codes', color: 'error' })
  } finally {
    loading.value = false
  }
}

const createCode = async () => {
  creating.value = true
  try {
    const response = await $api.discountCodesCreate({
      code: newCode.code.trim() || undefined,
      note: newCode.note.trim(),
      max_uses: newCode.max_uses || null,
      // End of the chosen day, local time.
      expires_at: newCode.expires_at ? new Date(`${newCode.expires_at}T23:59:59`).toISOString() : null,
    })
    useToast().add({ title: `Code ${response.data.code} created`, color: 'success' })
    Object.assign(newCode, { code: '', note: '', max_uses: null, expires_at: '' })
    await loadCodes(1)
  } catch (err: any) {
    const detail = err?.response?.data
    const message = detail?.code?.[0] || detail?.error || 'Could not create the code.'
    useToast().add({ title: 'Code not created', description: message, color: 'error' })
  } finally {
    creating.value = false
  }
}

const toggleCode = async (row: any) => {
  try {
    const response = await $api.discountCodesUpdate(row.id, { is_active: !row.is_active })
    Object.assign(row, response.data)
  } catch (err) {
    console.error('Failed to change the code:', err)
    useToast().add({ title: 'Could not change the code', color: 'error' })
  }
}

watch(tab, (t) => (t === 'codes' ? loadCodes(1) : loadPayments(1)))
onMounted(() => loadPayments(1))

// Prev / next for a DRF page (main_admin/pagination.py: page, total_pages).
const Pager = defineComponent({
  props: { page: { type: Number, default: 1 }, pages: { type: Number, default: 1 }, loading: Boolean },
  emits: ['go'],
  setup(props, { emit }) {
    const button = (icon: any, to: number, disabled: boolean) => h('button', {
      class: 'p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed',
      disabled,
      onClick: () => emit('go', to),
    }, [h(icon, { class: 'h-4 w-4' })])
    return () => h('div', { class: 'flex items-center justify-end gap-1 px-5 py-3 border-t border-slate-100 dark:border-slate-700' }, [
      button(ChevronLeftIcon, props.page - 1, props.loading || props.page <= 1),
      h('span', { class: 'px-3 text-sm font-medium text-slate-700 dark:text-slate-300' }, `${props.page} / ${Math.max(props.pages, 1)}`),
      button(ChevronRightIcon, props.page + 1, props.loading || props.page >= props.pages),
    ])
  },
})
</script>
