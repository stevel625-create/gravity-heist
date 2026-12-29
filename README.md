# Gravity Heist

Open `index.html` in a browser to play; the browser version has no build step. `android/` and `ios/` hold the phone apps,
which wrap the same files with Capacitor.

| File | What it holds |
| --- | --- |
| `engine.js` | Rules, solver and level generator. No DOM. |
| `levels.js` | Generated: 500 campaign levels and 25 premium ones |
| `art.js` | Chapters, crew, suits and all drawing |
| `game.js` | Screens, input, animation, saving |
| `commerce.js` | Products, purchases and rewarded ads (stand-ins) |

**Add missions.** Append a pack to `PACKS` in `tools/build-levels.mjs`, run it (about a minute), then run
`node tools/verify.mjs`, which solves every level again. The pack then needs a level grid in `game.js` (copy the
casino one) and, if it is sold, a product in `commerce.js`. Don't change the seeds, specs or generator behind a
shipped pack: saves are stored by level number.

**Take real money.** Replace `buy` and `rewardedAd` in `commerce.js` with calls to a billing SDK and an ad SDK.
Purchases must then be checked on a server, because saves here can be edited by the player.

## Phone apps

Needs Node 24 or later. Run `npm install` once. `npm run web` copies the game into `www/` with its fonts;
`npm run sync` does that and updates both native projects. Edit the game files at the top level, never `www/`.

**Android** (Android SDK 37, Java 21): `npm run android` writes
`android/app/build/outputs/apk/debug/app-debug.apk`, which installs on any phone with Android 8 or later.

**iOS** (a Mac with Xcode): `npm run ios` opens the project. Choose your team under Signing & Capabilities,
pick a phone or simulator, and press Run. Needs iOS 16 or later.

**GitHub:** `.github/workflows/apps.yml` builds both on every change to `main`. Open the run under Actions to download the
Android APK and the iOS simulator app. The simulator app shows that the iOS project compiles; it can't be installed on an iPhone,
which needs an Apple Developer account and signing.

### Store releases

Run **Release to stores** under Actions on GitHub (`.github/workflows/release.yml`). It builds without the shop, ads and the
"open all levels" button; the casino opens after 100 finished heists instead. Android gives a signed `.aab` to upload in Play
Console. iOS goes straight to TestFlight. Build numbers follow the run number; change the version shown to players in
`android/app/build.gradle` (`versionName`) and Xcode (`MARKETING_VERSION`).

It needs these repository secrets (Settings > Secrets and variables > Actions):

| Secret | What it is |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | The upload keystore, base64, key alias `upload` |
| `ANDROID_KEYSTORE_PASSWORD` | Its password |
| `APPLE_TEAM_ID` | Ten characters, from Membership details at developer.apple.com |
| `ASC_KEY_ID`, `ASC_ISSUER_ID` | From App Store Connect > Users and Access > Integrations |
| `ASC_KEY_P8` | The whole text of that key's `.p8` file. The key needs the Admin role so it can create signing certificates. |

Never commit any of these. The app ID `com.zorvexentertainment.gravityheist` is permanent once published.
Store text and form answers are in `docs/store-listing.md`; the privacy policy is `PRIVACY.md`.

To sell things later, replace the stand-ins in `commerce.js`, turn `SHOP` on in `game.js`, and update the privacy
policy, both stores' data forms and `ios/App/App/PrivacyInfo.xcprivacy`.
