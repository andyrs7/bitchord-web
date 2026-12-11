# Verification

## Taste recommendations (0.6.0)

36 local regression tests pass, covering weighted artist/genre ranking, likes/save toggles, cold-start trending fallback, duplicate and artist diversity limits, bounded repeat-play signals, metadata-only catalog saves and corrupted/unavailable storage. Home adds popular artist starting points, Made for you, My mix, Like/Save actions and a profile reset. Live browser verification follows publication. Physical iPhone background/lock-screen behavior remains unverified.

## Saved share links update (0.4.0)

- Replaced account connections and developer configuration with a saved-link playlist shelf. No OAuth, API keys or Client IDs are required or requested.
- 26 automated tests passed before publication: existing playback/catalog checks plus share-text parsing, canonical duplicate links, YouTube Music playlist identity, external-only provider classification, unsafe/phishing/account URL rejection, saved-link reload validation, storage failures and capacity handling.
- Spotify and YouTube use official embedded players for supported full links. Pandora and other supported services are explicitly external links; the UI does not claim to copy their tracks into BitChord.
- Live browser verified: pasted a public Spotify playlist with a tracking parameter, named/saved it, loaded its official player and saw its real track list (Spotify labeled playback Preview). Reload retained the saved link; rename and duplicate detection worked. A Pandora app share link was saved with the correct external href and no iframe. A YouTube Music playlist URL normalized to a visible official YouTube playlist player and loaded real content. Removed all generated test bookmarks afterward. Invalid lookalike-provider domains were rejected.
- Final Library showed 0 saved links and no Spotify connect button. Browser error log was empty; a requested iPhone-size viewport had equal document client/scroll widths (no horizontal page overflow). Clipboard permission flow, private provider access and physical iPhone behavior were not exercised.

## Discovery update (0.3.0)

- 26 automated tests passed before publication, including prior playback regressions, ungated Audius catalog normalization, provider-URL validation, YouTube embed parameters, API failure handling, OAuth state/expiry validation, the RFC PKCE challenge test vector, secure pagination, refresh concurrency and disconnect-during-refresh.
- Verified that the official public Audius trending endpoint returns streamable music without account credentials. Live-page CORS, stream decoding, layout and provider embeds are checked after deployment where the connected browser can reach the site.
- Account Client IDs remain unconfigured. No real Spotify or Google OAuth consent, playlist import or account playback has been verified. Owner-supplied app configuration is required; example credentials from a screenshot are not used.
- Live site: Home fetched 24 streamable Audius catalog entries (the final layout reduces default discovery to 12; search still requests 24). Searching for “honey” returned 24 results. “Eight In The Morning” by NOSAM decoded with approximately 164.6 seconds duration and playback advanced beyond four seconds, with readyState 4 and no media error.
- “Die With A Smile” opened in the official YouTube iframe and played after its normal ad/Skip control, with approximately 252.3 seconds duration. No extraction or hidden player was used. The provider frame is removed on close, navigation or page hiding for YouTube.
- YouTube-mode “Bruno Mars” search returned two curated matches and correctly disclosed that full in-app YouTube search needs owner API configuration. External YouTube search remains available.
- Library correctly showed disabled account connection buttons with setup-required messages. Desktop browser console returned no error logs during these checks. At the requested iPhone-size viewport, document width and scroll width were both 415 CSS pixels (no horizontal page overflow).
- Existing physical-iPhone limitations below still apply. YouTube intentionally uses visible official video playback and stops when the page is hidden.

## Before publication

- Node 24 syntax checks for application, helper and service worker.
- 15 automated tests passed: sequence/shuffle queues, repeat and previous, Media Session action wiring and bounded seek, saved-position restore without autoplay, Blob URL cleanup, stale play rejection, denied storage, failed deletion, authorized-URL validation, time formatting, complete cached-shell assets, Pages subpath manifest, actual PNG icon dimensions, unique HTML IDs and accessible import fields.
- Tests use DOM/media/storage doubles; they do not establish real browser codec decoding or iOS background playback.
- Local browser preview attempted but localhost connection timed out in this managed workspace. The HTTPS deployment was subsequently tested in the connected desktop browser at mobile viewport sizes.
- Only web code, public original branding assets, license and documentation are included. No personal music or credentials are included.

## Physical iPhone acceptance checklist — pending

Use the actual HTTPS Pages URL on an iPhone (including the user's iPhone 14 Pro Max), and record the iOS version. Test in Safari and as a home-screen app.

1. Install through Share → Add to Home Screen. Check original icon, notch/home-indicator clearance and portrait/landscape layout.
2. Import two authorized MP3/AAC/M4A tracks; play/pause, seek, next and previous. Repeat off/all/one and shuffle should match Up next.
3. Lock the screen for at least five minutes. Check continuing audio, metadata, artwork, play/pause, next/previous and seeking in Control Center. Test headset controls if available.
4. Let a track end while locked; verify next-track advancement. Record any iOS suspension or interruption rather than claiming guaranteed support.
5. Receive a call or switch audio routes, return to the app and resume with Play. Verify no unsolicited audio restart.
6. Reload: saved library, selection, position and options should return paused. Remove the active track and confirm system metadata clears.
7. Once the app says Offline app ready, disable connectivity and reopen it. Imported files should remain playable; remote audio URLs may be unavailable. Keep original music files in case iOS clears storage.
8. Verify private/session-only storage failure messaging and long track names where possible.

No physical iPhone, lock-screen, headset or interruption checks have been completed by the agent.

## HTTPS browser verification

- GitHub Actions: syntax and all 15 automated checks passed before Pages was enabled. Pages build/deployment completed successfully.
- Original branding, navigation, import/link controls and empty state rendered at an iPhone 14 Pro Max-sized viewport (430 × 932 requested). A narrower viewport was also checked: document scroll width equaled client width, with no horizontal overflow.
- Imported two original generated 20-second WAV test tones through the file chooser. Both decoded successfully; media duration was 20 seconds and playback time advanced.
- Play, pause, seek, next/previous controls, automatic advancement at end-of-track, repeat-one at end-of-track, search/no-results and removal worked in the browser.
- Reload restored the two saved imported tracks, selection and approximately 6.3-second position, paused without autoplay.
- Help reported Music saved on this device and Offline app ready. This verifies service-worker installation; airplane-mode reopening was not exercised.
- No browser warning/error logs were recorded. Generated test tracks were removed after the checks; no personal music was used or uploaded.
- These are desktop-browser observations at mobile viewport sizes, not Safari/iOS or lock-screen acceptance results.


## Song-first update (0.5.0)

31 local regression tests pass, including catalog link safety, metadata-only mainstream results, search categories/ranking and sanitized listening history. Home now has playable music shelves; Search separates provider catalog matches from full Audius audio. Queue shortcuts and persistent recent listening are added. These automated checks do not verify Safari background audio or lock-screen behavior on a physical iPhone. The original native stream extraction engine remains unported. Live browser verified Home loading 12 songs, a full Audius track advancing beyond 27 seconds with 298.76-second duration, audio continuing during search, 25 Bruno Mars song catalog matches with correct external links, artist/album categories, Play next ordering, Next and Pause, and Recently played surviving reload. Requested phone widths of 430 and 320 produced equal document client/scroll widths (346 and 254 CSS pixels in the testing browser), with no horizontal page overflow. Browser error log was empty. Initial release CI passed before main was advanced.
