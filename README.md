# PawPal Companion

[![License: Proprietary](https://img.shields.io/badge/license-Proprietary-red.svg)](LICENSE)
[![CI](https://github.com/varunlion30-ai/pawpal-companion/actions/workflows/ci.yml/badge.svg)](https://github.com/varunlion30-ai/pawpal-companion/actions)

PawPal Companion is a pet-care web application built with React, TypeScript, Vite, Tailwind CSS, and Firebase. It brings pet information, reminders, AI-assisted guidance, adoption listings, and service discovery into one interface.

> **Project status:** This repository is actively developed. Some features depend on external services and correct Firebase configuration. Review and test the full deployment—including authentication, database policies, storage permissions, and edge functions—before using it with real users or sensitive data.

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
- **Authentication:** Firebase Authentication
- **Database:** Cloud Firestore
- **File uploads:** Cloud Storage for Firebase
- **Server-side tasks:** Firebase Cloud Functions (2nd gen)
- **AI integration:** Callable Cloud Function using the configured Lovable AI gateway
- **Maps:** Mapbox
- **Routing and data fetching:** React Router and TanStack Query

## Requirements

- Node.js 24.12 or newer
- npm
- A Firebase project with Authentication, Cloud Firestore, Storage, and Functions enabled
- Mapbox public token if using map functionality
- Lovable AI gateway key if enabling the AI assistant

## Local development

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/varunlion30-ai/pawpal-companion.git
   cd pawpal-companion
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in the six `VITE_FIREBASE_*` web-app values from Firebase Console → Project settings → Your apps. These values are client configuration, not admin credentials.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Before production use, deploy `firestore.rules`, `storage.rules`, and Cloud Functions. Configure the server-side `LOVABLE_API_KEY` and `MAPBOX_PUBLIC_TOKEN` secrets with Firebase CLI; do not put these private values in Vite variables.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run lint` | Run ESLint |
| `npm run build` | Create a production build |
| `npm run build:dev` | Create a development-mode build |
| `npm run preview` | Preview the built application locally |

## Android APK

GitHub Actions builds a debug APK. Add these repository secrets under **Settings → Secrets and variables → Actions**:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

Then run **Actions → Build Android APK → Run workflow**. Download the `pawpal-companion-debug-apk` artifact from the successful run. It is a debug build, not a signed Play Store release.

## Google Play internal testing

The **Publish Android app to Google Play** workflow creates a signed App Bundle and uploads it to the internal testing track. It does not publish to production.

Before running it:

1. Create an Android upload keystore and keep a secure backup:

   ```bash
   keytool -genkeypair -v -keystore pawpal-upload.jks -alias pawpal-upload -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Add these GitHub Actions repository secrets:
   - `ANDROID_KEYSTORE_BASE64` — output of `base64 < pawpal-upload.jks | tr -d '\n'`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS`
   - `ANDROID_KEY_PASSWORD`
   - `PLAY_SERVICE_ACCOUNT_JSON` — Google Play service-account JSON with access to this app
   - The six `VITE_FIREBASE_*` secrets listed in the Android APK section

   Never commit or send the keystore or private key in chat. Keep the keystore and passwords backed up securely; losing the upload key can block future updates.

3. Run **Actions → Publish Android app to Google Play → Run workflow**. Enter a version code higher than every code already uploaded to Play Console and a numeric version name such as `1.0.0`.

4. Add tester email addresses to the internal testing track in Play Console. After Google Play finishes processing the release, testers can install it from the track’s opt-in link.

## Firebase deployment

Set these GitHub Actions secrets before deploying Cloud Functions:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_SERVICE_ACCOUNT_JSON` (service account JSON with least-privilege deploy permissions)
- `LOVABLE_API_KEY`
- `MAPBOX_PUBLIC_TOKEN`

The deployment workflow compiles the Cloud Functions, deploys the functions, and applies Firestore and Storage rules. Firebase Authentication providers and email templates must be enabled/configured in the Firebase Console.

## Firebase and deployment notes

- Private AI-provider keys and service-account credentials must never use a `VITE_` prefix or be bundled into the browser application.
- Review Firestore and Storage Security Rules against the deployed schema before production. Admin routes require the trusted Firebase Auth custom claim `admin: true`; never grant this claim from client code.
- Configure allowed redirect URLs and email settings in Firebase Auth before testing sign-up, email confirmation, password recovery, and sign-in in a deployed environment.
- Configure the hosting provider to supply the frontend environment variables at build time. Deploy Firebase Cloud Functions through the included deployment workflow.

The GitHub Actions workflow runs dependency installation, linting, and a production build on pushes and pull requests targeting `main`. Passing CI does not verify live Firebase authentication or third-party service connectivity.

## Security

- Never commit `.env` files, service-role keys, private provider credentials, or other secrets.
- If a real secret has been exposed, rotate it with the relevant provider; removing a file from the latest revision does not erase it from Git history.
- Keep Firestore and Storage Security Rules enabled and verify ownership and authorization for every collection and object. The `user_roles` collection is read-only to clients; assign administrator claims only with the Firebase Admin SDK.
- Validate uploads and user input on the server as well as in the client.
- Test account deletion, authentication recovery, and authorization paths against the deployed backend before production use.

## Contributions

PawPal Companion is proprietary software. Do not copy, modify, redistribute, or submit derivative versions without prior written permission from the copyright holder. Any contribution or collaboration must be agreed with the project owner in advance.

## License

All rights are reserved by the copyright holder. No license to use, copy, modify, or redistribute this software is granted by default, except where applicable law expressly permits such use. See [LICENSE](LICENSE) for details and permission requests.

## Contact

For permission requests or project-related inquiries, contact the repository owner through [GitHub](https://github.com/varunlion30-ai).
