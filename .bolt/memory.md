# Project memory

## Product intent & audience

- SilverLink: two apps on one Next.js + Supabase project:
  - **SilverLink Customer**: senior AAC (app end-users) sign-up, onboarding, AI matching, calls, safety.
  - **SilverLink Org**: staff-side dashboard at `/org` for organisations (overview, members, AI matching, engagement, invitations, subscription & billing).
- **Platform Administrator console** approves organisation registrations and manages demonstration subscriptions (active/expired/suspended).
- Multilingual customer app; four supported languages (invitation-code labels translated in all four).
- Single shared Supabase backend; one matching engine (Org reads the same tables Customer writes — deliberately not duplicated).

## Brand personality & voice

- Trust/safety-oriented; careful, additive engineering posture (nothing overwritten); transparent with user about what is/isn't AI.

## Visual design & UX direction

- Org dashboard: page-per-concern layout under `/org` (overview, members, matching, engagement, invitations, subscription).
- Subscription payment buttons show "Payment integration coming soon" placeholder — no payment provider integrated.
- Sign-up includes optional "Invitation code" field; eligibility copy states "60 years old" (was 65) in all four languages and server-side check.
- Customer onboarding step 3 uses live camera capture for face age verification; under-60 users blocked with a clear message.
- Staff account creation is a dedicated page (`/org/sign-up`), linked from the sign-in page; sign-up leads into organisation registration.

## Decisions, constraints & rationale

- Customer app tables created fresh and additively to match existing screens; Customer UI preserved, 19 tests pass.
- Invitation redemption via atomic DB function (code valid/active/unexpired/under limit, org approved, subscription active, free capacity) to prevent race overfilling the last seat.
- RLS: AACs cannot read other AACs' members/codes/subscription; role escalation blocked at DB level. Default `anon` Data API grants are expected platform behavior (RLS blocks rows).
- Org registration starts "Pending Approval"; invitation generation blocked unless org approved, subscription active, capacity free.
- `platform_admin_setup` table locked down (no policies, restricted grants).
- Admin bootstrap: no default admin account by design. One-time claim at `/org/admin-setup` gated by server env `SILVERLINK_ADMIN_SETUP_TOKEN` (secret stored in env, never in code/memory; token value must not be recorded here). The Supabase dashboard "Secrets" tab does **not** work (edge functions only) — token must be set in the app env file and the hosting provider (Netlify), then redeployed.
- Admin token env file now created with the token set (works in Bolt preview only). Still pending: add the same env var in Netlify and redeploy; current value is weak/test-only and must be replaced with a long random string before production.
- Staff flow fixed: `/org/sign-in` only signs in existing accounts; separate `/org/sign-up` handles creation (previous gap caused server errors at sign-in).
- Age verification uses **face-api.js** (open-source, in-browser; no API key or server). Photo analysed on-device, never uploaded/saved. Threshold 60+ enforced client-side and server-side.
- Four pre-onboarded demo customer accounts (admin1–admin4@silverlink-demo.org) exist for testing; credentials stored securely, not in memory.
- Matching engine is a weighted similarity algorithm, not AI; Org "AI Matching/Engagement Insights" pages show computed statistics only. Genuine AI insights would require an LLM provider key (user asked; awaiting choice of OpenAI vs Anthropic).
- Dev server required disabling Turbopack on this platform.
- Routes: `/` customer landing, `/org` staff dashboard, `/org/register`, `/org/sign-in`, `/org/sign-up`, `/org/admin-setup`, `/org/admin` (admin console post-claim).
- Supabase project ID mismatch flagged to user (user referenced project ending `...vuhz`; app config points to project ending `...qtka` where new tables were created). Awaiting confirmation.

## Open questions & assumptions

- Payment integration pending; subscriptions manual/demo via admin console.
- Admin setup token added to local env but not yet verified end-to-end (claim at `/org/admin-setup` not confirmed); Netlify env var + redeploy still outstanding.
- Which Supabase project is the intended backend unresolved.
- Whether to add real AI (LLM) to Org insights, and which provider, awaits user decision; user may still want a cloud-based age API instead of face-api.js.
- Assumed table schemas inferred from existing Customer screens are correct.