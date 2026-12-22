<template>
  <div class="space-y-5">

    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-xl font-bold text-slate-900 dark:text-white">Users</h1>
        <p class="mt-0.5 text-sm text-slate-500 dark:text-slate-400">All registered app users, including deactivated and pending-deletion accounts</p>
      </div>
      <button 
        @click="exportUsers"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-sm transition-all"
      >
        <ArrowDownTrayIcon class="h-4 w-4" />
        Export
      </button>
    </div>

    <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm ring-1 ring-slate-200/60 dark:ring-slate-700/60 p-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        <div class="relative sm:col-span-2">
          <MagnifyingGlassIcon class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
          <input
            v-model="filters.search"
            type="text"
            placeholder="Full phone number, email, or first/last name…"
            class="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-700/60 border border-slate-200/80 dark:border-slate-600/60 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-400 transition-all"
            @keyup.enter="applyFilters"
          />
        </div>
        <select 
          v-model="filters.coverageStatus" 
          class="py-2 px-3 text-sm bg-slate-50 dark:bg-slate-700/60 border border-slate-200/80 dark:border-slate-600/60 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-400"
        >
          <option value="">All Coverage</option>
          <option value="full">Full (5/5)</option>
          <option value="partial">Partial (1–4)</option>
          <option value="none">No contacts (0)</option>
        </select>
        <select
          v-model="filters.accountStatus"
          class="py-2 px-3 text-sm bg-slate-50 dark:bg-slate-700/60 border border-slate-200/80 dark:border-slate-600/60 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-400"
        >
          <option value="">All Accounts</option>
          <option value="active">Active</option>
          <option value="deactivated">Deactivated</option>
          <option value="pending_deletion">Pending Deletion</option>
        </select>
        <select
          v-model="filters.plan"
          class="py-2 px-3 text-sm bg-slate-50 dark:bg-slate-700/60 border border-slate-200/80 dark:border-slate-600/60 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-400"
        >
          <option value="">All Plans</option>
          <option value="free">Free</option>
          <option value="pro">Pro</option>
          <option value="pioneer">Pioneer</option>
        </select>
        <select
          v-model="filters.registrationStatus"
          class="py-2 px-3 text-sm bg-slate-50 dark:bg-slate-700/60 border border-slate-200/80 dark:border-slate-600/60 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-400"
        >
          <option value="">All Registrations</option>
          <option v-for="(meta, key) in REGISTRATION" :key="key" :value="key">{{ meta.label }}</option>
        </select>
        <button 
          @click="applyFilters" 
          class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-sky-500 hover:bg-sky-600 text-white shadow-sm shadow-sky-500/20 transition-all active:scale-95"
        >
          <FunnelIcon class="h-3.5 w-3.5" />
          Apply
        </button>
      </div>
    </div>

    <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm ring-1 ring-slate-200/60 dark:ring-slate-700/60 overflow-hidden">
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700">
        <div class="flex items-center gap-2">
          <UsersIcon class="h-4 w-4 text-emerald-500" />
          <span class="text-sm font-semibold text-slate-900 dark:text-white">Registered Users</span>
          <span class="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full font-medium">
            {{ pagination.total }} total
          </span>
        </div>
      </div>

      <DataTable
        :columns="columns"
        :data="users"
        :loading="loading"
        @row-click="(row) => navigateTo(`/users/${row.id}`)"
      >
        <template #cell-name="{ row }">
          <div class="flex items-center gap-2.5">
            <div class="h-7 w-7 rounded-full bg-linear-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
              {{ getInitials(row.name) }}
            </div>
            <div>
              <p class="text-sm font-medium text-slate-800 dark:text-slate-200">{{ row.name }}</p>
              <p class="text-xs text-slate-400">{{ row.email }}</p>
            </div>
          </div>
        </template>
        <template #cell-phone="{ row }">
          <span>{{ row.country_code }}{{ row.phone_number }}</span>
        </template>

        <template #cell-contactCount="{ row }">
          <div class="flex items-center gap-2">
            <div class="flex gap-0.5">
              <span 
                v-for="i in contactLimit(row)" 
                :key="i" 
                :class="['h-1.5 w-3 rounded-full', i <= (row.approved_contact_count ?? row.approvedContactCount ?? 0) ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-600']"
              ></span>
            </div>
            <span :class="['text-xs font-mono font-medium', coverageColor(row.approved_contact_count ?? row.approvedContactCount ?? 0, contactLimit(row))]">
              {{ row.approved_contact_count ?? row.approvedContactCount ?? 0 }}/{{ contactLimit(row) }}
            </span>
          </div>
        </template>

        <template #cell-plan="{ row }">
          <PlanBadge :plan="row.plan" />
        </template>

        <template #cell-registration_status="{ row }">
          <span
            v-if="registrationMeta(row)"
            :class="['inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold rounded-full whitespace-nowrap', registrationMeta(row)!.badge]"
            :title="registrationMeta(row)!.hint"
          >
            <span :class="['h-2 w-2 rounded-full', registrationMeta(row)!.dot]"></span>
            {{ registrationMeta(row)!.label }}
          </span>
          <span v-else class="text-xs text-slate-400">—</span>
        </template>

        <template #cell-account_status="{ row }">
          <span :class="accountStatusBadge(row)">{{ accountStatusLabel(row) }}</span>
        </template>

        <template #cell-actions="{ row }">
          <div class="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              v-if="(row.approved_contact_count ?? row.approvedContactCount ?? 0) < contactLimit(row)"
              @click.stop="sendReminder(row.id)"
              class="text-xs font-medium text-amber-600 hover:text-amber-700 dark:text-amber-400 px-2 py-1 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors"
            >
              Remind
            </button>
          </div>
        </template>
      </DataTable>

      <div class="flex items-center justify-between px-5 py-3.5 border-t border-slate-100 dark:border-slate-700">
        <p class="text-xs text-slate-500 dark:text-slate-400">
          Showing <span class="font-medium text-slate-700 dark:text-slate-300">{{ displayFrom }}–{{ displayTo }}</span>
          of <span class="font-medium text-slate-700 dark:text-slate-300">{{ pagination.total }}</span>
        </p>
        <div class="flex items-center gap-1">
          <button 
            @click="changePage(pagination.currentPage - 1)" 
            :disabled="pagination.currentPage <= 1 || loading"
            class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeftIcon class="h-4 w-4" />
          </button>
          <span class="px-3 text-sm font-medium text-slate-700 dark:text-slate-300">
            {{ pagination.currentPage }} / {{ totalPagesCalculated }}
          </span>
          <button 
            @click="changePage(pagination.currentPage + 1)" 
            :disabled="pagination.currentPage >= totalPagesCalculated || loading"
            class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRightIcon class="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { 
  MagnifyingGlassIcon, 
  FunnelIcon, 
  ArrowDownTrayIcon, 
  UsersIcon, 
  ChevronLeftIcon, 
  ChevronRightIcon 
} from '@heroicons/vue/24/outline'
import DataTable from '~/components/admin/DataTable.vue'
import PlanBadge from '~/components/admin/PlanBadge.vue'
import { useUsersStore } from '~/stores/users'

