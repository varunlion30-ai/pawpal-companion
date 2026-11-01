# PawPal Companion

[![License: Proprietary](https://img.shields.io/badge/license-Proprietary-red.svg)](LICENSE)
[![CI](https://github.com/varunlion30-ai/pawpal-companion/actions/workflows/ci.yml/badge.svg)](https://github.com/varunlion30-ai/pawpal-companion/actions)

PawPal Companion is a pet-care application built with React, TypeScript, Vite, Tailwind CSS and Firebase. It brings pet information, reminders, AI-assisted guidance, adoption listings and service discovery into one interface.

## Technology

- **Frontend:** React, TypeScript, Vite and Tailwind CSS
- **Authentication:** Firebase Authentication
- **Database:** Cloud Firestore
- **File storage:** Cloud Storage for Firebase
- **Backend:** Firebase Cloud Functions (2nd generation)
- **AI integration:** Server-side function calling the configured AI provider
- **Maps:** Mapbox
- **Android:** Capacitor

## Firebase project setup

1. Create a Firebase project in the [Firebase Console](https://console.firebase.google.com/).
2. Register a Web App in Project settings → General → Your apps.
3. Enable the sign-in methods required by the app in Authentication → Sign-in method.
4. Create a Cloud Firestore database and a Cloud Storage bucket.
5. Install the Firebase CLI and authenticate:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add
   ```
6. Copy `.env.example` to `.env` and populate the six `VITE_FIREBASE_*` values from the Web App configuration. Add `VITE_MAPBOX_PUBLIC_TOKEN` only if using map features.
7. Install and run the app:
   ```bash
   npm install
   npm run dev
   ```

The Firebase Web App configuration is intended to be present in a browser application. Protect data with Firebase Authentication, Firestore Security Rules and Storage Security Rules; never put Admin SDK credentials or private provider keys in a `VITE_*` variable.

## Firebase backend

Cloud Functions live in `functions/`. They use the Firebase Admin SDK and callable HTTPS functions, which receive verified Firebase Authentication context from the SDK.

Set the AI provider key as a Firebase Functions secret (do not commit it):
```bash
firebase functions:secrets:set LOVABLE_API_KEY
``

Build and deploy:
```bash
cd functions
npm install
npm run build
cd ..
firebase deploy --only functions,firestore:rules,storage
``

The repository includes baseline Firestore and Storage rules. Review and adapt the rules to the final collection layout before production. The client-side feature migration and any data import must be completed and tested against your Firebase project before treating the app as production-ready.

## Android APK

The Android wrapper uses Capacitor. For GitHub Actions APK builds, add these repository secrets under Settings → Secrets and variables → Actions:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_MAPBOX_PUBLIC_TOKEN` (optional)

Run the **Build Android APK** workflow from the Actions tab. A successful run uploads `pawpal-companion-debug-apk`. The debug APK is for testing and is not a signed Play Store release.

## Data migration

Changing backend providers does not copy existing records. Export the existing data before retiring the old backend, then transform and import it into Firestore. User passwords cannot be exported as plaintext; users may need to complete Firebase account setup or password reset. Verify pet photos, ownership fields, timestamps, references and access rules after import.

## Security and operational notes

- Never commit `.env`, Firebase service-account JSON, Admin SDK credentials or private provider keys.
- Store private function secrets with Firebase Functions secrets.
- Test account deletion, ownership rules, upload validation, authentication recovery and administrative authorization before production use.
- AI-generated information is not a substitute for veterinary diagnosis or emergency care.

## License

PawPal Companion is proprietary software. All rights are reserved by the copyright holder. No license to use, copy, modify or redistribute this software is granted by default, except where applicable law expressly permits such use. See [LICENSE](LICENSE) for details.
