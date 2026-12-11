# BitChord Web — unofficial iPhone web player

## [🎵 Open BitChord Web](https://andyrs7.github.io/bitchord-web/)

**Tap the link above to use the player — no download needed.** On iPhone, open it in Safari and choose Share → Add to Home Screen.

An independent browser adaptation of [BitChord Desktop Revived 1.10.1 Final](https://github.com/Bntagaaa/BitChord-Desktop-Revived/tree/1.10.1-Final), itself based on [BitChord](https://github.com/kushagrasinghx/BitChord). Started from the prepared BitChord Web Preview. This is a limited web player, not a feature-complete desktop port or an official BitChord release.

## Music without signing in

Home now loads live, publicly streamable Audius music with search and genre filters. Featured songs from official YouTube artist channels use visible native YouTube players. Shared public Spotify tracks/albums/playlists and YouTube videos/playlists can be opened in official provider players. Music availability, provider playback and account requirements vary. Search results are attributed to their source; Audius is not the entire Spotify/YouTube catalog.

Library keeps imported audio and also contains prepared read-only Spotify and YouTube playlist connectors. **Account connections are not enabled until the owner supplies their own registered public Client IDs and completes provider setup.** No credentials from online examples are used. See [INTEGRATIONS.md](./INTEGRATIONS.md) and [privacy/data handling](./PRIVACY.md).

Spotify uses PKCE with validated state and in-memory tokens; playlist pages and liked songs are read, with playback through Spotify's official player. Google uses its official browser token model for YouTube playlists. This is not a complete YouTube Music library API. In-app live YouTube search is optional and needs a restricted API key; without it, YouTube search covers the featured selection and links to external YouTube search for more results.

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

No YouTube audio extraction, full YouTube Music-specific library access, synced lyrics, AutoMix, crossfade, gapless guarantees, remote sync or complete original-screen parity. Account OAuth is implemented but needs owner configuration and real-account testing. YouTube playback stops when the page is hidden; it is not a background audio source. Audius/direct/imported audio uses the native audio player with best-effort iPhone background controls. Spotify embed playback is controlled by Spotify. Codec support depends on the browser; unsupported formats produce a visible error.

See [VERIFICATION.md](./VERIFICATION.md) for tests performed and the remaining real-device checklist.
