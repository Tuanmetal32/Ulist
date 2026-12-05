# Ulist

A YouTube extension for Chrome, Edge and Firefox (Manifest V3). The logo is the word **Ulist** in red, the interface is square-edged, and every interaction uses a morph animation. The UI language is Vietnamese by default, with English available in Settings.

- The **Ulist** button sits to the right of the YouTube logo and opens a management window floating over the page.
- **Playlists**: the list on the left, the most recently played playlist on the right. Videos are shuffled by default; sort by date (old/new), YouTube view count, or your own 3-level star rating.
- **Channels**: add by URL, `@handle` or channel ID; a channel's latest videos are shown like a playlist.
- Opening a video hides the window and plays normally; the selected list keeps playing in order.
- The **+Ulist** button, to the left of Like: add or remove the video from playlists, rate it with stars, add its channel.
- **Lyrics** (LRCLIB, NetEase, lyrics.ovh): shown only when found, in their own panel, with a **floating window** mode (Document Picture-in-Picture, always on top on Chrome/Edge; Firefox falls back to a popup window).
- **Google Drive sync**: automatic two-way sync with a folder of your choice.
- Languages: Vietnamese (default) and English.

## Install

```bash
python3 build.py
```

This creates `dist/chrome` (used for both Chrome and Edge) and `dist/firefox`, plus zip files.

- Chrome / Edge: open `chrome://extensions` or `edge://extensions`, enable Developer mode, choose Load unpacked, select `dist/chrome`.
- Firefox: open `about:debugging#/runtime/this-firefox`, choose Load Temporary Add-on, select `dist/firefox/manifest.json`.

## Google Drive sync

Users press **Connect** in Settings. No Google Cloud setup on their side.

- **Chrome:** uses the Google account already signed in to the browser (`identity.getAuthToken`), so there is no extra login window and the token is renewed by Chrome itself.
- **Edge and Firefox** (they have no built-in Google account API): the normal Google sign-in window opens instead. The token lasts about an hour and is renewed silently while the user is still signed in to Google in that browser.

Ulist creates a folder called `Ulist` in the user's Drive (they can pick or create another one), keeps `ulist-data.json` there, and merges changes both ways per item by last-modified time. It uses the narrow `drive.file` scope, so it only sees files and folders it created itself.

### For the developer (one-time setup)

Users never touch Google Cloud, but the build needs client IDs that you register once. Enable the **Google Drive API**, then create:

1. **Chrome Extension** client: Item ID `acadilnolhmgajolljlcchcnnodofcmc` (fixed by the `key` in the manifest). Put it in `chromeClientId` in `src/config.js`.
2. **Web application** client for Edge, Firefox and as the Chrome fallback, with these *Authorized redirect URIs*:
   - `https://acadilnolhmgajolljlcchcnnodofcmc.chromiumapp.org/` (Edge and Chrome)
   - for Firefox, the URI shown in Ulist, Settings, Advanced, Redirect URI

   Put it in `clientId` in `src/config.js`.
3. Run `python3 build.py`.
4. Configure the OAuth consent screen. `drive.file` is a non-sensitive scope, so going to production needs no security review. While in Testing mode only listed test users can sign in.

## Known limits

- View counts of saved videos refresh only when the video is played again.
- Firefox has no always-on-top API; use your window manager's "always on top" on the lyric popup.

## Structure

`src/` holds the shared source; `build.py` generates a manifest per browser; `test/harness.html` is a mock YouTube page for trying the UI.
