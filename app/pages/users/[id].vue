<template>
  <div class="space-y-5">
    <SendMessageModal
      :open="messageOpen"
      recipient-type="single_user"
      :recipient-id="userId"
      :recipient-name="user?.name || user?.full_name || 'this user'"
      :has-app="true"
      @close="messageOpen = false"
    />

    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <button @click="navigateTo('/users')" class="p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all">
          <ArrowLeftIcon class="h-4 w-4" />
        </button>
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-xl font-bold text-slate-900 dark:text-white">{{ user?.name || user?.full_name }}</h1>
            <span :class="accountStatusBadge">{{ accountStatusLabel }}</span>
            <PlanBadge :plan="user?.plan" />
          </div>
          <p class="text-xs text-slate-400 mt-0.5">User profile</p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button
          v-if="authStore.can('messages')"
          @click="messageOpen = true"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-sky-500 hover:bg-sky-600 text-white shadow-sm transition-all"
        >
          <ChatBubbleLeftRightIcon class="h-3.5 w-3.5" /> Send message
        </button>
        <button
          v-if="user?.deletion_requested_at"
          :disabled="statusUpdating"
          @click="runStatusAction('cancel_deletion', 'Cancel the scheduled deletion and reactivate this account?')"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-all disabled:opacity-50"
        >
          Cancel Deletion
        </button>
        <template v-else>
          <button
            v-if="!user?.is_active"
            :disabled="statusUpdating"
            @click="runStatusAction('reactivate', 'Reactivate this account?')"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all disabled:opacity-50"
          >
            Reactivate
          </button>
          <button
            v-else
            :disabled="statusUpdating"
            @click="runStatusAction('deactivate', 'Deactivate this account? They will be logged out immediately and unable to log back in until an admin reactivates them.')"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all disabled:opacity-50"
          >
            Deactivate
          </button>
        </template>
        <button
          v-if="!user?.deletion_requested_at && authStore.user?.can_delete_users"
          :disabled="statusUpdating"
          @click="runStatusAction('delete', 'Delete this account? It will be deactivated immediately and permanently removed — including their alert/dispatch history — in 30 days unless an admin cancels it first.')"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white dark:bg-slate-800 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all disabled:opacity-50"
        >
          <TrashIcon class="h-3.5 w-3.5" /> Delete
        </button>
      </div>
    </div>

    <div
      v-if="user?.deletion_requested_at"
      class="px-4 py-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200/80 dark:border-red-500/20 text-sm text-red-700 dark:text-red-300"
    >
      Scheduled for permanent deletion on {{ formatDate(user.deletion_scheduled_for) }} — this removes their alert/dispatch history too. Use "Cancel Deletion" above to stop it.
    </div>

    <div
      v-if="!user?.is_active && user?.closure_feedback"
      class="px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/20 text-sm text-amber-800 dark:text-amber-200"
    >
      <span class="font-semibold">
        Reason given for {{ user.closure_feedback.action === 'delete' ? 'deleting' : 'deactivating' }}
        ({{ formatDate(user.closure_feedback.created_at) }}):
      </span>
      {{ closureReasonLabel(user.closure_feedback.reason) }}<template v-if="user.closure_feedback.details"> — “{{ user.closure_feedback.details }}”</template>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div class="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/60 dark:ring-slate-700/60 shadow-sm p-6">
        <div class="flex items-start gap-5">
          <div class="h-14 w-14 rounded-2xl bg-linear-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white text-lg font-bold shadow-md shrink-0">
            {{ getInitials(user?.name || user?.full_name) }}
          </div>
          <div class="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            <div>
              <dt class="text-xs font-semibold uppercase tracking-wide text-slate-400">Email</dt>
              <dd class="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">{{ user?.email || '—' }}</dd>
            </div>
            <div>
              <dt class="text-xs font-semibold uppercase tracking-wide text-slate-400">Phone</dt>
              <dd class="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">{{ user?.phone || user?.phone_number || '—' }}</dd>
            </div>
            <div>
              <dt class="text-xs font-semibold uppercase tracking-wide text-slate-400">Registered On</dt>
              <dd class="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">{{ formatDate(user?.created_at) }}</dd>
            </div>
            <div>
              <dt class="text-xs font-semibold uppercase tracking-wide text-slate-400">Total Alerts</dt>
              <dd class="mt-1 text-sm font-mono font-bold text-slate-900 dark:text-white">{{ alerts.length }}</dd>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/60 dark:ring-slate-700/60 shadow-sm p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-400">Contact Coverage</h3>
          <button
            v-if="approvedContactsCount < contactLimit"
            @click="sendContactReminder"
            class="text-xs font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400 flex items-center gap-1"
          >
            <EnvelopeIcon class="h-3 w-3" /> Remind
          </button>
        </div>
        <div class="flex items-end gap-3 mb-4">
          <span :class="['text-4xl font-bold font-mono leading-none', coverageColor]">{{ approvedContactsCount }}</span>
          <span class="text-lg text-slate-400 mb-0.5">/ {{ contactLimit }}</span>
        </div>
        <div class="flex gap-2 mb-3">
          <div
            v-for="i in contactLimit"
            :key="i"
            :class="['flex-1 h-2 rounded-full transition-all', i <= approvedContactsCount ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700']"
          ></div>
        </div>
        <p class="text-xs text-slate-500 dark:text-slate-400">
          {{ approvedContactsCount >= contactLimit ? 'Fully covered ✓' : `${contactLimit - approvedContactsCount} more contact${contactLimit - approvedContactsCount !== 1 ? 's' : ''} needed` }}
        </p>
      </div>
    </div>

    <!-- Plan: Free / Pro / Pioneer (EmergencySystem/account/plans.py) -->
    <div class="bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/60 dark:ring-slate-700/60 shadow-sm p-6">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Plan</h3>
          <div class="flex items-center gap-2">
            <PlanBadge :plan="user?.plan" />
            <span v-if="user?.plan === 'pro'" class="text-sm text-slate-600 dark:text-slate-300">
              until {{ formatDate(user?.pro_until) }}
            </span>
          </div>
          <p v-if="user?.plan === 'free'" class="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Free tries left: {{ user?.free_journeys_left ?? 0 }} journey(s), {{ user?.free_checkin_days_left ?? 0 }} check-in day(s).
          </p>
          <p v-if="user?.is_pioneer && user?.pro_until" class="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Also paid Pro until {{ formatDate(user?.pro_until) }}.
          </p>
        </div>
        <label class="flex items-center gap-3 cursor-pointer select-none">
          <span class="text-sm text-slate-700 dark:text-slate-200">
            <span class="font-medium">Pioneer</span>
            <span class="block text-xs text-slate-400">Everything in Pro, for good, free</span>
          </span>
          <input
            type="checkbox"
            class="h-5 w-5 accent-violet-600"
            :checked="!!user?.is_pioneer"
            :disabled="planUpdating"
            @change="togglePioneer(($event.target as HTMLInputElement).checked)"
          />
        </label>
      </div>

      <div v-if="user?.subscriptions?.length" class="mt-5 border-t border-slate-100 dark:border-slate-700 pt-4">
        <h4 class="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Payments</h4>
        <table class="min-w-full text-sm">
          <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
            <tr v-for="sub in user.subscriptions" :key="sub.id">
              <td class="py-2 pr-4 text-slate-700 dark:text-slate-200">
                {{ sub.period === 'year' ? 'Yearly' : 'Monthly' }}<span v-if="sub.is_student" class="text-xs text-violet-500"> · student</span>
              </td>
              <td class="py-2 pr-4 font-mono">GH₵{{ sub.amount_ghs }}</td>
              <td class="py-2 pr-4 text-slate-500">{{ sub.status }}</td>
              <td class="py-2 pr-4 text-slate-500">{{ formatDate(sub.starts_at) }} → {{ formatDate(sub.ends_at) }}</td>
              <td class="py-2 text-xs font-mono">
                <NuxtLink :to="`/subscriptions/${sub.id}`" class="text-sky-600 hover:underline">{{ sub.reference }}</NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/60 dark:ring-slate-700/60 shadow-sm overflow-hidden">
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700">
        <div class="flex items-center gap-2">
          <PhoneIcon class="h-4 w-4 text-sky-500" />
          <h3 class="text-sm font-semibold text-slate-900 dark:text-white">Emergency Contacts</h3>
          <span class="text-xs text-slate-500 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full font-medium">
            {{ contacts.length }} / {{ contactLimit }}
          </span>
        </div>
      </div>

      <table class="min-w-full">
        <thead>
          <tr class="bg-slate-50/80 dark:bg-slate-700/40 border-b border-slate-100 dark:border-slate-700">
            <th class="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Name</th>
            <th class="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Phone</th>
            <th class="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Email</th>
            <th class="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Status</th>
            <th class="px-5 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Registered</th>
            <th class="px-5 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
          <tr v-for="contact in contacts" :key="contact.id" class="group hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition-colors">
            <td class="px-5 py-3.5">
              <div class="flex items-center gap-2">
                <div class="h-6 w-6 rounded-full bg-linear-to-br from-violet-400 to-purple-600 flex items-center justify-center text-[9px] font-bold text-white shrink-0">
                  {{ getInitials(contact.name || contact.first_name) }}
                </div>
                <span class="text-sm font-medium text-slate-800 dark:text-slate-200">{{ contact.name || `${contact.first_name || ''} ${contact.last_name || ''}` }}</span>
              </div>
            </td>
            <td class="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-400">{{ contact.phone || contact.phone_number }}</td>
            <td class="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-400">{{ contact.email || contact.email_address || '—' }}</td>
            <td class="px-5 py-3.5">
              <span :class="contactStatusBadge(contact.status)">{{ contact.status }}</span>
            </td>
            <td class="px-5 py-3.5">
              <span v-if="contact.is_user || contact.contact_user" class="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                <CheckCircleIcon class="h-3.5 w-3.5" /> Yes
              </span>
              <button
                v-else
                @click="inviteContact(contact)"
                class="text-xs text-sky-600 hover:text-sky-700 dark:text-sky-400 font-medium"
              >
                Invite
              </button>
            </td>
            <td class="px-5 py-3.5 text-right">
              <button
                v-if="contact.status === 'pending'"
                @click="resendInvite(contact.id)"
                class="text-xs text-amber-600 hover:text-amber-700 dark:text-amber-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity"
              >
                Resend
              </button>
            </td>
          </tr>
          <tr v-if="!contacts.length">
            <td colspan="6" class="px-5 py-12 text-center text-sm text-slate-400">No contacts added yet</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/60 dark:ring-slate-700/60 shadow-sm overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
        <BellAlertIcon class="h-4 w-4 text-red-500" />
        <h3 class="text-sm font-semibold text-slate-900 dark:text-white">Alert History</h3>
      </div>
      <DataTable
        :columns="alertColumns"
        :data="alerts"
        :loading="loading"
        @row-click="(row) => navigateTo(`/alerts/${row.id}`)"
      >
        <template #cell-type="{ row }">
          <span :class="alertTypeBadge(row.type)">{{ row.type }}</span>
        </template>
        <template #cell-status="{ row }">
          <span :class="alertStatusBadge(row.status)">{{ row.status }}</span>
        </template>
      </DataTable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeftIcon, EnvelopeIcon, PhoneIcon, CheckCircleIcon, BellAlertIcon, TrashIcon, ChatBubbleLeftRightIcon } from '@heroicons/vue/24/outline'
