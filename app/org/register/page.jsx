import Link from 'next/link'
import { submitOrganisationRegistration } from '@/app/org/actions'

// Organisation registration form. The request is created as pending; a platform
// administrator must approve it before a subscription can be assigned.
export default async function OrgRegisterPage({ searchParams }) {
  const params = await searchParams
  const error = params?.error

  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center bg-background px-6 py-12">
      <form action={submitOrganisationRegistration} className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-foreground">Register your Active Ageing Centre</h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Submit a registration request. A SilverLink platform administrator reviews every request before your
            organisation can subscribe and sponsor members.
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-4 text-base text-destructive">
            {error === 'duplicate' ? 'This account already has a registration.' : 'Please fill in every required field.'}
          </p>
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor="name" className="font-bold text-foreground">
            Organisation name
          </label>
          <input id="name" name="name" type="text" required maxLength={120} className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground" />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="address" className="font-bold text-foreground">
            Organisation address
          </label>
          <input id="address" name="address" type="text" required maxLength={240} className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground" />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="contactEmail" className="font-bold text-foreground">
            Administrator email
          </label>
          <input id="contactEmail" name="contactEmail" type="email" required className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground" />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="contactPhone" className="font-bold text-foreground">
            Contact number (optional)
          </label>
          <input id="contactPhone" name="contactPhone" type="tel" className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground" />
        </div>

        <button type="submit" className="rounded-xl bg-primary px-8 py-4 text-xl font-bold text-primary-foreground">
          Submit registration
        </button>

        <p className="text-base text-muted-foreground">
          Already have a staff account?{' '}
          <Link href="/org/sign-in" className="font-bold text-primary underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </form>
    </main>
  )
}
