# PawPal Companion

[![License: Proprietary](https://img.shields.io/badge/license-Proprietary-red.svg)](LICENSE)
[![CI](https://github.com/varunlion30-ai/pawpal-companion/actions/workflows/ci.yml/badge.svg)](https://github.com/varunlion30-ai/pawpal-companion/actions)

PawPal Companion is a pet-care web application built with React, TypeScript, Vite, Tailwind CSS, and Supabase. It brings pet information, reminders, AI-assisted guidance, adoption listings, and service discovery into one interface.

> **Project status:** This repository is actively developed. Some features depend on external services and correct Supabase configuration. Review and test the full deployment—including authentication, database policies, storage permissions, and edge functions—before using it with real users or sensitive data.

## Features

- **AI Pet Assistant** — AI-assisted pet-care conversations through a server-side/edge-function integration.
- **Reminders and notifications** — tools for managing pet-care reminders and notification preferences.
- **Pet health tracking** — pet profiles and weight/BMI-related tracking.
- **Service discovery and maps** — nearby-service interfaces using Mapbox and configured service-location data.
- **Adoption listings** — interfaces for browsing pet adoption listings.
- **Accounts and profiles** — authentication, profile settings, and photo-upload flows.
- **Administration** — admin-facing routes and pages, subject to the configured authorization rules.

Availability and behavior may vary with your deployment configuration and connected services. AI-generated information is not a substitute for veterinary diagnosis or emergency care.

## Technology

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **UI:** Radix-based components and Lucide icons
- **Authentication and data:** Supabase Auth, Postgres, and Storage
- **AI integration:** Supabase Edge Functions and the configured AI provider
- **Maps:** Mapbox
- **Routing and data fetching:** React Router and TanStack Query

## Requirements

- Node.js 20 or a compatible current LTS release
- npm
- A Supabase project
- A Mapbox public token if using map functionality
- Provider credentials for AI functionality, if enabled

## Local development

1. Clone the repository and enter the project directory:

   ```bash
   git clone https://github.com/varunlion30-ai/pawpal-companion.git
   cd pawpal-companion
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a local environment file from the example:

   ```bash
   cp .env.example .env
   ```

4. Set the frontend variables in `.env`:

   ```dotenv
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
   VITE_MAPBOX_PUBLIC_TOKEN=YOUR_MAPBOX_PUBLIC_TOKEN
   ```

   Replace the example values with credentials for your own services. The Supabase URL and publishable/anon key are used by the browser client; use Supabase Row Level Security (RLS) and correct policies to protect data.

5. Start the development server:

   ```bash
   npm run dev
   ```

   Open the local URL printed by Vite in the terminal.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run lint` | Run ESLint |
| `npm run build` | Create a production build |
| `npm run build:dev` | Create a development-mode build |
| `npm run preview` | Preview the built application locally |

## Android APK

The Android wrapper is configured with Capacitor. GitHub Actions can build a **debug APK** for testing.

### Configure APK builds

1. Open the repository's **Settings → Secrets and variables → Actions**.
2. Add these repository secrets:
   - `VITE_SUPABASE_URL` — your Supabase project URL.
   - `VITE_SUPABASE_PUBLISHABLE_KEY` — your Supabase publishable/anon key.
   - `VITE_MAPBOX_PUBLIC_TOKEN` — optional; required for configured Mapbox features.
3. Open **Actions → Build Android APK → Run workflow** (or push a commit to `main`).
4. When the workflow succeeds, open the run and download the `pawpal-companion-debug-apk` artifact. Extract the ZIP to get `app-debug.apk`.

The workflow intentionally fails early if the required Supabase settings are missing, rather than creating an APK whose authentication client is unconfigured. Do not add service-role keys or private provider keys as `VITE_` variables. A debug APK is for testing and is not a signed release build for Play Store distribution.

## Android APK

The Android app is packaged from the same React/Vite application using Capacitor.

### Build an APK with GitHub Actions

1. In the repository, open **Settings → Secrets and variables → Actions → New repository secret**.
2. Add these repository secrets using the values from your Supabase project:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Push to `main` or manually run the **Android APK** workflow from the **Actions** tab.
4. When the workflow succeeds, open its run and download the `pawpal-android-debug-apk` artifact. Extract the ZIP to get `app-debug.apk`.

The workflow builds a **debug APK** for direct testing and installation. It is not a Play Store release build and is not signed with a production release key. Do not distribute it as a production release.

### Build locally

After installing Node.js and Android Studio/Android SDK, run:

```bash
npm install
npx cap add android
npm run android:sync
npx cap open android
```

In Android Studio, build the debug APK from **Build → Build Bundle(s) / APK(s) → Build APK(s)**. Ensure the Supabase frontend environment variables are set before running `npm run build`; otherwise authentication and backend-connected features will not work.

## Supabase and deployment notes

- Configure the required Supabase project URL and publishable key in the frontend environment.
- Configure Edge Functions separately in Supabase with the server-side secrets they require.
- Variables such as `SUPABASE_SERVICE_ROLE_KEY` and private AI-provider keys must **never** use a `VITE_` prefix or be bundled into the browser application.
- Review and apply the required database migrations, RLS policies, storage-bucket settings, and Edge Functions for your environment.
- Configure allowed redirect URLs and email settings in Supabase Auth before testing sign-up, email confirmation, password recovery, and sign-in in a deployed environment.
- Configure the hosting provider to supply the frontend environment variables at build time. Deploy Edge Functions separately where required.

The GitHub Actions workflow runs dependency installation, linting, and a production build on pushes and pull requests targeting `main`. Passing CI does not verify live Supabase authentication or third-party service connectivity.

## Security

- Never commit `.env` files, service-role keys, private provider credentials, or other secrets.
- If a real secret has been exposed, rotate it with the relevant provider; removing a file from the latest revision does not erase it from Git history.
- Keep Supabase RLS enabled and verify that policies enforce ownership and authorization on every relevant table and storage object.
- Validate uploads and user input on the server as well as in the client.
- Test account deletion, authentication recovery, and authorization paths against the deployed backend before production use.

## Contributions

PawPal Companion is proprietary software. Do not copy, modify, redistribute, or submit derivative versions without prior written permission from the copyright holder. Any contribution or collaboration must be agreed with the project owner in advance.

## License

All rights are reserved by the copyright holder. No license to use, copy, modify, or redistribute this software is granted by default, except where applicable law expressly permits such use. See [LICENSE](LICENSE) for details and permission requests.

## Contact

For permission requests or project-related inquiries, contact the repository owner through [GitHub](https://github.com/varunlion30-ai).
