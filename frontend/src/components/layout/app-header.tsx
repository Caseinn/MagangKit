import { PageBreadcrumb } from '@/components/layout/page-breadcrumb'
import { ThemeSwitcher } from '@/components/layout/theme-switcher'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'

interface AppHeaderProps {
  groupLabel?: string
  title: string
}

export function AppHeader({ groupLabel, title }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 before:absolute before:inset-0 before:bg-muted/40 before:[mask-image:linear-gradient(var(--muted),var(--muted)_70%,transparent_100%)] before:backdrop-blur-sm">
      <div className="mx-auto w-full max-w-7xl px-4 pt-3 md:px-6">
        <div className="relative flex items-center gap-2 rounded-xl border bg-card px-3 py-2 shadow-xs">
          <SidebarTrigger className="shrink-0" />
          <Separator className="h-4 shrink-0" orientation="vertical" />
          <PageBreadcrumb groupLabel={groupLabel} title={title} />
          <div className="ml-auto shrink-0">
            <ThemeSwitcher />
          </div>
        </div>
      </div>
    </header>
  )
}
