import { OrgShell } from '@/components/org/org-shell'
import { requireOrgStaff } from '@/lib/server/org-guard'
import { SUBSCRIPTION_PLANS, loadOrganisationSnapshot } from '@/lib/server/org-data'
import { createAdminClient } from '@/lib/supabase/admin'

export default async function OrgSubscriptionPage() {
  const { role, organisation } = await requireOrgStaff()
  const admin = createAdminClient()
  const snapshot = await loadOrganisationSnapshot(admin, organisation.id)
  const entitlement = snapshot.entitlement

  return (
    <OrgShell role={role} orgName={organisation.name}>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold text-foreground">Subscription &amp; Billing</h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Payment integration is not active yet. Plans and entitlements below are demonstration data managed by the
            SilverLink platform administrator.
          </p>
        </div>

        <section aria-labelledby="current-heading" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
          <h2 id="current-heading" className="text-2xl font-bold text-foreground">
            Current subscription
          </h2>
          {entitlement ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <p className="text-lg text-foreground">
                Plan: <strong className="capitalize">{entitlement.plan}</strong>
              </p>
              <p className="text-lg text-foreground">
                Status: <strong>{entitlement.status}</strong>
              </p>
              <p className="text-lg text-foreground">
                Sponsored member capacity: <strong>{entitlement.member_capacity}</strong>
              </p>
              <p className="text-lg text-foreground">
                Available slots: <strong>{snapshot.availableSlots}</strong>
              </p>
              <p className="text-lg text-foreground">
                Started: {new Date(entitlement.start_date).toLocaleDateString('en-SG')}
              </p>
              <p className="text-lg text-foreground">
                Renews: {new Date(entitlement.renewal_date).toLocaleDateString('en-SG')}
              </p>
              {entitlement.is_demonstration && (
                <p className="rounded-lg bg-accent px-4 py-2 text-base font-bold text-accent-foreground sm:col-span-2">
                  Demonstration subscription assigned manually by the platform administrator. No payment has been
                  processed.
                </p>
              )}
            </div>
          ) : (
            <p className="text-lg text-foreground">
              No subscription yet. A SilverLink platform administrator can assign a demonstration plan.
            </p>
          )}
        </section>

        <section aria-labelledby="plans-heading" className="flex flex-col gap-4">
          <h2 id="plans-heading" className="text-2xl font-bold text-foreground">
            Available plans
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {SUBSCRIPTION_PLANS.map((plan) => (
              <div key={plan.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6">
                <p className="text-2xl font-bold text-foreground">{plan.label}</p>
                <p className="text-lg text-foreground">{plan.capacity} sponsored members</p>
                <button
                  type="button"
                  disabled
                  className="mt-auto cursor-not-allowed rounded-xl bg-muted px-6 py-3 font-bold text-muted-foreground"
                >
                  Payment integration coming soon
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </OrgShell>
  )
}
