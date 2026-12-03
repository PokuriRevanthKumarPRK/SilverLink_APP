import { createClient } from '@supabase/supabase-js'

// Service-role client for trusted server code only (matching, demo seeding, verification status).
// Never import this module from a component or any file that ships to the browser.
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
