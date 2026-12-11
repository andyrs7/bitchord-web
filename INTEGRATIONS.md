# Owner setup: Spotify and YouTube

Music discovery works without these credentials: Home requests publicly streamable Audius music and includes curated YouTube artist videos in official players. Shared public Spotify/YouTube links can be opened in provider players without BitChord account access. In-app full YouTube search and personal library imports need separate setup below.

Only configure apps you own. Never copy sample credentials or another developer's IDs. No client secret, password or user access token belongs in this repository. If a client secret has been shared, rotate it in the provider dashboard. None is needed by this browser implementation.

## Spotify

1. Open https://developer.spotify.com/dashboard and create/manage your own app. The owner must personally review and accept any developer terms. Current access tiers/account requirements and user limits are controlled by Spotify; the Personal tier is for personal/noncommercial use and serves up to five users. Check current requirements in the dashboard, including Premium and test-user eligibility.
2. Register this exact Redirect URI: `https://andyrs7.github.io/bitchord-web/`. Select Web API for read-only playlist/library access.
3. Put the public Client ID in `spotifyClientId` in `config.js`. Keep any Client Secret out of the browser and GitHub.
4. Add eligible users in Spotify's app user management where required. Sign-in uses PKCE/S256, random validated state, a ten-minute callback lifetime, and read scopes `playlist-read-private playlist-read-collaborative user-library-read`.
5. Test real consent, cancel/deny, all playlist pages, liked songs, playlist entries, expiry/refresh, reconnect and disconnect. Spotify playback is an official embed, not the Web Playback SDK; importing playlists does not unlock full-song/Premium playback. Full playback availability is decided by Spotify and the account/browser.

References: https://developer.spotify.com/personal/documentation/web-api/tutorials/user-authorization-with-pkce and https://developer.spotify.com/personal/documentation/web-api/references/changes/december-2026.

## Google / YouTube playlists

1. In https://console.cloud.google.com/, create/select a project you own. Enable YouTube Data API v3. Configure the OAuth consent screen with the app name, appropriate audience, homepage, privacy policy URL and requested read-only scope. The owner must review any terms/verification requirements.
2. Create an OAuth Client ID of type Web application. Authorized JavaScript origin: `https://andyrs7.github.io` (no path). The Google Identity Services popup token model does not use the Spotify redirect URI.
3. Add your eligible test accounts if the app is in testing. Request only `https://www.googleapis.com/auth/youtube.readonly`. Sensitive-scope verification and test-user limits may apply before public use.
4. Put the public web Client ID (ending in `.apps.googleusercontent.com`) in `googleClientId` in `config.js`.
5. Test consent, declined scope, blocked/closed popups, pagination, empty channels, token expiry and disconnect/revocation on a real account.

This is **YouTube playlist access**, not an unofficial YouTube Music API. Only playlists/entries exposed by YouTube Data API are imported. YouTube Music-specific shelves, recommendations, uploads, subscriptions or complete liked-song collections are not guaranteed to be exposed. YouTube content remains in a visible official video player; background-only playback is not provided.

References: https://developers.google.com/identity/oauth2/web/guides/use-token-model and https://developers.google.com/youtube/v3/docs/playlists/list.

## Optional live YouTube search

Create an API key restricted to YouTube Data API v3 and HTTP referrers for `https://andyrs7.github.io/bitchord-web/*`. Configure quotas in the Google console. This browser key is intentionally visible, so API and website restrictions are essential. Put the restricted key in `youtubeApiKey` in `config.js`. Search uses the Music category and embeddable-video filter. Without a key the app searches the featured selection and provides a clearly labeled external YouTube search link; it does not pretend to search all YouTube music internally.

## Deploy and verify

Run `node --test tests/*.test.js` and JavaScript syntax checks. When changing configuration or cached files, bump the service-worker cache version and the entry script/style query version together so installed users receive the update. Check the current provider policies before expanding usage. No paid backend or new service subscription has been created by this implementation.
