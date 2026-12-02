import type {
  AbsenAutomationResponse,
  AbsenRunResult,
  DailyLogDefaults,
  ManualAbsenTexts,
} from '@/types/attendance-automation'
import type { CredentialStatus, LoginRequest, LoginResult, SessionStatus } from '@/types/auth'
import type { CurriculumResponse } from '@/types/curriculum'
import type { DashboardResponse, SchedulerState } from '@/types/dashboard'
import type { MonthlyReport } from '@/types/evaluation'
import type { CalendarResponse } from '@/types/history'
import type { MagangHubProfile } from '@/types/profile'
import type { ReminderChannelId, ReminderResponse, TestReminderResult } from '@/types/reminder'
import type { NtfyConfig, NtfyInput, TelegramConfig, TelegramInput } from '@/types/settings'
import type { StipendResponse } from '@/types/stipend'

import { request } from '@/lib/http'
import {
  AbsenAutomationResponse as AbsenAutomationResponseSchema,
  AbsenRunResult as AbsenRunResultSchema,
} from '@/schemas/attendance-automation'
import { CredentialStatus as CredentialStatusSchema } from '@/schemas/auth'
import {
  LoginResult as LoginResultSchema,
  SessionStatus as SessionStatusSchema,
} from '@/schemas/auth'
import { CurriculumResponse as CurriculumResponseSchema } from '@/schemas/curriculum'
import { DashboardResponse as DashboardResponseSchema } from '@/schemas/dashboard'
import { SchedulerState as SchedulerStateSchema } from '@/schemas/dashboard'
import { MonthlyReport as MonthlyReportSchema } from '@/schemas/evaluation'
import { CalendarResponse as CalendarResponseSchema } from '@/schemas/history'
import { MagangHubProfile as MagangHubProfileSchema } from '@/schemas/profile'
import { ReminderResponse as ReminderResponseSchema } from '@/schemas/reminder'
import {
  NtfyConfig as NtfyConfigSchema,
  TelegramConfig as TelegramConfigSchema,
} from '@/schemas/settings'
import { StipendResponse as StipendResponseSchema } from '@/schemas/stipend'

/** Removes the stored Siapkerja credential and ends the session. */
export async function clearCredentials(): Promise<CredentialStatus> {
  return parse(CredentialStatusSchema, await request('/credential', { method: 'DELETE' }))
}

/** Removes the stored ntfy topic. */
export async function clearNtfyConfig(): Promise<NtfyConfig> {
  return parse(NtfyConfigSchema, await request('/ntfy', { method: 'DELETE' }))
}

/** Removes the stored Telegram bot token and chat id. */
export async function clearTelegramConfig(): Promise<TelegramConfig> {
  return parse(TelegramConfigSchema, await request('/telegram', { method: 'DELETE' }))
}

/** Returns the automatic attendance setup, defaults, and today's state. */
export async function fetchAbsenAutomation(): Promise<AbsenAutomationResponse> {
  return parse(AbsenAutomationResponseSchema, await request('/automation'))
}

/** Returns the attendance calendar for one internship period. */
export async function fetchCalendar(period?: string): Promise<CalendarResponse> {
  const query = period ? `?period=${encodeURIComponent(period)}` : ''
  return parse(CalendarResponseSchema, await request(`/calendar${query}`))
}

/** Returns whether a Siapkerja credential is stored. */
export async function fetchCredential(): Promise<CredentialStatus> {
  return parse(CredentialStatusSchema, await request('/credential'))
}

/** Returns the curriculum of every internship period. */
export async function fetchCurriculum(): Promise<CurriculumResponse> {
  return parse(CurriculumResponseSchema, await request('/curriculum'))
}

/** Returns every block the Ringkasan screen needs in one payload. */
export async function fetchDashboard(): Promise<DashboardResponse> {
  return parse(DashboardResponseSchema, await request('/dashboard'))
}

/** Returns the monthly mentor evaluations, newest first. */
export async function fetchEvaluation(): Promise<MonthlyReport[]> {
  return parse(MonthlyReportSchema.array(), await request('/reports'))
}

/** Returns the ntfy settings. */
export async function fetchNtfyConfig(): Promise<NtfyConfig> {
  return parse(NtfyConfigSchema, await request('/ntfy'))
}

/** Returns the authenticated participant's MagangHub profile. */
export async function fetchProfile(): Promise<MagangHubProfile> {
  return parse(MagangHubProfileSchema, await request('/profile'))
}

/** Returns the reminder schedule, channel, and last run. */
export async function fetchReminder(): Promise<ReminderResponse> {
  return parse(ReminderResponseSchema, await request('/reminder'))
}

