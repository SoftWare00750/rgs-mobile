# Result Generation System — Mobile (React Native / Expo)

A native iOS + Android port of the **Result Generation System** web app
(`SoftWare00750/Resultgenerationsystem`, Next.js). It talks to the **same REST backend**
(Express + Postgres), so web and mobile share users, schools, students and results.

## Requirements (Expo SDK 58)

- **Node.js 22.13 or newer** (`node -v`). SDK 58 will not run on Node 18/20.
- Expo Go from the app store must support **SDK 58** (update it if the QR code is rejected),
  or use a development build / `eas build`.
- Always install fresh on your own machine: `npm install` (do not copy `node_modules` between operating systems).

## Run it

```bash
npm install
npx expo start          # press a (Android) / i (iOS) or scan the QR with Expo Go
```

API URL defaults to `https://backend-resultgen.onrender.com/api`. Override with
`EXPO_PUBLIC_API_URL` (copy `.env.example` to `.env`) or `expo.extra.apiUrl` in `app.json`.
On a physical device use your computer's LAN IP, not `localhost`.

> Render's free tier sleeps — the first request can take ~30 s. The API client allows for this.

Build installable apps: `npm i -g eas-cli && eas build -p android` (or `-p ios`).

## Ads (Google AdMob)

AdSense does not serve inside native apps — **AdMob** is Google's product for that, and it pays out through the same Google account.
Banner ads show at the bottom of every logged-in screen (not on login/signup/payment).

- Ad unit IDs and the on/off switch come from the backend (`GET /api/app-config`), so you can change or pause ads without a new build.
- The app ships with Google's **test** app IDs in `app.json`. Before releasing, replace `androidAppId` / `iosAppId` in the `react-native-google-mobile-ads` plugin entry with your real AdMob **app** IDs, and set the backend `ADMOB_BANNER_*` **unit** IDs.
- The AdMob SDK is native code: **Expo Go no longer works**. Use `npx expo run:android` / `eas build --profile development`. In dev builds only Google test ads are shown.
- A consent form (Google UMP) is shown automatically where law requires it.

## What was ported

| Web (Next.js)                         | Mobile                                                         |
|---------------------------------------|----------------------------------------------------------------|
| `app/*` routes + `ProtectedRoute`     | Expo Router file routes, `RoleStack` guard per role            |
| Sidebar `DashboardLayout`             | Role-coloured bottom tabs + "More" menu                        |
| `localStorage` JWT                    | `expo-secure-store` (Keychain / Keystore)                      |
| WebCrypto encrypted cache             | Network-first `AsyncStorage` cache, wiped on logout            |
| `jsPDF` / react-pdf sheets            | HTML templates → `expo-print` → native share sheet             |
| Paystack Inline popup                 | Paystack hosted checkout in a `react-native-webview`           |
| File `<input>` + canvas compress      | `expo-image-picker` + `expo-image-manipulator`                 |
| shadcn/ui + Tailwind                  | Small custom UI kit in `src/ui` (same monochrome look)         |

All four roles are implemented: **Admin, Teacher, Parent, Central Admin**
(auth codes, sessions, classes + subjects, students, results wizard, publish/unpublish,
PDF export, school settings, school onboarding, storage, platform settings, forgot-password,
admin signup with email verification + plan + card).

Report layouts (chosen by class + result type, identical rules to the web `getReportStyle`):
preschool checklist · nursery · primary · standard (JSS/SS, WAEC or Genius scale) · midterm.

## Project layout

```
app/            Expo Router screens (auth/, admin/, teacher/, parent/, central_admin/)
src/services/   API services (1:1 with the web's lib/services)
src/features/   Shared screens: ResultWizard, ResultsScreen, StudentsScreen, ClassesScreen…
src/pdf/        buildHtml.ts (5 templates) + index.ts (print/share)
src/lib/        api client, cache, types (copied unchanged from the web), validation
src/ui/         Buttons, inputs, sheets, toasts
```

## Things to know

* **Report extras** (gender, DOB, height, weight, class size, checklists, grading variant…) are sent both as
  top-level fields and inside `extraData`, and read back from either `extra_data` or top-level — the backend
  source isn't in the web repo, so confirm which it persists.
* **PDF differences**: the web draws with jsPDF at fixed coordinates; mobile uses HTML/CSS, so spacing differs
  slightly and the circular school stamp is omitted. Rotated subject headers are horizontal.
* **Paystack**: confirm your backend's `callback_url` includes `reference` / `trxref` (Paystack's default does).
  Otherwise users tap "I've completed the payment", which verifies the saved reference.
* **Offline cache** is not encrypted beyond OS file protection (the web version encrypted it). It contains
  student data — keep device screen locks on, or swap in an encrypted store (e.g. `react-native-mmkv`).
* Parents view results in-app only (same as web); PDF export is for teachers/admins.

## Building an installable Android APK (no Play Store needed)

```bash
npm install -g eas-cli        # once
eas login
eas build -p android --profile production   # signed APK, version code auto-increments
```

EAS creates and stores the signing key on the first build – **keep using the same key**, because Android only
installs an update over an existing install when the signature matches.
On the phone: open the build's download link → allow "Install unknown apps" for the browser/file manager when asked → install.
Play Protect may show an "unrecognised developer" prompt for any app installed outside the Play Store; choose
*More details → Install anyway*. Distribution through Google Play removes that prompt.

Permissions the app requests: internet, camera (take student photos), photo access (logos/signatures/photos).
Microphone and draw-over-apps are explicitly blocked; app data is excluded from Android backups.

## Loading screen
`src/ui/BrandedLoading.tsx` is shown while the saved session is restored. It matches the native splash
(`expo-splash-screen` plugin in `app.json`, artwork `assets/splash-icon.png`). Minimum display time is
`MIN_LOADING_MS` in `app/_layout.tsx`.
