# Phone app for the chess game

The browser game, wrapped with Capacitor 9 so it runs as an iPhone app with no internet. The game itself is not edited here:
`www/` is a generated copy of `/mnt/project-files/game-mocks/`, owned by the game thread.

| Task | Command (Node 24+) |
| --- | --- |
| Set up | `npm ci` |
| Take in the latest game | `npm run refresh -- /path/to/game-mocks` |
| Check it works offline | `npm test` (Chrome; set `CHROME` to its path if needed). Pictures go in `build/shots/` |
| Copy it into the iPhone project | `npm run sync` |

- `scripts/refresh.mjs` stops with a message if the game starts loading something from the internet.
- `scripts/app.css` keeps controls clear of the camera cut-out and home bar.
- Changed by hand in `ios/`: sound ignores the silent switch (`AppDelegate.swift`), portrait only, iPhone only, icon and launch picture.
- Builds: `.github/workflows/ios.yml`, started by hand, on GitHub's `xcode-27` Macs. Unticked, it builds for the simulator and saves pictures and logs to the `build-results` branch (replaced each run); no Apple account needed. Ticked, it sends to TestFlight.

## Before the first TestFlight build
1. Settle the app ID (`com.marksmeed.chessgame`, in `capacitor.config.json` and `ios/App/App.xcodeproj/project.pbxproj`). It can't change after the first upload. The name can change until release: `appName`, and `CFBundleDisplayName` in `Info.plist`. "Quirky Chess" is only a working name.
2. In App Store Connect, register the app ID and create the app record.
3. Make a team API key with the Admin role (needed for Apple to manage the signing certificate) and add these GitHub secrets: `APPLE_API_KEY` (whole .p8 file), `APPLE_API_KEY_ID`, `APPLE_API_ISSUER_ID`, `APPLE_TEAM_ID`.

## Before the App Store
- Replace the pretend shop with real in-app purchases, or hide it.
- Check the real iPhone for speed, heat and sound.
- Saves live in the web view's local storage. Move them to native storage before release.
- Icon and launch picture are stand-ins made from the car king.
