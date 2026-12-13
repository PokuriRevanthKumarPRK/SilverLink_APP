import { createInvitation, revokeInvitation } from '@/app/org/actions'
import { OrgShell } from '@/components/org/org-shell'
import { requireOrgStaff } from '@/lib/server/org-guard'
import { loadInvitations, loadOrganisationSnapshot } from '@/lib/server/org-data'
import { createAdminClient } from '@/lib/supabase/admin'

export default async function OrgInvitationsPage() {
  const { role, organisation } = await requireOrgStaff()
  const admin = createAdminClient()
  const [invitations, snapshot] = await Promise.all([
    loadInvitations(admin, organisation.id),
    loadOrganisationSnapshot(admin, organisation.id),
  ])

  const canGenerate =
    role === 'administrator' &&
    organisation.approval_status === 'approved' &&
    snapshot.entitlement?.status === 'active' &&
    snapshot.availableSlots > 0

  return (
    <OrgShell role={role} orgName={organisation.name}>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold text-foreground">Invitations</h1>
          <p className="text-lg text-muted-foreground">
            Every code is linked to {organisation.name} ({organisation.org_code}) and can only register seniors under
            this organisation&apos;s subscription.
          </p>
        </div>

        <section aria-labelledby="generate-heading" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
          <h2 id="generate-heading" className="text-2xl font-bold text-foreground">
            Generate a new invitation code
          </h2>
          {canGenerate ? (
            <form action={createInvitation} className="flex flex-wrap items-end gap-4">
              <div className="flex flex-col gap-2">
                <label htmlFor="expiryDays" className="font-bold text-foreground">
                  Expires in (days)
                </label>
                <input
                  id="expiryDays"
                  name="expiryDays"
                  type="number"
                  min="1"
                  max="365"
                  defaultValue="30"
                  className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="usageLimit" className="font-bold text-foreground">
                  Registration limit
                </label>
                <input
                  id="usageLimit"
                  name="usageLimit"
                  type="number"
                  min="1"
                  max="500"
                  defaultValue="10"
                  className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground"
              >
                Generate code
              </button>
            </form>
          ) : (
            <p className="text-lg text-muted-foreground">
              {!organisation.approval_status || organisation.approval_status !== 'approved'
                ? 'Your organisation must be approved by a SilverLink platform administrator before invitations can be issued.'
                : snapshot.entitlement?.status !== 'active'
                  ? 'Your subscription must be active to issue invitations. See Subscription and billing.'
                  : 'All sponsored member slots are used. Upgrade your plan or free capacity before issuing more invitations.'}
            </p>
          )}
        </section>

        <section aria-labelledby="list-heading" className="flex flex-col gap-4">
          <h2 id="list-heading" className="text-2xl font-bold text-foreground">
            Invitation codes
          </h2>
          {invitations.length === 0 ? (
            <p className="rounded-2xl border border-border bg-card p-6 text-lg text-foreground">No invitations yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full text-left text-lg">
                <thead className="border-b border-border bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 font-bold">Code</th>
                    <th className="px-4 py-3 font-bold">Organisation</th>
                    <th className="px-4 py-3 font-bold">Used</th>
                    <th className="px-4 py-3 font-bold">Expires</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    {role === 'administrator' && <th className="px-4 py-3 font-bold">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {invitations.map((invitation) => (
                    <tr key={invitation.id} className="border-b border-border last:border-b-0">
                      <td className="px-4 py-3 font-mono text-foreground">{invitation.invitation_code}</td>
                      <td className="px-4 py-3 text-foreground">{organisation.org_code}</td>
                      <td className="px-4 py-3 text-foreground">
                        {invitation.usage_count} / {invitation.usage_limit}
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        {new Date(invitation.expiry_date).toLocaleDateString('en-SG')}
                      </td>
                      <td className="px-4 py-3 text-foreground">{invitation.status}</td>
                      {role === 'administrator' && (
                        <td className="px-4 py-3">
                          {invitation.status === 'active' && (
                            <form action={revokeInvitation}>
                              <input type="hidden" name="invitationId" value={invitation.id} />
                              <button
                                type="submit"
                                className="rounded-lg border border-destructive px-4 py-2 font-bold text-destructive hover:bg-destructive/10"
                              >
                                Revoke
                              </button>
                            </form>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </OrgShell>
  )
}
