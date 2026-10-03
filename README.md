# PawPal Companion 🐾

PawPal is a responsive React and Supabase pet-care companion. It includes a two-step owner-and-pet onboarding experience, secure email/password authentication, multi-pet profiles, health and Body Condition Score tracking, reminders, nutrition/activity logs, nearby vet services, adoption listings, and a multilingual PawPal AI assistant.

## Links

- **Source code:** [github.com/varunlion30-ai/pawpal-companion](https://github.com/varunlion30-ai/pawpal-companion)
- **Live demo:** Not deployed yet. A public URL can only be added after the frontend is deployed and its Supabase and Edge Function secrets are configured.

For a local demo, complete the setup below and open the Vite URL (normally [http://localhost:5173](http://localhost:5173)).

## Prerequisites

- Node.js 22 LTS and npm 10+
- A Supabase project and [Supabase CLI](https://supabase.com/docs/guides/cli)
- An AI gateway key for the PawPal assistant
- An optional Mapbox public token for the interactive map

## Local setup

```bash
git clone https://github.com/varunlion30-ai/pawpal-companion.git
cd pawpal-companion
cp .env.example .env.local
npm ci
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. Do **not** put AI gateway, Mapbox, service-role, or other private keys in a `VITE_` variable.

## Supabase setup

1. Link the CLI to the intended project: `supabase link --project-ref <project-ref>`.
2. Apply the schema, RLS policies, storage policies, and seed vet data: `supabase db push`.
3. Deploy the edge functions:

   ```bash
   supabase functions deploy pet-assistant
   supabase functions deploy get-mapbox-token
   ```

4. Configure function secrets (these are server-only):

   ```bash
   supabase secrets set <your-ai-secret-name>=your-ai-gateway-key
   supabase secrets set MAPBOX_PUBLIC_TOKEN=your-mapbox-public-token
   supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```

5. Deploy the authenticated account-deletion function: `supabase functions deploy delete-account`.
6. In **Authentication → URL Configuration**, add the production origin and `http://localhost:5173` to Redirect URLs. This is required for email confirmation and password recovery.
7. In **Authentication → Providers**, enable email/password sign-in. Configure SMTP before production so account confirmation and recovery emails are deliverable.

The migrations create the `pet-photos` bucket, RLS policies for user-owned data, the owner-scoped upload policy, chat tables, health/nutrition/activity tables, and the BCS constraint. Apply all migrations before using the application. The current Mapbox integration intentionally displays a graceful fallback if no map token is configured.

## Verification checklist

After deployment, verify the complete owner journey with a non-admin test account:

1. Create an account and complete the confirmation email flow.
2. Add a pet and upload a photo; confirm users cannot upload outside their own `<user-id>/` storage folder.
3. Create feeding, medication, grooming, and vet reminders; allow browser notification permission and verify a reminder notification.
4. Add two weight records and BCS values from 1–9; confirm the Health chart and BCS trend render.
5. Request a password reset; follow the email link and set a new password on `/auth?mode=reset`.
6. Send a PawPal AI message in each supported language and confirm health answers include the veterinary disclaimer.
7. Check the Emergency page both with and without `MAPBOX_PUBLIC_TOKEN` configured.
8. Confirm account deletion with the account email, then verify the auth user, row-level data, and their `pet-photos/<user-id>/` objects are gone.

## Quality checks

```bash
npm run lint
npm run build
```

GitHub Actions runs the same commands for pushes to `main` and pull requests. The frontend builds as a static Vite app; deploy `dist/` to your static host and keep Supabase Edge Functions deployed in the linked project.

## Security notes

- The AI and Mapbox-token functions require a verified Supabase access token.
- All pet, health, reminder, mood, nutrition, and chat data is protected by PostgreSQL RLS.
- Profile and pet photo objects must have the uploading user ID as their first storage path segment.
- Rotate compromised keys immediately. Do not commit `.env.local` or any production secret.

## Scripts

- `npm run dev` — run the Vite development server.
- `npm run lint` — run ESLint.
- `npm run build` — create a production build in `dist/`.
- `npm run preview` — serve the production build locally.

## License

MIT. See [LICENSE](LICENSE).
