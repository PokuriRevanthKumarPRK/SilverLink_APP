import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { LOCALE_COOKIE, normaliseLocale } from '@/lib/locale'

export async function requireUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { supabase, user: null, errorResponse: jsonError('unauthenticated', 401) }
  }
  return { supabase, user, errorResponse: null }
}

export function jsonError(code, status) {
  return NextResponse.json({ error: code }, { status })
}

export async function currentLocale() {
  const store = await cookies()
  return normaliseLocale(store.get(LOCALE_COOKIE)?.value)
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value) {
  return typeof value === 'string' && UUID_PATTERN.test(value)
}
