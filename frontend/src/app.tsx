import { useState } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router'

import type { LoginResult } from '@/types/auth'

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
import { viewDescriptions } from '@/lib/document-meta'
import { findGroupLabel, findNavigationItem, findViewByPath } from '@/lib/navigation'
import { readSidebarOpen } from '@/lib/sidebar-state'
import { AbsenPage } from '@/pages/absen-page'
import { CurriculumPage } from '@/pages/curriculum-page'
import { DashboardPage } from '@/pages/dashboard-page'
import { EvaluationPage } from '@/pages/evaluation-page'
import { HistoryPage } from '@/pages/history-page'
import { LoginPage } from '@/pages/login-page'
import { ProfilePage } from '@/pages/profile-page'
import { ReminderPage } from '@/pages/reminder-page'
import { SettingsPage } from '@/pages/settings-page'
import { StipendPage } from '@/pages/stipend-page'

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
          <Route element={<Navigate replace to="/" />} path="*" />
        </Route>
      </Routes>
    </>
  )
}

function AppShell() {
  const { profile } = useProfile()
  const location = useLocation()
  const activeView = findViewByPath(location.pathname)
  const activeItem = findNavigationItem(activeView)
  useDocumentMeta(activeItem.label, viewDescriptions[activeView])

  return (
    <SidebarProvider defaultOpen={readSidebarOpen()}>
      <AppSidebar activeView={activeView} profile={profile} />
      <SidebarInset className="bg-muted/40">
        <AppHeader groupLabel={findGroupLabel(activeView)} title={activeItem.label} />
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pt-4 md:px-6">
          <div className="flex flex-1 flex-col gap-4">
            <Outlet />
          </div>
        </div>
        <AppFooter />
      </SidebarInset>
    </SidebarProvider>
  )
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