import DataTable from '~/components/admin/DataTable.vue'
import SendMessageModal from '~/components/admin/SendMessageModal.vue'
import PlanBadge from '~/components/admin/PlanBadge.vue'
import { useAuthStore } from '~/stores/auth'
import { storeToRefs } from 'pinia'
import { useUsersStore } from '~/stores/users'
import type { User, Alert, Contact } from '~/types'

definePageMeta({ layout: 'admin' })

// Fetch provided global service registry plugin
const { $api } = useNuxtApp()

const route = useRoute()
const userId = route.params.id as string

const usersStore = useUsersStore()
const { selectedUser: user, loading } = storeToRefs(usersStore)

// What this staff member may do here (backend main_admin/roles.py).
const authStore = useAuthStore()
const messageOpen = ref(false)

// UserDetailSerializer embeds contacts/alerts directly on the user record —
// no separate requests needed to populate them.
const contacts = computed(() => user.value?.contacts ?? [])
const alerts = computed(() => user.value?.alerts ?? [])

await usersStore.fetchUser(userId)

onUnmounted(() => usersStore.clearSelectedUser())

const approvedContactsCount = computed(() =>
  contacts.value.filter((c: any) => c.status === 'approved').length
)

const statusUpdating = ref(false)

// Free 2 contacts, Pro/Pioneer 5.
const contactLimit = computed(() => (user.value?.plan === 'free' ? 2 : 5))

