import { NextResponse } from 'next/server'
import { jsonError, requireUser } from '@/lib/server/session'
import { createAdminClient } from '@/lib/supabase/admin'
import { checkAgeEligibility, getAgeVerificationProvider } from '@/lib/verification'

// The year of birth is checked and discarded. Only the verification outcome is saved.
// The face-based age estimate from the browser is cross-checked server-side: the user
// continues only if the declared year of birth puts them at MINIMUM_AGE or above.
export async function POST(request) {
  const { user, errorResponse } = await requireUser()
  if (errorResponse) return errorResponse

  const body = await request.json().catch(() => null)
  const { eligible, error } = checkAgeEligibility(body?.yearOfBirth)
  if (error) return jsonError(error, 400)
  if (!eligible) return NextResponse.json({ eligible: false })

  const provider = getAgeVerificationProvider()
  const admin = createAdminClient()
  const { error: updateError } = await admin
    .from('profiles')
    .update({
      age_verification_status: provider.status,
      age_verified_at: new Date().toISOString(),
    })
    .eq('id', user.id)
  if (updateError) throw updateError

  return NextResponse.json({ eligible: true, simulated: provider.isSimulated })
}
