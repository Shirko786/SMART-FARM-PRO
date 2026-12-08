# SMART FARM PRO

Offline-first farm management app. The original Pashto RTL interface is intended to be preserved.

## Build
The Android debug APK is built by GitHub Actions from `SMART_FARM_PRO_COMPLETE.html`.
Open **Actions** → **Build Android APK** → latest successful run → **Artifacts**.

## Important
- Keep the original HTML as the app's main entry point.
- Never put database passwords, Neon connection strings, or AI API keys in browser code.
- Neon authentication, access rules, and synchronization must be implemented in a secure server-side layer before investor accounts are used with real data.
