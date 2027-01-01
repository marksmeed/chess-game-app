# Phone app for the chess game

The browser game, wrapped with Capacitor 9 so it runs as an iPhone and Android app with no internet. The game itself is not edited here:
`www/` is a generated copy of `/mnt/project-files/game-mocks/`, owned by the game thread.

| Task | Command (Node 24+) |
| --- | --- |
| Set up | `npm ci` |
| Take in the latest game | `npm run refresh -- /path/to/game-mocks` |
| Check it works offline | `npm test` (Chrome; set `CHROME` to its path if needed). Pictures go in `build/shots/` |
| Copy it into the iPhone and Android projects | `npm run sync` |

- `scripts/refresh.mjs` stops with a message if the game starts loading something from the internet.
- `scripts/app.css` keeps controls clear of the camera cut-out and home bar.
- Changed by hand in `ios/`: sound ignores the silent switch (`AppDelegate.swift`), portrait only, iPhone only, icon and launch picture.
- Builds: `.github/workflows/ios.yml`, started by hand, on GitHub's `xcode-27` Macs. `simulator` takes pictures and saves them and logs to the `build-results` branch (replaced each run). `iphone` compiles for a real iPhone without signing. `testflight` also signs and uploads it, and is the only one that needs the Apple secrets.

- `scripts/app.js` makes Android's Back button work.

## Free game, full game and the shop
- Who a build is for: `node scripts/edition.mjs public|open|pretend`, then `npm run sync`, then build. The repository holds `public` (locked, really sells), so forgetting the step can't give the full game away. `open` is for the closed test, and its version name ends in `-open`. `pretend` is for the separate test app. A refresh goes back to `public`.
- **Before anything goes on the production track:** `node scripts/check-public.mjs <bundle>.aab`. Never use "Promote release" on the closed test's build, as that one is open.
- What is free: the `PLAN` list in the game (`story-src/paid/paid.js`). Launch day, which starts the monthly games: `scripts/edition.json`.
- `scripts/shop.js` joins the game to the phone's store. On Android that is `ShopPlugin.java` (Google Play Billing 9). On the iPhone it is `ShopPlugin.swift` (StoreKit 2), which has the same `load`, `buy` and `changed`, plus the `restore` Apple asks for. In App Store Connect the products must be non-consumables.
- Product ids, which can never be changed or reused: `full_game`, `army_road_gang`, `army_scrap_orcs`, `army_knights`, `army_ghosts`, `army_pumpkins`. All are bought once and kept.
- `play_licence_key` in `strings.xml` is still empty. Fill it in from Play Console, so that faked purchases are ignored.
- `node tests/shop.mjs` checks the locks, buying, refunds and restoring against a make-believe Google.

## Android
- `.github/workflows/android.yml` runs on pull requests or by hand: it builds the Play Store bundle, then plays the app on a simulated phone (`scripts/android-test.sh`, `tests/android.mjs`). Downloads: `bundle`, `test-app`, `results`.
- The bundle leaves here **unsigned**. The upload key must never go in this repository; it is kept in the project's files, under `android-release/`. Sign with `jarsigner -keystore <key> unsigned.aab upload`.
- Raise `versionCode` in `android/app/build.gradle` for every upload to Google.
- Changed by hand in `android/`: portrait only, marked as a game, icon and launch screen, OpenGL ES 3 needed.
- Store pictures and wording are in `store/`.

## Before the first TestFlight build
1. The app ID is settled: Mark chose `com.collieandhen.chessgame` on 1 January 2027 (it is in `capacitor.config.json` and `ios/App/App.xcodeproj/project.pbxproj`). It can't change after the first upload. The name can change until release: `appName`, and `CFBundleDisplayName` in `Info.plist`. "Quirky Chess" is only a working name.
2. In App Store Connect, register the app ID and create the app record.
3. Make a team API key with the Admin role (needed for Apple to manage the signing certificate) and add these GitHub secrets: `APPLE_API_KEY` (whole .p8 file), `APPLE_API_KEY_ID`, `APPLE_API_ISSUER_ID`, `APPLE_TEAM_ID`.

## Before the App Store
- Make the products in App Store Connect and try buying one with a sandbox account. The iPhone half of the shop has only been compiled.
- Check the real iPhone for speed, heat and sound.
- Saves live in the web view's local storage. Move them to native storage before release.
- Icon and launch picture are stand-ins made from the car king.
