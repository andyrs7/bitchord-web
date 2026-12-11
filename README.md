# BitChord Web — unofficial iPhone web player

## [🎵 Open BitChord Web](https://andyrs7.github.io/bitchord-web/)

**Tap the link above to use the player — no download needed.** On iPhone, open it in Safari and choose Share → Add to Home Screen.

An independent browser adaptation of [BitChord Desktop Revived 1.10.1 Final](https://github.com/Bntagaaa/BitChord-Desktop-Revived/tree/1.10.1-Final), itself based on [BitChord](https://github.com/kushagrasinghx/BitChord). Started from the prepared BitChord Web Preview. This is a limited web player, not a feature-complete desktop port or an official BitChord release.

## Paste your playlists

No account connection, Client ID or API key needed. In your music app choose **Share → Copy link**, then open BitChord **Library** (or tap **Paste a playlist link** on Home), paste, optionally name it and tap **Save playlist**. Your links are saved on this device, with rename, duplicate detection and removal.

- Full Spotify and YouTube / YouTube Music links offer official embedded players plus a link to the original service.
- Pandora, Apple Music, SoundCloud, Deezer, TIDAL, Amazon Music and short Spotify share links open in their own service.
- This saves a bookmark, not a downloaded playlist or copied track list. Playback, subscriptions and private content stay under the provider's rules. No automatic account syncing.

See [sharing help](./INTEGRATIONS.md) and [privacy/data handling](./PRIVACY.md). The prior account connector and developer configuration have been removed.

## Music without signing in

Home includes popular artist starting points, live Audius trending music, Made for you and My mix. Like a song or save it to My mix to strengthen artist/genre preferences; plays count less. An explainable on-device ranking blends matching artist/genre results with trending discoveries and limits repeated artists. This is a lightweight recommender, not a remote AI model. My mix and taste preferences persist only in this browser. Catalog songs saved to My mix remain service links, not copied audio. Pasted provider playlist bookmarks cannot reveal their contents or train taste automatically. Reset taste and My mix clears those recommendation signals while leaving playlist bookmarks and imported files intact.

Home opens to playable Audius music, genre browsing, weekly discovery and a locally saved Recently played shelf. Tapping a song starts audio while you keep browsing; the mini-player opens Now playing. Search has Songs, Artists and Albums categories with mainstream catalog metadata from Apple's public search endpoint. Catalog rows link to Apple Music and Spotify; they are not playable BitChord streams. A separate Play here section contains available full Audius audio with Play next and Add to queue actions. Audius may return remixes or covers and is not the complete mainstream catalog. No developer credentials are required.

This remains a web adaptation, not feature parity with the native app. The original InnerTube/NewPipe stream resolver is not included. There is no automatic private playlist import or full Spotify playback inside BitChord.

## Listen on iPhone

Open the site in Safari, choose Share → Add to Home Screen. Start playback with a tap. Local/direct/Audius audio uses one persistent audio element and best-effort Media Session controls. YouTube uses its visible official video player and stops when the page is hidden. Spotify uses its own official player. Background playback and controls require physical iPhone testing; provider streams require internet access.

Imported music stays in IndexedDB and is not uploaded. Keep original files because iOS can clear website storage. Never commit private music, passwords or account credentials.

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

No YouTube audio extraction, private account library import, synced lyrics, AutoMix, crossfade, gapless guarantees, remote sync or complete desktop-screen parity. Saved share links do not bypass provider access or subscription requirements. Codec support and background playback depend on browser, provider and device.

See [VERIFICATION.md](./VERIFICATION.md) for tests performed and the remaining real-device checklist.
