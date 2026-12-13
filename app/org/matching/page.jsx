import { OrgShell } from '@/components/org/org-shell'
import { requireOrgStaff } from '@/lib/server/org-guard'
import { loadMatchingStats } from '@/lib/server/org-data'
import { createAdminClient } from '@/lib/supabase/admin'

function StatCard({ label, value }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-6">
      <p className="text-base font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-4xl font-bold text-foreground">{value}</p>
    </div>
  )
}

export default async function OrgMatchingPage() {
  const { role, organisation } = await requireOrgStaff()
  const admin = createAdminClient()
  const stats = await loadMatchingStats(admin, organisation.id)

  return (
    <OrgShell role={role} orgName={organisation.name}>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold text-foreground">AI Matching Management</h1>
          <p className="text-lg text-muted-foreground">
            Aggregate results from the SilverLink Customer matching engine for your sponsored members.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Onboarded members" value={stats.onboardedMembers} />
          <StatCard label="Available for matching" value={stats.availableForMatching} />
          <StatCard label="Total matches" value={stats.totalMatches} />
          <StatCard label="Accepted friendships" value={stats.acceptedMatches} />
          <StatCard
            label="Average compatibility"
            value={stats.avgCompatibility === null ? '—' : `${Math.round(stats.avgCompatibility * 100)}%`}
          />
          <StatCard label="Sponsored members" value={stats.totalMembers} />
        </div>

        <p className="rounded-2xl border border-border bg-card p-6 text-lg leading-relaxed text-foreground">
          These figures are read directly from the shared SilverLink Customer matching tables. The organisation
          dashboard never re-scores candidates; it reports what the existing engine produced.
        </p>
      </div>
    </OrgShell>
  )
}
