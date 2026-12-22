<template>
  <span :class="['inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full whitespace-nowrap', meta.badge]" :title="meta.hint">
    <component :is="meta.icon" class="h-3.5 w-3.5" />
    {{ meta.label }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { SparklesIcon, StarIcon, UserIcon } from '@heroicons/vue/24/outline'

// "free" | "pro" | "pioneer" — EmergencySystem/account/plans.py.
const props = defineProps<{ plan?: string | null }>()

const PLANS = {
  pioneer: {
    label: 'Pioneer', icon: SparklesIcon, hint: 'Everything in Pro, for good — given by an admin.',
    badge: 'text-violet-700 bg-violet-50 dark:text-violet-300 dark:bg-violet-500/10',
  },
  pro: {
    label: 'Pro', icon: StarIcon, hint: 'Paid Pro, until the date on their page.',
    badge: 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-500/10',
  },
  free: {
    label: 'Free', icon: UserIcon, hint: '2 contacts; 2 journeys and 2 check-in days to try.',
    badge: 'text-slate-600 bg-slate-100 dark:text-slate-300 dark:bg-slate-700',
  },
}

const meta = computed(() => PLANS[(props.plan as keyof typeof PLANS) ?? 'free'] ?? PLANS.free)
</script>
