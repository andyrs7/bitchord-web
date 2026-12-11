# Verification

## Before publication

- Node 24 syntax checks for application, helper and service worker.
- 15 automated tests passed: sequence/shuffle queues, repeat and previous, Media Session action wiring and bounded seek, saved-position restore without autoplay, Blob URL cleanup, stale play rejection, denied storage, failed deletion, authorized-URL validation, time formatting, complete cached-shell assets, Pages subpath manifest, actual PNG icon dimensions, unique HTML IDs and accessible import fields.
- Tests use DOM/media/storage doubles; they do not establish real browser codec decoding or iOS background playback.
- Local browser preview attempted but localhost connection timed out in this managed workspace. Browser rendering and playback will be checked on the HTTPS deployment where possible.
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
