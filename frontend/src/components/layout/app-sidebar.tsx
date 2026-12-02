import {
  BellRingingIcon,
  BookOpenIcon,
  ClockCountdownIcon,
  ClockCounterClockwiseIcon,
  ExamIcon,
  GearSixIcon,
  type Icon,
  SquaresFourIcon,
  UserCircleIcon,
  WalletIcon,
} from '@phosphor-icons/react'
import { Link } from 'react-router'

import type { NavigationView } from '@/types/navigation'
import type { MagangHubProfile } from '@/types/profile'

import { SidebarAccount } from '@/components/layout/sidebar-account'
import { BrandMark } from '@/components/shared/brand-mark'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar'
import { navigationGroups } from '@/lib/navigation'

interface AppSidebarProps {
  activeView: NavigationView | undefined
  profile: MagangHubProfile
}

const viewIcons: Record<NavigationView, Icon> = {
  'auto-attendance': ClockCountdownIcon,
  'auto-reminder': BellRingingIcon,
  curriculum: BookOpenIcon,
  dashboard: SquaresFourIcon,
  evaluation: ExamIcon,
  history: ClockCounterClockwiseIcon,
  profile: UserCircleIcon,
  settings: GearSixIcon,
  stipend: WalletIcon,
}

export function AppSidebar({ activeView, profile }: AppSidebarProps) {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip="Auto Absen MagangHub">
              <Link to="/">
                <BrandMark compact />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {navigationGroups.map((group) => (
          <SidebarGroup key={group.label ?? 'primary'}>
            {group.label && <SidebarGroupLabel>{group.label}</SidebarGroupLabel>}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const Icon = viewIcons[item.view]
                  return (
                    <SidebarMenuItem key={item.view}>
                      <SidebarMenuButton
                        asChild
                        isActive={item.view === activeView}
                        tooltip={item.label}
                      >
                        <Link to={item.path}>
                          <Icon className="size-4" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarAccount profile={profile} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
