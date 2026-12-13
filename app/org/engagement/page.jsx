import { OrgShell } from '@/components/org/org-shell'
import { requireOrgStaff } from '@/lib/server/org-guard'
import { loadMembersWithProfiles } from '@/lib/server/org-data'
import { createAdminClient } from '@/lib/supabase/admin'

export default async function OrgEngagementPage() {
  const { role, organisation } = await requireOrgStaff()
  const admin = createAdminClient()
  const members = await loadMembersWithProfiles(admin, organisation.id)

  const userIds = members.map((member) => member.customer_user_id)
  let feedbackCounts = { enjoyed: 0, connect_again: 0, find_different: 0 }
  let callCount = 0

  if (userIds.length > 0) {
    const [{ data: feedback }, { data: calls }] = await Promise.all([
      admin.from('feedback').select('feedback_type, user_id').in('user_id', userIds),
      admin
        .from('call_sessions')
        .select('id, match_id, matches:matches!inner(user_a, user_b)')
        .or(`user_a.in.(${userIds.join(',')}),user_b.in.(${userIds.join(',')})`),
    ])
    if (feedback) {
      for (const row of feedback) {
        if (feedbackCounts[row.feedback_type] !== undefined) feedbackCounts[row.feedback_type] += 1
      }
    }
    callCount = calls?.length ?? 0
  }

  const totalFeedback = feedbackCounts.enjoyed + feedbackCounts.connect_again + feedbackCounts.find_different

  return (
    <OrgShell role={role} orgName={organisation.name}>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold text-foreground">Friendship Engagement &amp; Follow-up</h1>
          <p className="text-lg text-muted-foreground">
            Post-call feedback and video call activity from your sponsored members.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-6">
            <p className="text-base font-bold uppercase tracking-wide text-muted-foreground">Video calls</p>
            <p className="text-4xl font-bold text-foreground">{callCount}</p>
          </div>
          <div className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-6">
            <p className="text-base font-bold uppercase tracking-wide text-muted-foreground">Feedback received</p>
            <p className="text-4xl font-bold text-foreground">{totalFeedback}</p>
          </div>
          <div className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-6">
            <p className="text-base font-bold uppercase tracking-wide text-muted-foreground">Enjoyed / want again</p>
            <p className="text-4xl font-bold text-foreground">
              {feedbackCounts.enjoyed + feedbackCounts.connect_again}
            </p>
          </div>
        </div>

        {totalFeedback > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full text-left text-lg">
              <thead className="border-b border-border bg-muted/50">
                <tr>
                  <th className="px-4 py-3 font-bold">Feedback type</th>
                  <th className="px-4 py-3 font-bold">Count</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border">
                  <td className="px-4 py-3 text-foreground">Enjoyed the call</td>
                  <td className="px-4 py-3 text-foreground">{feedbackCounts.enjoyed}</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="px-4 py-3 text-foreground">Would connect again</td>
                  <td className="px-4 py-3 text-foreground">{feedbackCounts.connect_again}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-foreground">Prefers someone different</td>
                  <td className="px-4 py-3 text-foreground">{feedbackCounts.find_different}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {userIds.length === 0 && (
          <p className="rounded-2xl border border-border bg-card p-6 text-lg text-foreground">
            Engagement data will appear once your centre has sponsored members using the Customer app.
          </p>
        )}
      </div>
    </OrgShell>
  )
}
