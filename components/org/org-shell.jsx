import Link from 'next/link'
import { requireOrgStaff } from '@/lib/server/org-guard'

const NAV_ITEMS = [
  { href: '/org', label: 'Overview' },
  { href: '/org/members', label: 'Members' },
  { href: '/org/matching', label: 'AI Matching' },
  { href: '/org/engagement', label: 'Engagement' },
  { href: '/org/invitations', label: 'Invitations' },
  { href: '/org/subscription', label: 'Subscription' },
]

export function OrgShell({ children, role, orgName }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-baseline gap-3">
            <Link href="/org" className="text-2xl font-bold text-primary">
              SilverLink Org
            </Link>
            <span className="rounded-full bg-muted px-3 py-1 text-sm text-muted-foreground">{orgName}</span>
            <span className="rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground">{role}</span>
          </div>
          <form action="/org/sign-out" method="post">
            <button
              type="submit"
              className="rounded-lg border border-border bg-card px-4 py-2 font-bold text-foreground hover:bg-muted"
            >
              Log out
            </button>
          </form>
        </div>
        <nav aria-label="Org" className="mx-auto flex max-w-6xl flex-wrap gap-2 px-4 pb-3">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-4 py-2 font-bold text-foreground hover:bg-muted"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </main>
    </div>
  )
}