const planUpdating = ref(false)
const togglePioneer = async (on: boolean) => {
  const message = on
    ? 'Make this user a Pioneer? They get everything in Pro, for good, without paying.'
    : 'Remove Pioneer? They go back to Free (or to Pro, if they have paid time left).'
  if (!confirm(message)) {
    await usersStore.fetchUser(userId) // put the checkbox back
    return
  }
  planUpdating.value = true
  try {
    await usersStore.setPioneer(userId, on)
    useToast().add({ title: on ? 'Now a Pioneer' : 'Pioneer removed', color: 'success' })
  } catch (err) {
    console.error('Failed to change Pioneer:', err)
    useToast().add({ title: 'Action failed', description: 'Could not change the plan. Please try again.', color: 'error' })
  } finally {
    planUpdating.value = false
  }
}

const accountStatusLabel = computed(() => {
  if (user.value?.deletion_requested_at) return 'Pending Deletion'
  return user.value?.is_active ? 'Active' : 'Deactivated'
})

const accountStatusBadge = computed(() => {
  const base = 'inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full'
  if (user.value?.deletion_requested_at) return `${base} text-red-700 bg-red-50 dark:text-red-300 dark:bg-red-500/10`
  return user.value?.is_active
    ? `${base} text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/10`
    : `${base} text-slate-600 bg-slate-100 dark:text-slate-300 dark:bg-slate-700`
})

