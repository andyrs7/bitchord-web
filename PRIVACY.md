# BitChord Web privacy and saved links

BitChord Web is an independent static app hosted on GitHub Pages. It has no application backend, account system, tracking scripts, advertising SDK or server database. It is not affiliated with Spotify, YouTube, Google, Pandora or Audius.

## What stays on your device

Imported audio files are stored in this browser's IndexedDB and are not uploaded by BitChord. Playlist share URLs and their names, playback preferences and the last local position are saved in browser storage. Remove a saved playlist link to delete only BitChord's bookmark; the original playlist is unchanged. Remove a local track to delete its browser copy. Clear the website's browser data to remove all saved links, imported music and preferences. Browsers may evict storage, so keep originals elsewhere.

Saved links are revalidated when loaded. The app rejects embedded passwords, account-token URLs, unsafe protocols and unrecognized music hosts. Avoid pasting private account links or secrets. The app does not contact a provider merely to save a share link or try to read your private playlists.

## Provider services

Taste preferences (up to 200 song metadata records, capped play counts, likes and My mix saves) are stored in localStorage on this device. No AI API receives the profile. Recommendation matching runs locally; artist/genre queries go to Audius to obtain candidate songs. Use Home > How your suggestions work > Reset taste and My mix to clear this profile and song saves. Clear website data to remove all stored data. Storage failures are surfaced as session-only preferences. Pasted playlist links do not expose private tracks and are not used to infer their contents.

Opening a Spotify or YouTube embedded player contacts that service; it may use provider cookies, IP/browser information and its own sign-in or subscription rules. YouTube's video player stays visible and is removed when the page is hidden. BitChord does not extract YouTube audio, hide video playback or block ads.

Opening a saved external link, including Pandora and the other supported services, sends you to the provider's app or website in a separate tab. The provider determines access and playback. No BitChord account connection is made and no provider password is requested by BitChord. Links with provider sharing tokens can grant access to shareable content, so treat them according to the provider's sharing rules.

Audio discovery queries go directly from your browser to Audius, which supplies public music and artwork. Mainstream catalog queries go to Apple's public iTunes Search endpoint using its documented JSONP interface; this loads provider JavaScript. Catalog results are cached in memory for five minutes, with no preview audio or Apple artwork playback. Opening Apple Music or Spotify links contacts those services. Recently played Audius track metadata is saved locally; clear website data to remove it.

Account authorization code has been removed; there are no Client IDs, API keys, OAuth access tokens or refresh tokens needed for this version. The old temporary Spotify sign-in verifier/state is removed from this tab's storage when the playlist feature initializes. If you previously granted an unrelated provider app permission, manage that permission in your provider's account settings.

GitHub Pages may process ordinary hosting access logs under GitHub's policies. BitChord has no account-data backend and does not sell personal data or use playlists to train AI models.

Provider policies: https://www.spotify.com/legal/privacy-policy/ · https://policies.google.com/privacy · https://www.youtube.com/t/terms · https://www.pandora.com/legal/ · https://audius.co/legal/privacy-policy

Project and maintainer: https://github.com/andyrs7/bitchord-web
