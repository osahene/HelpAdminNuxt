<template>
  <div class="w-full max-w-2xl mx-auto space-y-5">
    <div>
      <h1 class="text-xl font-bold text-slate-900 dark:text-white">Sign-in security</h1>
      <p class="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
        Protect your account with an authenticator app, so a stolen password or a hacked email inbox can't open the portal.
      </p>
    </div>

    <div class="bg-white dark:bg-slate-800 rounded-2xl ring-1 ring-slate-200/60 dark:ring-slate-700/60 shadow-sm overflow-hidden">
      <div class="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between gap-4">
        <div>
          <h2 class="text-sm font-semibold text-slate-900 dark:text-white">Authenticator app</h2>
          <p class="text-xs text-slate-400 mt-0.5">
            Google Authenticator, Microsoft Authenticator, 1Password or similar
          </p>
        </div>
        <span v-if="!loading"
          :class="['text-xs font-semibold px-2.5 py-1 rounded-full', status.enabled ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300']">
          {{ status.enabled ? 'On' : 'Off' }}
        </span>
      </div>

      <div class="px-6 py-5 space-y-5">
        <div v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</div>

        <!-- Recovery codes, shown once -->
        <div v-if="recoveryCodes.length" class="space-y-3">
          <p class="text-sm font-medium text-slate-900 dark:text-white">Save your recovery codes</p>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            Each one signs you in once if you lose your phone. They won't be shown again: print them or keep them in a password manager.
          </p>
          <div class="grid grid-cols-2 gap-2 font-mono text-sm bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4">
            <span v-for="c in recoveryCodes" :key="c" class="text-slate-800 dark:text-slate-100">{{ c }}</span>
          </div>
          <div class="flex gap-2">
            <button class="inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-all" @click="copyCodes">{{ copied ? 'Copied' : 'Copy codes' }}</button>
            <button class="inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium bg-sky-500 hover:bg-sky-600 text-white disabled:opacity-50 transition-all" @click="recoveryCodes = []">I've saved them</button>
          </div>
        </div>

        <!-- Off: set up -->
        <template v-else-if="!status.enabled">
          <div v-if="!setup">
            <p class="text-sm text-slate-600 dark:text-slate-300">
              Today you sign in with a code we email you. With an authenticator app, the code comes from your phone instead.
            </p>
            <button class="inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium bg-sky-500 hover:bg-sky-600 text-white disabled:opacity-50 transition-all mt-4" :disabled="busy" @click="startSetup">Set up authenticator app</button>
          </div>
          <div v-else class="space-y-4">
            <ol class="text-sm text-slate-600 dark:text-slate-300 list-decimal pl-5 space-y-1">
              <li>Open your authenticator app and add an account.</li>
              <li>Scan this QR code, or type the key below.</li>
              <li>Enter the 6-digit code the app shows.</li>
            </ol>
            <img :src="setup.qr_code" alt="QR code for your authenticator app" class="w-48 h-48 rounded-xl bg-white p-2 ring-1 ring-slate-200" />
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Key: <span class="font-mono select-all text-slate-800 dark:text-slate-100">{{ groupedSecret }}</span>
            </p>
            <form class="flex gap-2" @submit.prevent="enable">
              <input v-model="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456"
                class="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-700/60 border border-slate-200/80 dark:border-slate-600/60 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-400 w-36 text-center tracking-[0.3em]" />
              <button class="inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium bg-sky-500 hover:bg-sky-600 text-white disabled:opacity-50 transition-all" :disabled="busy || code.length !== 6">Turn on</button>
              <button type="button" class="inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-all" @click="setup = null; code = ''">Cancel</button>
            </form>
          </div>
        </template>

        <!-- On -->
        <template v-else>
          <p class="text-sm text-slate-600 dark:text-slate-300">
            You sign in with a code from your authenticator app. Recovery codes left: <strong>{{ status.recovery_codes_left }}</strong>.
          </p>
          <form class="space-y-3" @submit.prevent="onAction">
            <div class="flex flex-wrap gap-2">
              <label class="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <input v-model="mode" type="radio" value="recovery_codes" /> New recovery codes
              </label>
              <label class="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <input v-model="mode" type="radio" value="disable" /> Turn off
              </label>
            </div>
            <div class="flex flex-wrap gap-2">
              <input v-if="mode === 'disable'" v-model="password" type="password" autocomplete="current-password"
                placeholder="Your password" class="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-700/60 border border-slate-200/80 dark:border-slate-600/60 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-400 w-56" />
              <input v-model="code" autocomplete="one-time-code" maxlength="9" placeholder="Code from your app"
                class="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-700/60 border border-slate-200/80 dark:border-slate-600/60 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-400 w-44 text-center" />
              <button :class="mode === 'disable' ? DANGER : PRIMARY" :disabled="busy || !code">
                {{ mode === 'disable' ? 'Turn off' : 'Get new codes' }}
              </button>
            </div>
            <p v-if="mode === 'disable'" class="text-xs text-amber-600 dark:text-amber-400">
              Turning it off goes back to emailed codes. To move to a new phone, turn it off and set it up again.
            </p>
          </form>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin' })

