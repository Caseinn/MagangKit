import {
  GithubLogoIcon,
  type Icon,
  InstagramLogoIcon,
  LinkedinLogoIcon,
} from '@phosphor-icons/react'

interface SocialLink {
  href: string
  icon: Icon
  label: string
}

const socialLinks: SocialLink[] = [
  { href: 'https://github.com/Caseinn', icon: GithubLogoIcon, label: 'GitHub Caseinn' },
  {
    href: 'https://instagram.com/ditorifkii',
    icon: InstagramLogoIcon,
    label: 'Instagram ditorifkii',
  },
  {
    href: 'https://linkedin.com/in/ditorifki',
    icon: LinkedinLogoIcon,
    label: 'LinkedIn ditorifki',
  },
]

export function AppFooter() {
  return (
    <footer className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-4 py-3 text-muted-foreground sm:flex-row md:px-6">
      <p className="text-xs">© {new Date().getFullYear()} Auto Absen MagangHub</p>
      <div className="flex items-center gap-4">
        {socialLinks.map((social) => (
          <a
            aria-label={social.label}
            className="transition-colors hover:text-foreground"
            href={social.href}
            key={social.label}
            rel="noreferrer"
            target="_blank"
          >
            <social.icon className="size-4.5" />
          </a>
        ))}
      </div>
    </footer>
  )
}
