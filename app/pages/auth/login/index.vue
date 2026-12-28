<template>
  <div>
    <div class="mb-7">
      <h1 class="text-xl font-bold text-white">{{ challenge ? (usesApp ? 'Enter your app code' : 'Check your email') : 'Welcome back' }}</h1>
      <p class="text-sm text-slate-400 mt-1">{{ challenge ? codeMessage : 'Sign in to your admin account' }}</p>
    </div>

    <!-- Error -->
    <div v-if="error" class="auth-error mb-5">
      <ExclamationCircleIcon class="h-4 w-4 shrink-0 text-red-400" />
      {{ error }}
    </div>

    <!-- Step 2: the authenticator-app code, or the code emailed after the password -->
    <form v-if="challenge" @submit.prevent="handleCode" class="space-y-4">
      <div>
        <label class="auth-label">{{ usesApp ? 'Code from your authenticator app' : '6-digit code' }}</label>
        <input
          v-model="code"
          :inputmode="usesApp ? 'text' : 'numeric'"
          autocomplete="one-time-code"
          :maxlength="usesApp ? 9 : 6"
          required
          placeholder="123456"
          class="auth-input text-center tracking-[0.5em] text-lg"
        />
        <p v-if="usesApp" class="text-xs text-slate-500 mt-2">
          Lost your phone? Enter one of your recovery codes instead (like K7QM-2XRD).
        </p>
      </div>
      <button type="submit" class="auth-btn mt-2" :disabled="loading || !codeReady">
        {{ loading ? 'Checking…' : 'Sign In' }}
      </button>
      <button type="button" @click="startOver" class="w-full text-sm text-slate-400 hover:text-white transition-colors">
        ← Use a different account
      </button>
    </form>

    <form v-else @submit.prevent="handleLogin" class="space-y-4">
      <!-- Email -->
      <div>
        <label class="auth-label">Email Address</label>
        <div class="relative">
          <EnvelopeIcon class="field-icon" />
          <input
            v-model="form.email"
            type="email"
            required
            autocomplete="email"
            placeholder="admin@teenbytetechlab.com"
            class="auth-input has-icon"
          />
        </div>
      </div>

      <!-- Password -->
      <div>
        <div class="flex items-center justify-between mb-1.5">
          <label class="auth-label" style="margin-bottom:0">Password</label>
          <NuxtLink to="/auth/forgotPassword" class="text-xs text-sky-400 hover:text-sky-300 transition-colors font-medium">
            Forgot password?
          </NuxtLink>
        </div>
        <div class="relative">
          <LockClosedIcon class="field-icon" />
          <input
            v-model="form.password"
            :type="showPassword ? 'text' : 'password'"
            required
            autocomplete="current-password"
            placeholder="Your password"
            class="auth-input has-icon"
            style="padding-right: 44px;"
          />
          <button
            type="button"
            @click="showPassword = !showPassword"
            class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
          >
            <EyeSlashIcon v-if="showPassword" class="h-4 w-4" />
            <EyeIcon v-else class="h-4 w-4" />
          </button>
        </div>
      </div>

      <!-- Remember me -->
      <label class="flex items-center gap-2.5 cursor-pointer group">
        <input v-model="form.remember" type="checkbox" class="sr-only peer" />
        <div class="w-9 h-5 bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-sky-400 rounded-full peer peer-checked:bg-sky-500 relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4 shrink-0"></div>
        <span class="text-sm text-slate-400 group-hover:text-slate-300 transition-colors">Remember me for 30 days</span>
      </label>

      <!-- Submit -->
      <button type="submit" class="auth-btn mt-2" :disabled="loading">
        <svg v-if="loading" class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
        <ArrowRightOnRectangleIcon v-else class="h-4 w-4" />
        {{ loading ? 'Signing in…' : 'Sign In' }}
      </button>
    </form>

    <!-- Divider -->
    <div class="relative my-6">
      <div class="absolute inset-0 flex items-center">
        <div class="w-full border-t border-white/6"></div>
      </div>
      <div class="relative flex justify-center">
        <span class="px-3 text-xs text-slate-600" style="background: rgba(15, 23, 42, 0.85);">New to Help OO Help Admin?</span>
      </div>
    </div>

    <!-- No self sign-up: the super admin adds staff from the Team page. -->
    <p class="flex items-center justify-center gap-2 text-center text-sm text-slate-400">
      <UserPlusIcon class="h-4 w-4 shrink-0" />
      Accounts are created by your super admin. Check your email for an invitation.
    </p>
  </div>
