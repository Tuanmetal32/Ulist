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

Users just press **Connect** in Settings and sign in with Google in the normal browser sign-in window. Ulist creates a folder called `Ulist` in their Drive (they can pick or create another folder), keeps `ulist-data.json` there, and merges changes both ways per item by last-modified time. It uses the narrow `drive.file` scope, so it can only see files and folders it created itself.

### For the developer (one-time setup)

Users never touch Google Cloud, but the extension needs a client ID that you register once:

1. In Google Cloud Console create an OAuth client of type **Web application** and enable the **Google Drive API**.
2. Add these *Authorized redirect URIs*:
   - Chrome / Edge: `https://acadilnolhmgajolljlcchcnnodofcmc.chromiumapp.org/` (the extension ID is fixed by the `key` in the manifest).
   - Firefox: the URI shown in Ulist, Settings, Advanced, Redirect URI (it is derived from the add-on ID).
3. Paste the client ID into `src/config.js` and run `python3 build.py`.
4. Configure the OAuth consent screen. `drive.file` is a non-sensitive scope, so publishing the app to production needs no security review. While it stays in Testing mode, only listed test users can sign in.

## Known limits

- View counts of saved videos refresh only when the video is played again.
- Firefox has no always-on-top API; use your window manager's "always on top" on the lyric popup.

## Structure

`src/` holds the shared source; `build.py` generates a manifest per browser; `test/harness.html` is a mock YouTube page for trying the UI.