const runStatusAction = async (action: string, confirmMessage: string) => {
  if (!confirm(confirmMessage)) return
  statusUpdating.value = true
  try {
    await usersStore.setUserStatus(userId, action)
  } catch (err) {
    console.error(`Failed to update account status ('${action}'):`, err)
    useToast().add({
      title: 'Action failed',
      description: 'Could not update this account’s status. Please try again.',
      color: 'error',
    })
  } finally {
    statusUpdating.value = false
  }
}

const coverageColor = computed(() => {
  const c = approvedContactsCount.value
  if (c >= contactLimit.value) return 'text-emerald-600 dark:text-emerald-400'
  if (c >= 1) return 'text-amber-500 dark:text-amber-400'
  return 'text-red-500 dark:text-red-400'
})

const alertColumns = [
  { key: 'type', label: 'Type' },
  { key: 'created_at', label: 'Date', format: (v: string) => formatDate(v) },
  { key: 'status', label: 'Status' },
]

const getInitials = (name?: string) => {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  return parts.length > 1
    ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase()
    : name.slice(0, 2).toUpperCase()
}

const contactStatusBadge = (s: string) => {
  const map: Record<string, string> = {
    approved: 'text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/10',
    pending:  'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-500/10',
    rejected: 'text-red-700 bg-red-50 dark:text-red-300 dark:bg-red-500/10',
  }
  return `inline-flex px-2 py-0.5 text-xs font-semibold rounded-full capitalize ${map[s] ?? 'text-slate-600 bg-slate-100 dark:bg-slate-700'}`
}

const alertTypeBadge = (t: string) => {
  const map: Record<string, string> = {
    robbery: 'text-red-700 bg-red-50 dark:text-red-300 dark:bg-red-500/10',
    health: 'text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/10',
    fire: 'text-orange-700 bg-orange-50',
    flood: 'text-blue-700 bg-blue-50',
    accident: 'text-amber-700 bg-amber-50',
    violence: 'text-purple-700 bg-purple-50',
  }
  return `inline-flex px-2 py-0.5 text-xs font-semibold rounded-full capitalize ${map[t] ?? 'text-slate-600 bg-slate-100'}`
}

const alertStatusBadge = (s: string) => {
  const map: Record<string, string> = {
    active: 'text-red-700 bg-red-50 dark:text-red-300 dark:bg-red-500/10',
    resolved: 'text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/10',
    false_alarm: 'text-slate-600 bg-slate-100 dark:bg-slate-700',
  }
  return `inline-flex px-2 py-0.5 text-xs font-semibold rounded-full capitalize ${map[s] ?? 'text-slate-600 bg-slate-100'}`
}

const formatDate = (d?: string) => d ? new Date(d).toLocaleDateString() : '—'

// Reason keys sent by the app (profile_screen.dart) and web (AccountSettings.jsx).
const CLOSURE_REASONS: Record<string, string> = {
  break: 'Needs a break, will come back later',
  notifications: 'Too many notifications',
  new_phone: 'Changing phone or phone number',
  privacy_location: 'Not comfortable sharing location right now',
  not_working: "App isn't working properly for them",
  no_longer_needed: 'No longer needs an emergency alert app',
  data_privacy: 'Worried about how their personal data is used',
  found_alternative: 'Found another app that works better',
  contacts_unresponsive: "Emergency contacts don't use it or respond",
  delivery_problems: "Alerts or login codes didn't reach them or their contacts",
  other: 'Other',
}
const closureReasonLabel = (key: string) => CLOSURE_REASONS[key] ?? key

// Action dispatch methods bound precisely to apiService schemas
const sendContactReminder = async () => {
  try {
    await usersStore.sendContactReminder(userId)
    alert('Reminder sent successfully.')
  } catch (err) {
    console.error('Failed dispatching notification queue action:', err)
    useToast().add({
      title: 'Reminder not sent',
      description: 'Could not send the contact reminder. Please try again.',
      color: 'error',
    })
  }
}

const inviteContact = async (contact: any) => {
  try {
    await $api.inviteContact(contact.id)
    alert('Invitation initialized.')
    await usersStore.fetchUser(userId) // Reload table state
  } catch (err) {
    console.error('Failed triggering registration invite workflow:', err)
    useToast().add({
      title: 'Invitation failed',
      description: 'Could not send the registration invite. Please try again.',
      color: 'error',
    })
  }
}

const resendInvite = async (contactId: string) => {
  try {
    await $api.resendInvite(contactId)
    alert('Invitation resent successfully.')
  } catch (err) {
    console.error('Failed retry dispatching mechanism sequence:', err)
    useToast().add({
      title: 'Invitation not resent',
      description: 'Could not resend the invitation. Please try again.',
      color: 'error',
    })
  }
}
</script>