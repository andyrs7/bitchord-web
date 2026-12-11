# BitChord Web privacy and account data

BitChord Web is an independent, static web app hosted on GitHub Pages. It is not affiliated with Spotify, YouTube, Google or Audius. It has no application backend, tracking scripts, advertising SDK or database server.

## Your files

Imported music files stay in your browser's IndexedDB. They are not uploaded by BitChord. Playback preferences and the last local selection/position are kept in browser storage. Remove a track in Library to delete its saved browser copy; clear this website's browser data to remove all local music and preferences. Keep original music files because browsers may evict storage.

## Music discovery and provider players

Discovery requests are sent directly from your browser to Audius. Searching sends the entered artist/song/genre to that provider. Audius supplies its own metadata, artwork and authorized stream endpoints; content and availability can change. Artwork may load from Audius content nodes and YouTube thumbnail servers.

Opening a YouTube or Spotify player contacts that provider and permits it to process information such as your IP address, browser data and provider cookies under its own privacy policy. YouTube playback uses an official, visible embedded player. We do not extract its audio, hide the video, block its ads or provide YouTube background playback. External search links send your search to YouTube only when opened. If the owner configures YouTube search, in-app searches are sent to Google's YouTube Data API.

## Account connections

When configured, Spotify sign-in requests read access to playlists and saved songs using OAuth with PKCE. Google sign-in requests read-only YouTube access to load playlists and playlist entries. You sign in directly with the provider; BitChord never receives your password. We do not request permission to alter playlists, upload videos or post on your behalf.

Access and refresh tokens are held only in page memory. Spotify's short-lived sign-in verifier/state are kept temporarily in this tab's sessionStorage and removed when the callback is handled or you disconnect. Private playlist data is displayed in page memory and not deliberately persisted, uploaded or shared with the other music provider. Reloading the page requires reconnection. GitHub Pages may process ordinary hosting access logs under GitHub's policies; BitChord's developer has no account-data backend.

Disconnect Spotify clears BitChord's in-memory session and displayed data. To revoke its underlying permission, use https://www.spotify.com/account/apps/. Disconnect YouTube clears displayed data and tokens and requests Google's permission revocation; you can also remove access at https://myaccount.google.com/permissions. Revocation may fail if network access is unavailable, so check provider settings when needed. You can contact the project maintainer through the repository at https://github.com/andyrs7/bitchord-web.

Third-party policies: https://www.spotify.com/legal/privacy-policy/ and https://policies.google.com/privacy. Use of YouTube features is subject to https://www.youtube.com/t/terms. More information about Audius is available at https://audius.co/legal/privacy-policy.

This application does not sell personal data or use account/library data to train AI models.
