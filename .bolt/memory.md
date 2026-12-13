# Project memory

## Product intent & audience

- SilverLink: two apps on one Next.js + Supabase project:
  - **SilverLink Customer**: senior AAC (app end-users) sign-up, onboarding, AI matching, calls, safety.
  - **SilverLink Org**: staff-side dashboard at `/org` for organisations (overview, members, AI matching, engagement, invitations, subscription & billing).
- **Platform Administrator console** approves organisation registrations and manages demonstration subscriptions (active/expired/suspended).
- Multilingual customer app; four supported languages (invitation-code labels translated in all four).
- Single shared Supabase backend; one matching engine (Org reads the same tables Customer writes — deliberately not duplicated).

## Brand personality & voice

- Trust/safety-oriented; careful, additive engineering posture (nothing overwritten).

## Visual design & UX direction

- Org dashboard: page-per-concern layout under `/org` (overview, members, matching, engagement, invitations, subscription).
- Subscription payment buttons show "Payment integration coming soon" placeholder — no payment provider integrated.
- Sign-up includes optional "Invitation code" field.

## Decisions, constraints & rationale

- Customer app tables were discovered missing; created fresh and additively matching what existing screens expected; Customer UI preserved, 19 tests pass.
- Invitation redemption enforced via an atomic database function: code valid/active/unexpired/under limit, org approved, subscription active, free capacity — prevents race overfilling the last seat.
- RLS: AACs cannot read other AACs' members/codes/subscription; role escalation blocked at DB level.
- Org registration starts as "Pending Approval"; invitation generation blocked unless org approved, subscription active, capacity free.
- `platform_admin_setup` table grants locked down (no policies, restricted grants).
- One-time admin bootstrap at `/org/admin-setup` gated by server env `SILVERLINK_ADMIN_SETUP_TOKEN` (set in Bolt's project environment variables alongside Supabase creds; never stored in code). First successful claim becomes platform admin; then claim role via that page signed in as the intended admin account.
- Default Data API grants to `anon` are expected platform behavior (RLS blocks rows).
- Dev server required disabling Turbopack on this platform to run.
- App routes: `/` customer landing, `/org` staff dashboard, `/org/register`, `/org/sign-in`, `/org/admin-setup`, `/org/admin` (admin console post-claim).
- Supabase project ID mismatch flagged to user: user referenced project `supabase-orange-elephant` (ID ending `...vuhz`), but app config points to a different project (ID ending `...qtka`); new tables were created on the Bolt-connected project. Awaiting user confirmation which is correct; will reconnect/re-apply if wrong.

## Open questions & assumptions

- Payment integration pending; subscriptions currently manual/demo via admin console.
- Admin token setup not yet confirmed completed by user.
- Which Supabase project is the intended backend (ID mismatch above) unresolved.
- Assumed table schemas inferred from existing Customer screens are correct.