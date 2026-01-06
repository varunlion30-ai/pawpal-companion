# PawPal Companion

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![CI](https://github.com/varunlion30-ai/pawpal-companion/actions/workflows/ci.yml/badge.svg)](https://github.com/varunlion30-ai/pawpal-companion/actions)

PawPal Companion is a full‑stack pet companion web app scaffolded with TypeScript, Vite, Tailwind CSS, and Supabase. It includes an AI Pet Assistant, reminders & health tracking, nearby services (Mapbox), adoption flows, profile/auth, and admin pages.

Features
- AI Pet Assistant (Lovable AI edge function)
- Reminders & notifications
- Health: weight tracking & BMI
- Emergency / Nearby Services (Mapbox integration)
- Adoption listings with breed info
- Profile settings, photo upload, and auth flows
- Admin routing and scaffolding
- Supabase for auth, storage, and data

Tech stack
- Frontend: TypeScript, Vite, React, Tailwind CSS, shadcn-style components
- Backend & services: Supabase (auth, storage, DB), edge function(s) for AI gateway
- Map & location: Mapbox (placeholder integration)
- Package manager: npm (bun.lock present)

Quick start
1. Clone
   git clone https://github.com/varunlion30-ai/pawpal-companion.git
   cd pawpal-companion

2. Install
   npm install
   (or use bun install / pnpm install if preferred)

3. Environment
Create a .env file (do NOT commit it). Example (.env.example):

SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=public-anon-key
SUPABASE_SERVICE_ROLE_KEY=service-role-key
MAPBOX_PUBLIC_TOKEN=pk.your_mapbox_token
LOVABLE_API_KEY=sk.your_lovable_key
VITE_SOME_OTHER_KEY=...

Prefix variables with VITE_ if they need to be exposed to the client as configured in vite.config.ts.

4. Run (dev)
   npm run dev
   Open the URL printed by Vite (usually http://localhost:5173)

Scripts
- npm run dev — start dev server
- npm run build — build for production
- npm run preview — preview the production build

Deployment
- Deploy static frontend and ensure any edge functions are deployed to your provider.
- Set required environment variables in your deployment environment (Supabase, Mapbox, AI keys).

Security & maintenance
- Do NOT commit .env or secrets. If secrets were committed, remove them from the repo history and rotate keys.
- Run dependency audits: npm audit / GitHub Dependabot / Snyk.
- Review Supabase RLS and storage rules for uploads.

Contributing
- Open issues or PRs to discuss changes.
- Follow code style and run linting before submitting PRs.
- Add tests for new features where applicable.

License
This project is licensed under the MIT License — see the LICENSE file for details.

Contact
Owner: varunlion30-ai (https://github.com/varunlion30-ai)
