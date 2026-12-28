// plugins/apiService.ts
import { defineNuxtPlugin } from '#app';
import type { AxiosInstance } from 'axios';

export default defineNuxtPlugin((nuxtApp) => {
  // Get the Axios instance provided by axiosInstance.ts
  const $axios = nuxtApp.$axios as AxiosInstance;

  const apiService = {
    login: (data: any) => $axios.post("/trap_admin/login/", data),
    // Sign-in step 2: the 6-digit code emailed after the password.
    loginCode: (data: { challenge: string; code: string }) =>
      $axios.post("/trap_admin/login/verify-code/", data),
    logout: (data: any) => $axios.post("/trap_admin/logout/", data),
    // Authenticator-app sign-in for the signed-in staff member (Sign-in security page).
    twoFactor: () => $axios.get("/trap_admin/2fa/"),
    twoFactorAction: (data: { action: 'setup' | 'enable' | 'recovery_codes' | 'disable';
                              code?: string; password?: string }) =>
      $axios.post("/trap_admin/2fa/", data),
    // No self sign-up: the super admin adds staff (Team page) and they set
    // their password from the emailed invitation.
    acceptInviteInfo: (token: string) => $axios.get("/trap_admin/accept-invite/", { params: { token } }),
    acceptInvite: (data: { token: string; password: string; confirm_password: string }) =>
      $axios.post("/trap_admin/accept-invite/", data),
    team: () => $axios.get("/trap_admin/team/"),
    // With a password the account works straight away; without, they're
    // emailed a link to set their own.
    teamInvite: (data: { first_name: string; last_name: string; email: string; role: string;
                         password?: string; confirm_password?: string }) =>
      $axios.post("/trap_admin/team/", data),
    teamUpdate: (id: string, data: { role?: string; is_active?: boolean; reset_two_factor?: boolean;
                                     password?: string; confirm_password?: string }) =>
      $axios.patch(`/trap_admin/team/${id}/`, data),
    teamResendInvite: (id: string) => $axios.post(`/trap_admin/team/${id}/resend-invite/`),
    forgotPassword: (data: { email: string }) => $axios.post("/trap_admin/forgot-password/", data),
    resetPassword: (data: { uid: string; token: string; password: string; confirm_password: string }) =>
      $axios.post("/trap_admin/reset-password/", data),
    me: () => $axios.get("/trap_admin/me/"),
    dashboardData: () => $axios.get("/trap_admin/dashboard/"),
    users: (data: any) => $axios.get("/trap_admin/users/", data),
    usersId: (id: string) => $axios.get(`/trap_admin/users/${id}/`),
    usersIdContacts: (id: string) => $axios.get(`/trap_admin/users/${id}/contacts/`),
    usersIdAlerts: (id: string) => $axios.get(`/trap_admin/users/${id}/alerts/`),
    usersIdRemindContacts: (id: string) => $axios.post(`/trap_admin/users/${id}/remind-contacts/`),
    usersIdStatus: (id: string, action: string) => $axios.patch(`/trap_admin/users/${id}/status/`, { action }),
    // Plans (EmergencySystem/account/plans.py)
    usersIdPlan: (id: string, isPioneer: boolean) => $axios.patch(`/trap_admin/users/${id}/plan/`, { is_pioneer: isPioneer }),
    subscriptions: (data: any) => $axios.get("/trap_admin/subscriptions/", data),
    subscriptionsId: (id: string) => $axios.get(`/trap_admin/subscriptions/${id}/`),
    subscriptionsIdCheck: (id: string) => $axios.post(`/trap_admin/subscriptions/${id}/check/`),
    // {reason, amount_ghs?, remove_pro?} — super admin only.
    subscriptionsIdRefund: (id: string, data: any) => $axios.post(`/trap_admin/subscriptions/${id}/refund/`, data),
    discountCodes: (data: any) => $axios.get("/trap_admin/discount-codes/", data),
    discountCodesCreate: (data: any) => $axios.post("/trap_admin/discount-codes/", data),
    discountCodesUpdate: (id: number, data: any) => $axios.patch(`/trap_admin/discount-codes/${id}/`, data),
    discountCodesDelete: (id: number) => $axios.delete(`/trap_admin/discount-codes/${id}/`),
    planSettings: () => $axios.get("/trap_admin/plan-settings/"),
    planSettingsUpdate: (data: any) => $axios.put("/trap_admin/plan-settings/", data),
    contacts: (data: any) => $axios.get("/trap_admin/contacts/", data),
    contactsId: (id: string) => $axios.get(`/trap_admin/contacts/${id}/`),
    contactNotifications: (id: string) => $axios.get(`/trap_admin/contacts/${id}/notifications/`),
    inviteContact: (id: string) => $axios.post(`/trap_admin/contacts/${id}/invite/`),
    resendInvite: (id: string) => $axios.post(`/trap_admin/contacts/${id}/resend-invite/`),
    alerts: (data: any) => $axios.get("/trap_admin/alerts/", data),
    alertsId: (id: string) => $axios.get(`/trap_admin/alerts/${id}/`),
    alertsIdStatus: (id: string, status: string) => $axios.patch(`/trap_admin/alerts/${id}/status/`, { status }),
    alertsResponseTime: (id: string, data: any) => $axios.patch(`/trap_admin/alerts/${id}/response-time/`, data),
    alertsActive: () => $axios.get("/alerts/active/"),
    alertsExport: (data: any) => $axios.post("/trap_admin/alerts/export/", data, { responseType: 'blob' }),
    analytics: (data?: any) => $axios.get("/trap_admin/analytics/", data),
    reportsGenerate: (data: any) => $axios.post("/trap_admin/reports/generate/", data),
    reports: () => $axios.get("/trap_admin/reports/"),
    reportsDownload: (id: string) => $axios.get(`/trap_admin/reports/${id}/`, { responseType: 'blob' }),
    reportsDelete: (id: string) => $axios.delete(`/trap_admin/reports/${id}/`),
    campaigns: (data: any, config?: any) => $axios.post("/trap_admin/campaigns/", data, config),
    campaignsList: (params?: any) => $axios.get("/trap_admin/campaigns/", { params }),
    campaignsId: (id: string) => $axios.get(`/trap_admin/campaigns/${id}/`),
    campaignsResend: (id: string) => $axios.post(`/trap_admin/campaigns/${id}/resend/`),
    campaignsDelete: (id: string) => $axios.delete(`/trap_admin/campaigns/${id}/`),
    campaignsExport: (id: string) => $axios.get(`/trap_admin/campaigns/${id}/export/`, { responseType: 'blob' }),
    campaignsPreview: (recipientType: string, filters?: Record<string, string>) =>
      $axios.get('/trap_admin/campaigns/preview/', { params: { recipientType, ...filters } }),
    campaignsLocationOptions: (level: string, parents?: Record<string, string>) =>
      $axios.get('/trap_admin/campaigns/location-options/', { params: { level, ...parents } }),
    systemErrors: (params?: any) => $axios.get("/trap_admin/system-errors/", { params }),
    systemErrorsResolve: (id: string) => $axios.patch(`/trap_admin/system-errors/${id}/resolve/`),
    tutorials: () => $axios.get("/trap_admin/tutorials/"),
    tutorialsCreate: (data: FormData) => $axios.post("/trap_admin/tutorials/", data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
    tutorialsUpdate: (id: string, data: FormData) => $axios.patch(`/trap_admin/tutorials/${id}/`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
    tutorialsDelete: (id: string) => $axios.delete(`/trap_admin/tutorials/${id}/`),
    settings: () => $axios.get("/trap_admin/settings/"),
    settingsGeneral: (data: any) => $axios.put("/trap_admin/settings/general/", data),
    settingsTemplates: (data: any) => $axios.put("/trap_admin/settings/templates/", data),
    settingsIntegrations: (data: any) => $axios.put("/trap_admin/settings/integrations/", data),
    settingsPrivacy: (data: any) => $axios.put("/trap_admin/settings/privacy/", data),
  };

  // Provide the API service to the app
  return {
    provide: {
      api: apiService,
    },
  };
});