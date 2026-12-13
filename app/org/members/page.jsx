import { OrgShell } from '@/components/org/org-shell'
import { requireOrgStaff } from '@/lib/server/org-guard'
import { loadMembersWithProfiles, loadOrganisationSnapshot } from '@/lib/server/org-data'
import { createAdminClient } from '@/lib/supabase/admin'

export default async function OrgMembersPage() {
  const { role, organisation } = await requireOrgStaff()
  const admin = createAdminClient()
  const [members, snapshot] = await Promise.all([
    loadMembersWithProfiles(admin, organisation.id),
    loadOrganisationSnapshot(admin, organisation.id),
  ])

  return (
    <OrgShell role={role} orgName={organisation.name}>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold text-foreground">Member Management &amp; Assisted Onboarding</h1>
          <p className="text-lg text-muted-foreground">
            {members.length} of {snapshot.capacity || '—'} sponsored member seats used.
          </p>
        </div>

        {members.length === 0 ? (
          <p className="rounded-2xl border border-border bg-card p-6 text-lg text-foreground">
            No sponsored members yet. Generate an invitation code and share it with an elderly member so they can
            register in the SilverLink Customer app.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full text-left text-lg">
              <thead className="border-b border-border bg-muted/50">
                <tr>
                  <th className="px-4 py-3 font-bold">Member</th>
                  <th className="px-4 py-3 font-bold">Registration date</th>
                  <th className="px-4 py-3 font-bold">Onboarding</th>
                  <th className="px-4 py-3 font-bold">Age verification</th>
                  <th className="px-4 py-3 font-bold">Available for matching</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => {
                  const profile = member.profiles ?? {}
                  return (
                    <tr key={member.id} className="border-b border-border last:border-b-0">
                      <td className="px-4 py-3 text-foreground">{profile.display_name ?? 'Unknown'}</td>
                      <td className="px-4 py-3 text-foreground">
                        {new Date(member.registration_date).toLocaleDateString('en-SG')}
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        {profile.onboarding_completed ? 'Completed' : member.onboarding_status}
                      </td>
                      <td className="px-4 py-3 text-foreground">{profile.age_verification_status ?? 'unverified'}</td>
                      <td className="px-4 py-3 text-foreground">{profile.available_for_matching ? 'Yes' : 'No'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </OrgShell>
  )
}
