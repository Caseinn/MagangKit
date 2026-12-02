import { type ComponentType, lazy, Suspense, useState } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router'

import type { LoginResult } from '@/types/auth'
import type { NavigationView } from '@/types/navigation'

import { AppFooter } from '@/components/layout/app-footer'
import { AppHeader } from '@/components/layout/app-header'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { Preloader } from '@/components/layout/preloader'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { Skeleton } from '@/components/ui/skeleton'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { usePreloader } from '@/hooks/use-preloader'
import { useProfile } from '@/hooks/use-profile'
import { useSession } from '@/hooks/use-session'
import { NOT_FOUND_DESCRIPTION, NOT_FOUND_TITLE, viewDescriptions } from '@/lib/document-meta'
import { findGroupLabel, findNavigationItem, findViewByPath } from '@/lib/navigation'
import { readSidebarOpen } from '@/lib/sidebar-state'
import { LoginPage } from '@/pages/login-page'

const AbsenPage = lazyPage(() => import('@/pages/absen-page'), 'AbsenPage')
const CurriculumPage = lazyPage(() => import('@/pages/curriculum-page'), 'CurriculumPage')
const DashboardPage = lazyPage(() => import('@/pages/dashboard-page'), 'DashboardPage')
const EvaluationPage = lazyPage(() => import('@/pages/evaluation-page'), 'EvaluationPage')
const HistoryPage = lazyPage(() => import('@/pages/history-page'), 'HistoryPage')
const NotFoundPage = lazyPage(() => import('@/pages/not-found-page'), 'NotFoundPage')
const ProfilePage = lazyPage(() => import('@/pages/profile-page'), 'ProfilePage')
const ReminderPage = lazyPage(() => import('@/pages/reminder-page'), 'ReminderPage')
const SettingsPage = lazyPage(() => import('@/pages/settings-page'), 'SettingsPage')
const StipendPage = lazyPage(() => import('@/pages/stipend-page'), 'StipendPage')

interface LoginLocationState {
  from?: string
}

export function App() {
  const { authenticated, isLoading, markAuthenticated } = useSession()
  const [showPreloader, setShowPreloader] = useState(false)
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-muted/40">
        <Skeleton className="h-9 w-40" />
      </div>
    )
  }

  const handleAuthenticated = (result: LoginResult) => {
    setShowPreloader(true)
    markAuthenticated(result.username)
  }

  const loginTarget = (location.state as LoginLocationState | null)?.from ?? '/'

  return (
    <>
      {showPreloader ? <PreloaderGate onDone={() => setShowPreloader(false)} /> : null}

      <Routes>
        <Route
          element={
            authenticated ? (
              <Navigate replace to={loginTarget} />
            ) : (
              <LoginPage onAuthenticated={handleAuthenticated} />
            )
          }
          path="/login"
        />
        <Route element={authenticated ? <AppShell /> : <RequireAuth />}>
          <Route element={<DashboardPage />} path="/" />
          <Route element={<AbsenPage />} path="/absen-otomatis" />
          <Route element={<ReminderPage />} path="/pengingat-otomatis" />
          <Route element={<CurriculumPage />} path="/kurikulum" />
          <Route element={<HistoryPage />} path="/riwayat" />
          <Route element={<EvaluationPage />} path="/evaluasi" />
          <Route element={<StipendPage />} path="/uang-saku" />
          <Route element={<ProfilePage />} path="/profil" />
          <Route element={<SettingsPage />} path="/pengaturan" />
          <Route element={<NotFoundPage />} path="*" />
        </Route>
      </Routes>
    </>
  )
}

function AppShell() {
  const { profile } = useProfile()
  const location = useLocation()
  const activeView: NavigationView | undefined = findViewByPath(location.pathname)
  const activeItem = activeView ? findNavigationItem(activeView) : undefined
  useDocumentMeta(
    activeItem?.label ?? NOT_FOUND_TITLE,
    activeView ? viewDescriptions[activeView] : NOT_FOUND_DESCRIPTION,
  )

  return (
    <SidebarProvider defaultOpen={readSidebarOpen()}>
      <AppSidebar activeView={activeView} profile={profile} />
      <SidebarInset className="bg-muted/40">
        <AppHeader
          groupLabel={activeView ? findGroupLabel(activeView) : undefined}
          title={activeItem?.label ?? NOT_FOUND_TITLE}
        />
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pt-4 md:px-6">
          <div className="flex flex-1 flex-col gap-4">
            <Suspense fallback={<Skeleton className="h-40 w-full" />}>
              <Outlet />
            </Suspense>
          </div>
        </div>
        <AppFooter />
      </SidebarInset>
    </SidebarProvider>
  )
}

/** Splits a page module into a lazily loaded component named `exportName`. */
function lazyPage<T extends Record<string, unknown>>(load: () => Promise<T>, exportName: keyof T) {
  return lazy(async () => {
    const module = await load()
    return { default: module[exportName] as ComponentType }
  })
}

function PreloaderGate({ onDone }: { onDone: () => void }) {
  const { isExiting, progress } = usePreloader(onDone)
  return <Preloader isExiting={isExiting} progress={progress} />
}

function RequireAuth() {
  const location = useLocation()
  return (
    <Navigate
      replace
      state={{ from: `${location.pathname}${location.search}` } satisfies LoginLocationState}
      to="/login"
    />
  )
}