/** Returns whether the app is authenticated for this launch. */
export async function fetchSession(): Promise<SessionStatus> {
  return parse(SessionStatusSchema, await request('/session'))
}

/** Returns the allowance claims and the readiness of the next claim. */
export async function fetchStipend(): Promise<StipendResponse> {
  return parse(StipendResponseSchema, await request('/stipend'))
}

/** Returns the Telegram bot settings. */
export async function fetchTelegramConfig(): Promise<TelegramConfig> {
  return parse(TelegramConfigSchema, await request('/telegram'))
}

/** Verifies a credential against MagangHub and starts a session. */
export async function login(request_: LoginRequest): Promise<LoginResult> {
  return parse(LoginResultSchema, await request('/login', { body: request_, method: 'POST' }))
}

/** Ends the current session without removing the stored credential. */
export async function logout(): Promise<SessionStatus> {
  return parse(SessionStatusSchema, await request('/session', { method: 'DELETE' }))
}

/** Runs today's automatic attendance and returns what the engine reported. */
export async function runAbsenNow(): Promise<AbsenRunResult> {
  return parse(AbsenRunResultSchema, await request('/absen/run', { method: 'POST' }))
}

/** Saves the ntfy server and topic. */
export async function saveNtfyConfig(input: NtfyInput): Promise<NtfyConfig> {
  return parse(
    NtfyConfigSchema,
    await request('/ntfy', {
      body: { server: input.server, topic: input.topic },
      method: 'PUT',
    }),
  )
}

/** Saves the Telegram bot token and chat id. */
export async function saveTelegramConfig(input: TelegramInput): Promise<TelegramConfig> {
  return parse(
    TelegramConfigSchema,
    await request('/telegram', {
      body: { chat_id: input.chat_id, token: input.token },
      method: 'PUT',
    }),
  )
}

/** Sends a test reminder through the given channel. */
export async function sendTestReminder(channelId: ReminderChannelId): Promise<TestReminderResult> {
  return (await request('/reminder/test', {
    body: { channel_id: channelId },
    method: 'POST',
  })) as TestReminderResult
}

/** Enables or disables one reminder channel. */
export async function setReminderChannel(
  channelId: ReminderChannelId,
  enabled: boolean,
): Promise<ReminderResponse> {
  return parse(
    ReminderResponseSchema,
    await request('/reminder/channel', {
      body: { channel_id: channelId, enabled },
      method: 'PUT',
    }),
  )
}

/** Registers or removes the reminder tasks in the OS scheduler. */
export async function setReminderSchedulerEnabled(enabled: boolean): Promise<SchedulerState> {
  return toggleScheduler('/reminder/scheduler', enabled)
}

/** Registers or removes the attendance task in the OS scheduler. */
export async function setSchedulerEnabled(enabled: boolean): Promise<SchedulerState> {
  return toggleScheduler('/scheduler', enabled)
}

/** Sends today's attendance using text typed in the manual form. */
export async function submitManualAbsen(texts: ManualAbsenTexts): Promise<AbsenRunResult> {
  return parse(
    AbsenRunResultSchema,
    await request('/absen/manual', { body: texts, method: 'POST' }),
  )
}

/** Replaces the automatic attendance clock-in time and returns the refreshed setup. */
export async function updateClockInTime(time: string): Promise<AbsenAutomationResponse> {
  return parse(
    AbsenAutomationResponseSchema,
    await request('/automation/clock-in', { body: { clock_in_time: time }, method: 'PUT' }),
  )
}

/** Replaces the daily log defaults used by the automatic attendance. */
export async function updateDailyLogDefaults(
  defaults: DailyLogDefaults,
): Promise<AbsenAutomationResponse> {
  return parse(
    AbsenAutomationResponseSchema,
    await request('/automation/daily-log', { body: defaults, method: 'PUT' }),
  )
}

/** Replaces the reminder clock times and returns the refreshed reminder. */
export async function updateReminderTimes(times: string[]): Promise<ReminderResponse> {
  return parse(
    ReminderResponseSchema,
    await request('/reminder/times', { body: { times }, method: 'PUT' }),
  )
}

/** Validates a raw API payload against a schema, failing loudly on drift. */
function parse<T>(schema: { parse: (value: unknown) => T }, value: unknown): T {
  return schema.parse(value)
}

async function toggleScheduler(path: string, enabled: boolean): Promise<SchedulerState> {
  const data = (await request(path, {
    body: { enabled },
    method: 'PUT',
  })) as { scheduler_state: unknown }
  return parse(SchedulerStateSchema, data.scheduler_state)
}
