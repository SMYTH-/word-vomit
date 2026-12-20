# Word Vomit — iOS prototype

This branch is a native Capacitor 8 prototype, not an App Store release. The web UI is packaged into the app; native HTTP calls the existing HTTPS Railway backend, with no new production deployment required. Room links point to the public website, allowing browser and iOS users to play together.

## On your Mac

Requirements: Node 24+, Xcode 26 or newer (install an iOS simulator runtime), and Git.

```sh
git clone https://github.com/SMYTH-/word-vomit.git
cd word-vomit
git switch ios-prototype
npm ci
npm run ios:sync
npm run ios:open
```

If you already cloned the repo, use `git fetch origin && git switch ios-prototype` instead.

In Xcode select the App scheme and an iPhone simulator, then press Run (Cmd+R). To run on a physical iPhone, attach it, select it, select App > Signing & Capabilities, and choose your Apple development team. The placeholder bundle identifier is `uk.co.wordvomit.app`; confirm it is available before creating the App Store record. You can test in a simulator without a paid Apple Developer membership.

After editing the web app, run `npm run ios:sync` and rebuild in Xcode. No backend rebuild is necessary. Do not use Capacitor's remote server.url mode for release.

## First-device test

- Confirm the splash, icon, safe areas and home screen.
- Start a practice round; tap tiles and verify haptics on a physical phone.
- Host a game, copy the invite, and join from two web browsers.
- Complete each twist, vote, lock the phone briefly, reopen and verify room reconnection.
- Confirm invite link opens the public game, not the internal capacitor URL.

## Remaining work before App Store

Test native build and real-device networking, signing, accessibility, reliability, reporting/blocking, privacy policy, age rating and screenshots. This branch has not undergone Xcode compilation or App Review.
