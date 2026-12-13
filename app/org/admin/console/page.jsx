import { OrgShell } from '@/components/org/org-shell'
import { requirePlatformAdmin } from '@/lib/server/admin-guard'
import { createAdminClient } from '@/lib/supabase/admin'
import { SUBSCRIPTION_PLANS } from '@/lib/server/org-data'
import { setOrganisationApproval, assignDemonstrationSubscription } from '../actions'

export default async function AdminConsolePage() {
  const { role } = await requirePlatformAdmin()
  const admin = createAdminClient()

  const { data: organisations, error } = await admin
    .from('organisations')
    .select(
      'id, org_code, name, address, contact_email, approval_status, created_at, subscription_entitlements(plan, status, member_capacity, renewal_date, is_demonstration)',
    )
    .order('created_at', { ascending: false })
  if (error) throw error

  const { count: memberTotal } = await admin.from('sponsored_members').select('id', { count: 'exact', head: true })

  return (
    <OrgShell role={role} orgName="Platform administration">
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold text-foreground">Platform Administrator</h1>
          <p className="text-lg text-muted-foreground">
            {organisations?.length ?? 0} registered organisations &middot; {memberTotal ?? 0} sponsored members across
            the platform.
          </p>
        </div>

        {(organisations ?? []).length === 0 ? (
          <p className="rounded-2xl border border-border bg-card p-6 text-lg text-foreground">
            No organisations registered yet.
          </p>
        ) : (
          (organisations ?? []).map((org) => {
            const entitlement = org.subscription_entitlements?.[0]
            return (
              <section key={org.id} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">{org.name}</h2>
                    <p className="text-base text-muted-foreground">
                      {org.org_code} &middot; {org.contact_email}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-4 py-2 text-base font-bold ${
                      org.approval_status === 'approved'
                        ? 'bg-primary/10 text-primary'
                        : org.approval_status === 'rejected'
                          ? 'bg-destructive/10 text-destructive'
                          : 'bg-accent text-accent-foreground'
                    }`}
                  >
                    {org.approval_status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-base">
                  <span className="rounded-full bg-muted px-3 py-1 text-foreground">
                    Subscription: {entitlement ? entitlement.status : 'none'}
                  </span>
                  <span className="rounded-full bg-muted px-3 py-1 text-foreground">
                    Plan: {entitlement ? entitlement.plan : '—'}
                  </span>
                  <span className="rounded-full bg-muted px-3 py-1 text-foreground">
                    Capacity: {entitlement ? entitlement.member_capacity : '—'}
                  </span>
                  {entitlement?.is_demonstration && (
                    <span className="rounded-full bg-accent px-3 py-1 font-bold text-accent-foreground">
                      Demonstration
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {['approved', 'rejected', 'pending'].map((decision) => (
                    <form key={decision} action={setOrganisationApproval}>
                      <input type="hidden" name="organisationId" value={org.id} />
                      <input type="hidden" name="decision" value={decision} />
                      <button
                        type="submit"
                        className="rounded-lg border border-border px-4 py-2 font-bold text-foreground hover:bg-muted"
                      >
                        {decision === 'approved' ? 'Approve' : decision === 'rejected' ? 'Reject' : 'Set pending'}
                      </button>
                    </form>
                  ))}
                </div>

                <form action={assignDemonstrationSubscription} className="flex flex-wrap items-end gap-3 border-t border-border pt-4">
                  <input type="hidden" name="organisationId" value={org.id} />
                  <div className="flex flex-col gap-1">
                    <label htmlFor={`plan-${org.id}`} className="text-sm font-bold text-foreground">
                      Plan
                    </label>
                    <select
                      id={`plan-${org.id}`}
                      name="plan"
                      defaultValue="growth"
                      className="rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground"
                    >
                      {SUBSCRIPTION_PLANS.map((plan) => (
                        <option key={plan.id} value={plan.id}>
                          {plan.label} ({plan.capacity})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor={`status-${org.id}`} className="text-sm font-bold text-foreground">
                      Status
                    </label>
                    <select
                      id={`status-${org.id}`}
                      name="status"
                      defaultValue="active"
                      className="rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground"
                    >
                      {['active', 'expired', 'suspended', 'cancelled'].map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor={`months-${org.id}`} className="text-sm font-bold text-foreground">
                      Months
                    </label>
                    <input
                      id={`months-${org.id}`}
                      name="months"
                      type="number"
                      min="1"
                      max="36"
                      defaultValue="12"
                      className="rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-primary px-6 py-3 font-bold text-primary-foreground"
                  >
                    Assign demonstration subscription
                  </button>
                </form>
              </section>
            )
          })
        )}
      </div>
    </OrgShell>
  )
}