definePageMeta({ layout: 'admin' })

// 1. Initialize the Pinia Store and extract reactive state variables
const usersStore = useUsersStore()
const { users, loading, pagination } = storeToRefs(usersStore)

// 2. Local filter layout state stays local to the component UI context
const filters = reactive({ 
  search: '', 
  coverageStatus: '',
  accountStatus: '',
  registrationStatus: '',
  plan: '',
})

// Free 2 contacts, Pro/Pioneer 5 (EmergencySystem/account/plans.py).
const contactLimit = (row: any) => (row.plan === 'free' ? 2 : 5)

// The 3 sign-up steps (EmergencySystem/account/enrollment.py):
// details -> phone OTP -> fingerprint (app) / passkey (web).
const REGISTRATION: Record<string, { label: string, hint: string, badge: string, dot: string }> = {
  phone_unverified: {
    label: 'Phone not verified',
    hint: 'Gave their details but never entered the OTP sent to their phone.',
    badge: 'text-red-700 bg-red-50 dark:text-red-300 dark:bg-red-500/10',
    dot: 'bg-red-500',
  },
  fingerprint_pending: {
    label: 'Fingerprint pending',
    hint: 'Phone verified, but no fingerprint (app) or passkey (web) set up yet.',
    badge: 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-500/10',
    dot: 'bg-amber-400',
  },
  complete: {
    label: 'Complete',
    hint: 'Phone verified and fingerprint/passkey set up.',
    badge: 'text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/10',
    dot: 'bg-emerald-500',
  },
}
const registrationMeta = (row: any) => REGISTRATION[row.registration_status]

