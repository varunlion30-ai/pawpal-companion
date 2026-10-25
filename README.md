# PawPal Companion

[![License: Proprietary](https://img.shields.io/badge/license-Proprietary-red.svg)](LICENSE)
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

VITE_MAPBOX_PUBLIC_TOKEN=pk.your_mapbox_token
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=public-anon-key
SUPABASE_SERVICE_ROLE_KEY=service-role-key
LOVABLE_API_KEY=sk.your_lovable_key
VITE_SOME_OTHER_KEY=...

Notes:
- Use VITE_ prefix for variables that must be exposed to the client (e.g., VITE_MAPBOX_PUBLIC_TOKEN).
- Keep secrets (service role keys, private API keys) out of client-exposed variables and store them only in server/edge environment variables or GitHub/host provider secrets.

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
- This is a proprietary project. Do not submit copied, modified, or redistributed versions without prior written permission.
- External contributions require prior agreement from the project owner.

License
This project is proprietary and all rights are reserved by the copyright holder. No license or permission to use, copy, modify, or redistribute the source code is granted by default. See the [LICENSE](LICENSE) file for details. For permission requests, contact the repository owner through the GitHub profile linked above.

Contact
Owner: varunlion30-ai (https://github.com/varunlion30-ai)