</template>

<script setup lang="ts">
import {
  EnvelopeIcon, LockClosedIcon, EyeIcon, EyeSlashIcon,
  ArrowRightOnRectangleIcon, ExclamationCircleIcon, UserPlusIcon
} from '@heroicons/vue/24/outline'
import { useAuthStore } from '~/stores/auth'
import auth from '~/layouts/auth.vue'

definePageMeta({ layout: 'auth' })

const authStore = useAuthStore()

const form = reactive({
  email: '',
  password: '',
  remember: false,
})

const showPassword = ref(false)
const loading = ref(false)
const error = ref('')

// Sign-in is two steps: password, then a code emailed to the staff member
// (backend AdminLoginView / AdminLoginCodeView) — a stolen password alone
// never opens the portal.
const challenge = ref('')
const codeMessage = ref('')
const code = ref('')
// 'totp' once they've set up an authenticator app (Settings), else 'email'.
const method = ref<'email' | 'totp'>('email')
const usesApp = computed(() => method.value === 'totp')
// 6 digits, or a recovery code (8 letters/digits, dash optional).
const codeReady = computed(() => {
  const plain = code.value.replace(/[^0-9a-z]/gi, '')
  return /^\d{6}$/.test(plain) || (usesApp.value && plain.length === 8)
})

const goToApp = () => {
  // Back to the page they asked for, or their own first page.
  const redirect = useRoute().query.redirect as string
  navigateTo(redirect || authStore.homePath)
}

const handleCode = async () => {
  loading.value = true
  error.value = ''
  try {
    await authStore.verifyLoginCode({ challenge: challenge.value, code: code.value, remember: form.remember })
    goToApp()
  } catch (err: any) {
    const data = err?.response?.data
    error.value = (Array.isArray(data?.error) ? data.error[0] : data?.error) || 'Could not check the code.'
    code.value = ''
  } finally {
    loading.value = false
  }
}

const startOver = () => {
  challenge.value = ''
  code.value = ''
  error.value = ''
  method.value = 'email'
}

const handleLogin = async () => {
  loading.value = true
  error.value = ''
  try {
    const result = await authStore.login({
      email: form.email,
      password: form.password,
      remember: form.remember,
    })
    if (result?.code_required) {
      challenge.value = result.challenge
      method.value = result.method === 'totp' ? 'totp' : 'email'
      codeMessage.value = result.message || 'We emailed you a 6-digit code.'
      form.password = ''
      return
    }
    // Back to the page they asked for, or their own first page — an
    // administrator's work starts somewhere else than an analyst's. The
    // route guard turns anything outside their role into the same.
    const redirect = useRoute().query.redirect as string
    navigateTo(redirect || authStore.homePath)
  } catch (err: any) {
    // AdminLoginSerializer raises all validation failures (bad credentials,
    // unverified email, not-yet-authorised) as HTTP 400 with the reason
    // under "error" — REST_FRAMEWORK.NON_FIELD_ERRORS_KEY is set to 'error'
    // in settings.py, not DRF's default 'non_field_errors'. It's a list.
    const data = err?.response?.data
    const message = Array.isArray(data?.error) ? data.error[0] : (data?.error || data?.detail)
    if (err?.response?.status === 429) {
      error.value = 'Too many attempts. Please wait a few minutes before trying again.'
    } else {
      error.value = message || 'Sign in failed. Please try again.'
    }
  } finally {
    loading.value = false
  }
}
</script>