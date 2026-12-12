# Arash Android app

This folder contains the Capacitor wrapper for the existing Arash web application.

- Android application ID: `com.amir.arash`
- Display name: `آرش`
- Hosted app: https://amirtkd1378-stack.github.io/Arash_chat_ui/
- The app requires an internet connection; authentication, chat history and memory remain on the existing Supabase backend.

## Build

From this directory:

```bash
npm install
npx cap add android
npx cap sync android
```

Open the generated `android` project in Android Studio or AndroidIDE, then build an APK using the Build APK action.

Do not put Supabase service-role keys, Cloudflare API tokens, user data, or a distributable APK in this public repository. The frontend may use only the public Supabase publishable/anon key protected by database policies.

## Private beta updater

The isolated beta package is built as `com.amir.arash.beta`, version 1.0.2 (versionCode 3), and signed with the persisted private beta key. Release APKs are uploaded to the private Supabase `app-releases` bucket; the public repository contains no APK or signing key.
