# Sidecar Scramble Wi-Fi test
The smallest app that proves an iPhone and an Android can find and talk to each other over Wi-Fi, before any of the game is put in it. Temporary ID: com.collieandhen.sidecartest. Nothing here is used by the chess app.

- `lan-link/`: the native part (a Capacitor plugin). `LanCore.swift` and `LanCore.java` pass lines of text; the `LanLinkPlugin` files add finding (Bonjour) and permissions.
- `www/link.js`: the link as the game sees it (`me`, `send`, `on`, who came and went). `www/test.js`: the test screen. `www/capacitor.js` is a copy from `@capacitor/core`.
- `npm run build:android-half && npm test` checks the link on a computer. On a Mac, `npm run build:iphone-half` first also checks the iPhone half and finding by name. `node test/page.test.cjs` checks the screen.
- Build: `npm ci && npx cap sync`, then `android/gradlew assembleRelease` (sign it outside the repository) or the workflow "Wi-Fi test app" for iPhone.
