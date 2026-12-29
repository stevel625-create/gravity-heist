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

### Before the stores

1. The app ID is `com.zorvexentertainment.gravityheist`. It is permanent once published, so be sure of it first.
2. Replace the stand-ins in `commerce.js` with real in-app purchases and ads, or remove the store. Ad SDKs also need
   consent prompts, and an updated `ios/App/App/PrivacyInfo.xcprivacy`.
3. Build with `node tools/build-web.mjs --release && npx cap sync`, which removes the "open all levels" button.
4. Sign: create an Android upload key and keep it out of git, then `./gradlew bundleRelease`. In Xcode, Product > Archive.
5. Prepare a privacy policy, screenshots and age rating for each store.
