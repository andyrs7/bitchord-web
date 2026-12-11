# BitChord Web — unofficial iPhone web player

## [🎵 Open BitChord Web](https://andyrs7.github.io/bitchord-web/)

**Tap the link above to use the player — no download needed.** On iPhone, open it in Safari and choose Share → Add to Home Screen.

An independent browser adaptation of [BitChord Desktop Revived 1.10.1 Final](https://github.com/Bntagaaa/BitChord-Desktop-Revived/tree/1.10.1-Final), itself based on [BitChord](https://github.com/kushagrasinghx/BitChord). Started from the prepared BitChord Web Preview. This is a limited web player, not a feature-complete desktop port or an official BitChord release.

## Listen

Open the GitHub Pages site in Safari. Share → Add to Home Screen. Import audio you own or have permission to play, or add an authorized direct HTTPS audio URL. Tap Play before locking your phone. Local tracks are stored in IndexedDB on that device; the app does not upload them. Keep the originals because iOS can evict website storage. Direct audio links need internet access. Do not put private audio, passwords, account tokens or signed private URLs in this repository.

Uses one persistent HTML audio element, playback audio-session hints where supported, and Media Session metadata/actions for play, pause, previous, next, seek and stop. Background playback, headset controls, artwork and automatic next-track while locked depend on Safari/iOS and require physical iPhone testing. The service worker caches the application files; it does not keep JavaScript running or cache remote music. There are no silent-audio tricks or wake locks.

## Changes from the prepared preview

- Shuffle uses a concrete queue reflected in Up next; Previous follows playback history.
- Repeat off / all / one; manual Next skips repeat-one.
- Saved track, position and playback options restore without autoplay.
- Old play-request rejections cannot overwrite a newly selected track's status.
- Storage startup completes before import; deletion failures preserve the visible library.
- Accessible import button, labeled link fields, navigation icons, empty/search states and iPhone safe-area layout.
- Added automated playback-state and offline-asset validation; no external runtime dependencies.

## Develop and test

Serve this folder with any static HTTP server. No build or package installation is needed. Run `node --test tests/*.test.js` with Node 24. For local checks use localhost; service workers require a secure context (HTTPS or localhost). Relative file paths support GitHub Pages project subdirectories.

GitHub Actions runs syntax and regression checks on pushes and pull requests. Pages deployment uses `main` / repository root after checks pass. `.nojekyll` serves the static files directly.

## Attribution and license

GPLv3; the original LICENSE is retained. Original contributors retain their rights. This adaptation changes the supplied Web Preview's JavaScript, HTML, CSS, service worker and documentation, and adds queue helpers and tests. Original BitChord logo, app icons and transport glyphs are retained from the supplied source. Names and marks identify the upstream project and do not imply endorsement. Third-party marks and assets remain subject to their own rights. System fonts are used; no upstream font binaries are redistributed.

Source mapping (upstream paths):

| Web asset / design | Original source |
| --- | --- |
| Red accent and dark surfaces | `app/src/main/java/com/music/bitchord/ui/theme/Theme.kt` |
| Mini-player and pill navigation references | `app/src/main/java/com/music/bitchord/ui/components/MiniPlayer.kt`, `FloatingBottomBar.kt` |
| Icons and logo | `desktopApp/src/main/composeResources/drawable/app_icon*`, `bitchord_logo_original.svg` |
| Transport glyphs | `desktopApp/src/main/composeResources/drawable/player_transport_*.svg` |
| Queue behavior references | `shared/src/jvmSharedMain/kotlin/com/music/bitchord/playback/Queue*.kt` |

No desktop installation files or settings are modified. This repository contains only the separate web adaptation.

## Limitations and verification

No YouTube Music catalog/extraction, Google/Spotify login, synced lyrics, AutoMix, crossfade, gapless guarantees, remote sync or complete original-screen parity. Authorized provider integrations would need a separate implementation through official playback APIs. Codec support depends on the browser; MP3/AAC/M4A/WAV are suitable files to try, and unsupported formats produce a visible error.

See [VERIFICATION.md](./VERIFICATION.md) for tests performed and the remaining real-device checklist.
