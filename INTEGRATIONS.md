# Paste a playlist — no account connection needed

1. In Spotify, YouTube, YouTube Music, Pandora or another supported music app, open the playlist.
2. Choose Share, then Copy link. Use a playlist link rather than a sign-in or account-settings URL.
3. In BitChord, choose **Paste a playlist link** on Home, or open **Library**.
4. Paste into Playlist or music share link. You can use Paste from clipboard, or tap and hold the box and choose Paste if clipboard permission is unavailable.
5. Add a name if you want and tap **Save playlist**. The link stays in this browser on this device. Rename or remove it any time.

| Service/link | What happens |
| --- | --- |
| Full Spotify playlist, album, artist or track link | Opens in Spotify's official embedded player; also offers Open in Spotify |
| YouTube / YouTube Music playlist or video link | Opens in YouTube's visible official player; also offers Open in YouTube |
| Short spotify.link URL | Opens Spotify externally. To embed it here, copy the full open.spotify.com link after opening it in Spotify |
| Pandora playlist/station or pandora.app.link share link | Opens Pandora's website or app |
| Apple Music, SoundCloud, Deezer, TIDAL, Amazon Music share link | Opens that provider's website or app |

Saving a link does **not** download the songs, copy the track list, migrate a playlist between services or bypass subscriptions. Changes to a playlist remain managed by its provider; BitChord opens that same link later. Your provider may require sign-in, a subscription, a shareable playlist or regional availability. YouTube playlists generally need to be public or unlisted for embedding; private items can remain unavailable. Pandora documents that its profile must be public for others to access shared playlists—only change that setting if you want the resulting sharing.

BitChord does not need Client IDs, API keys, client secrets, passwords or OAuth connections for this workflow. Account connection code has been removed. No developer setup or paid backend is needed.

## Privacy and storage

Links and names are saved locally in your browser. Removing one deletes only BitChord's saved link, not the original provider playlist. Clearing website data removes the shelf and any imported local music. If browser storage is unavailable/full, the app says links are session-only. Keep original playlist links elsewhere if important.

## Owner notes

Run `node --test tests/*.test.js` and JavaScript syntax checks before publishing. Bump the service-worker cache and module/style versions together for code changes. Preserve the original BitChord license and attribution.

Official sharing references: https://help.pandora.com/s/article/Sharing-on-Pandora-1519949305261?language=en_US · https://support.google.com/youtube/answer/57793?hl=en · https://developer.spotify.com/personal/documentation/embeds/tutorials/creating-an-embed
