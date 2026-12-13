import Link from 'next/link'
import { OrgShell } from '@/components/org/org-shell'
import { requireOrgStaff } from '@/lib/server/org-guard'
import { loadOrganisationSnapshot } from '@/lib/server/org-data'
import { createAdminClient } from '@/lib/supabase/admin'

function StatCard({ label, value, hint }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-6">
      <p className="text-base font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-4xl font-bold text-foreground">{value}</p>
      {hint && <p className="text-base text-muted-foreground">{hint}</p>}
    </div>
  )
}

export default async function OrgOverviewPage() {
  const { user, role, organisation } = await requireOrgStaff()
  const admin = createAdminClient()
  const snapshot = await loadOrganisationSnapshot(admin, organisation.id)

  const entitlement = snapshot.entitlement
  const planLabel = entitlement ? entitlement.plan.charAt(0).toUpperCase() + entitlement.plan.slice(1) : 'None'

  return (
    <OrgShell role={role} orgName={organisation.name}>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold text-foreground">{organisation.name}</h1>
          <p className="text-lg text-muted-foreground">
            Organisation ID {organisation.org_code} &middot; signed in as {user.email}
          </p>
        </div>

        <section aria-labelledby="approval-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6">
          <h2 id="approval-heading" className="text-2xl font-bold text-foreground">
            Organisation status
          </h2>
          <div className="flex flex-wrap gap-4 text-lg">
            <span className="rounded-full bg-muted px-4 py-2">
              Approval: <strong>{organisation.approval_status}</strong>
            </span>
            <span className="rounded-full bg-muted px-4 py-2">
              Subscription: <strong>{entitlement ? entitlement.status : 'none'}</strong>
            </span>
            <span className="rounded-full bg-muted px-4 py-2">
              Plan: <strong>{planLabel}</strong>
            </span>
            {entitlement?.is_demonstration && (
              <span className="rounded-full bg-accent px-4 py-2 font-bold text-accent-foreground">
                Demonstration data
              </span>
            )}
          </div>
          {organisation.approval_status === 'pending' && (
            <p className="text-lg text-muted-foreground">
              Your registration is waiting for a SilverLink platform administrator to approve it.
            </p>
          )}
        </section>

        <section aria-labelledby="capacity-heading" className="flex flex-col gap-4">
          <h2 id="capacity-heading" className="text-2xl font-bold text-foreground">
            Sponsored member capacity
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Sponsored members" value={snapshot.memberCount} />
            <StatCard label="Max capacity" value={snapshot.capacity || '—'} />
            <StatCard label="Available slots" value={snapshot.availableSlots} />
          </div>
          {entitlement && (
            <p className="text-lg text-muted-foreground">
              Renews on {new Date(entitlement.renewal_date).toLocaleDateString('en-SG')}
            </p>
          )}
        </section>

        <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6">
          <h2 className="text-2xl font-bold text-foreground">Quick links</h2>
          <div className="flex flex-wrap gap-3">
            <Link href="/org/members" className="rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground">
              Manage members
            </Link>
            <Link href="/org/invitations" className="rounded-xl border border-border bg-card px-6 py-3 font-bold text-foreground">
              Generate invitations
            </Link>
            <Link href="/org/subscription" className="rounded-xl border border-border bg-card px-6 py-3 font-bold text-foreground">
              Subscription and billing
            </Link>
          </div>
        </section>
      </div>
    </OrgShell>
  )
}
