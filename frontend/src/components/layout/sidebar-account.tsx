import {
  DotsThreeVerticalIcon,
  GearSixIcon,
  SignOutIcon,
  UserCircleIcon,
} from '@phosphor-icons/react'
import { Link } from 'react-router'

import type { MagangHubProfile } from '@/types/profile'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { useLogout } from '@/hooks/use-logout'
import { initialsOf } from '@/lib/format'

interface SidebarAccountProps {
  profile: MagangHubProfile
}

export function SidebarAccount({ profile }: SidebarAccountProps) {
  const { isMobile } = useSidebar()
  const { isLoggingOut, signOut } = useLogout()

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              size="lg"
            >
              <AccountAvatar profile={profile} />
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{profile.name}</span>
                <span className="truncate text-xs">{profile.job_role || profile.email}</span>
              </div>
              <DotsThreeVerticalIcon className="ml-auto size-4" weight="bold" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? 'bottom' : 'right'}
            sideOffset={isMobile ? 8 : 16}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <AccountAvatar profile={profile} />
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{profile.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{profile.email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link to="/profil">
                  <UserCircleIcon className="size-4" />
                  Profil MagangHub
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/pengaturan">
                  <GearSixIcon className="size-4" />
                  Pengaturan
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={isLoggingOut}
              onSelect={() => signOut()}
              title="Akhiri sesi. Absen otomatis tetap berjalan."
            >
              <SignOutIcon className="size-4" />
              Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

function AccountAvatar({ profile }: { profile: MagangHubProfile }) {
  return (
    <Avatar className="size-8 rounded-lg">
      {profile.photo_url ? (
        <AvatarImage
          alt={profile.name}
          className="rounded-[inherit] object-cover object-top"
          src={profile.photo_url}
        />
      ) : null}
      <AvatarFallback className="rounded-lg">{initialsOf(profile.name)}</AvatarFallback>
    </Avatar>
  )
}