// Same wording as the user detail page's status badge.
const accountStatusLabel = (row: any) =>
  row.deletion_requested_at ? 'Pending Deletion' : row.is_active ? 'Active' : 'Deactivated'
const accountStatusBadge = (row: any) => {
  const base = 'inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full whitespace-nowrap'
  if (row.deletion_requested_at) return `${base} text-red-700 bg-red-50 dark:text-red-300 dark:bg-red-500/10`
  return row.is_active
    ? `${base} text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/10`
    : `${base} text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-500/10`
}

// Column configurations maps key metrics with case fallbacks included
const columns = [
  { key: 'name', label: 'User' },
  { key: 'phone', label: 'Phone' },
  { key: 'plan', label: 'Plan' },
  { key: 'contactCount', label: 'Contact Coverage' },
  { key: 'alert_count', label: 'Alerts', format: (v: number) => v ?? '0' },
  { key: 'registration_status', label: 'Registration' },
  { key: 'account_status', label: 'Status' },
  { key: 'created_at', label: 'Registered', format: (v: string) => v ? new Date(v).toLocaleDateString() : '—' },
  { key: 'actions', label: '' },
]

// 3. Computed properties mapping directly to the central store state
const totalPagesCalculated = computed(() => pagination.value.totalPages)
const displayFrom = computed(() => pagination.value.total === 0 ? 0 : (pagination.value.currentPage - 1) * pagination.value.perPage + 1)
const displayTo = computed(() => Math.min(pagination.value.total, pagination.value.currentPage * pagination.value.perPage))

const getInitials = (name?: string) => {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  return parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.slice(0, 2).toUpperCase()
}

const coverageColor = (count: number, limit = 5) => {
  if (count >= limit) return 'text-emerald-600 dark:text-emerald-400'
  if (count >= 1) return 'text-amber-600 dark:text-amber-400'
  return 'text-red-500 dark:text-red-400'
}

// 4. Delegation Layer linking user events to the global actions
const loadUsers = async () => {
  // Map the local UI properties into the keys required by the backend API query parameter schema
  const apiParams = {
    search: filters.search || undefined,
    coverage_status: filters.coverageStatus || undefined,
    account_status: filters.accountStatus || undefined,
    registration_status: filters.registrationStatus || undefined,
    plan: filters.plan || undefined,
  }
  await usersStore.fetchUsers(apiParams)
}

const applyFilters = () => {
  pagination.value.currentPage = 1
  loadUsers()
}

const changePage = (newPage: number) => {
  if (newPage < 1 || newPage > totalPagesCalculated.value) return
  pagination.value.currentPage = newPage
  loadUsers()
}

const sendReminder = async (userId: string) => {
  try {
    await usersStore.sendContactReminder(userId)
    useToast().add({
      title: 'Reminder sent',
      description: 'The contact reminder was sent successfully.',
      color: 'success',
    })
  } catch (error) {
    console.error(`Failed executing administrative notification task on id ${userId}:`, error)
    useToast().add({
      title: 'Reminder not sent',
      description: 'Could not send the contact reminder. Please try again.',
      color: 'error',
    })
  }
}

const exportUsers = () => {
  console.log('Export context called. Construct logic via browser file streams or link endpoints.')
}

// Fetch base array elements during page bootstrapping lifecycle
onMounted(loadUsers)
</script>