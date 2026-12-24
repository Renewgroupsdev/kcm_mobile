# Build, profiles and versioning (bare React Native — no EAS)

The spec asked for EAS-style build profiles. This is a bare React Native CLI project, so profiles are expressed with Gradle build types / Xcode schemes and `src/config/env.ts`.

| Profile | Mock API | How |
|---|---|---|
| development | on | `npm run android` / `npm run ios` (debug build, Metro) |
| preview (testers) | **on** (`ENV.USE_MOCK_API = true`) | `cd android && ./gradlew assembleRelease` (release JS bundle, mock data inside); iOS: Archive with the Release scheme |
| production | off | set `USE_MOCK_API: false`, `API_BASE_URL`, then follow `docs/API_SWAP_GUIDE.md` |

Notes
- `ENV.APP_ENV` is `development` in debug and `production` in release; Dev Menu and demo-login chips are hidden when it is `production`.
- Release signing: `android/app/build.gradle` still signs **release with the debug keystore**. Create a real upload keystore, keep it out of git, and wire it into `signingConfigs.release` before publishing.
- Version: bump `version` in `package.json` (shown in Profile) and keep Android `versionName`/`versionCode` (`android/app/build.gradle`) and iOS `MARKETING_VERSION`/`CURRENT_PROJECT_VERSION` in step. `versionCode` must increase on every Play upload.
- Google Maps: replace `YOUR_GOOGLE_MAPS_API_KEY` in `android/app/src/main/AndroidManifest.xml` (and the iOS Maps key) before using the fleet map.
- Push: add `@react-native-firebase/messaging` + `google-services.json` (Android) / APNs key (iOS) and call `setPushTokenProvider` from `core/services/push` (see API_SWAP_GUIDE → Push).
- iOS: run `cd ios && pod install` on a Mac after `npm install` (new native modules: react-native-keychain, notifee, qrcode/svg).