// Backend: main_admin AdminTwoFactorView (/trap_admin/2fa/).
const { $api } = useNuxtApp()

const loading = ref(true)
const busy = ref(false)
const error = ref('')
const status = reactive({ enabled: false, recovery_codes_left: 0 })
const setup = ref<{ secret: string; qr_code: string } | null>(null)
const code = ref('')
const password = ref('')
const mode = ref<'recovery_codes' | 'disable'>('recovery_codes')
const recoveryCodes = ref<string[]>([])
const copied = ref(false)

const PRIMARY = 'inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium bg-sky-500 hover:bg-sky-600 text-white disabled:opacity-50 transition-all'
const DANGER = 'inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium bg-red-500 hover:bg-red-600 text-white disabled:opacity-50 transition-all'

const groupedSecret = computed(() => (setup.value?.secret || '').replace(/(.{4})/g, '$1 ').trim())

const messageOf = (err: any) => {
  const data = err?.response?.data
  if (err?.response?.status === 429) return 'Too many attempts. Please wait a few minutes.'
  return (Array.isArray(data?.error) ? data.error[0] : data?.error) || 'Something went wrong. Please try again.'
}

const load = async () => {
  try {
    const response = await $api.twoFactor()
    Object.assign(status, response.data)
  } catch (err) {
    error.value = messageOf(err)
  } finally {
    loading.value = false
  }
}

const run = async (data: Parameters<typeof $api.twoFactorAction>[0]) => {
  busy.value = true
  error.value = ''
  try {
    return (await $api.twoFactorAction(data)).data
  } catch (err) {
    error.value = messageOf(err)
    return null
  } finally {
    busy.value = false
    code.value = ''
  }
}

const startSetup = async () => {
  setup.value = await run({ action: 'setup' })
}

const enable = async () => {
  const result = await run({ action: 'enable', code: code.value })
  if (!result) return
  setup.value = null
  recoveryCodes.value = result.recovery_codes
  await load()
  useToast().add({ title: 'Authenticator app is on', color: 'success' })
}

const onAction = async () => {
  if (mode.value === 'disable') {
    const result = await run({ action: 'disable', code: code.value, password: password.value })
    password.value = ''
    if (result) useToast().add({ title: 'Authenticator app is off', color: 'warning' })
  } else {
    const result = await run({ action: 'recovery_codes', code: code.value })
    if (result) recoveryCodes.value = result.recovery_codes
  }
  await load()
}

const copyCodes = async () => {
  await navigator.clipboard.writeText(recoveryCodes.value.join('\n'))
  copied.value = true
}

onMounted(load)
</script>
