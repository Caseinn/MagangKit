import { Navigate, Route, Routes, useLocation } from 'react-router'

import { AppFooter } from '@/components/layout/app-footer'
import { AppHeader } from '@/components/layout/app-header'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { Skeleton } from '@/components/ui/skeleton'
import { useCredential } from '@/hooks/use-credential'
import { useProfile } from '@/hooks/use-profile'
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

export function App() {
  const { isLoading, markConfigured, status } = useCredential()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-muted/40">
        <Skeleton className="h-9 w-40" />
      </div>
    )
  }

  if (!status.configured) {
    return <LoginPage onAuthenticated={markConfigured} />
  }

  if (location.pathname === '/login') {
    return <Navigate replace to="/" />
  }

  return <PanelShell />
}

function PanelShell() {
  const { profile } = useProfile()
  const location = useLocation()
  const activeView = findViewByPath(location.pathname)
  const activeItem = findNavigationItem(activeView)

  return (
    <SidebarProvider defaultOpen={readSidebarOpen()}>
      <AppSidebar activeView={activeView} profile={profile} />
      <SidebarInset className="bg-muted/40">
        <AppHeader groupLabel={findGroupLabel(activeView)} title={activeItem.label} />
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pt-4 md:px-6">
          <div className="flex flex-1 flex-col gap-4">
            <Routes>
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
            </Routes>
          </div>
        </div>
        <AppFooter />
      </SidebarInset>
    </SidebarProvider>
  )
}
