# Ulist

A Chrome extension for YouTube (Manifest V3). The logo is the word **Ulist** in red, the interface is square-edged, and every interaction uses a morph animation. The UI language is Vietnamese by default, with English available in Settings.

- The **Ulist** button sits to the right of the YouTube logo and opens a management window floating over the page.
- **Playlists**: the list on the left, the most recently played playlist on the right. Videos are shuffled by default; sort by date (old/new), YouTube view count, or your own 3-level star rating.
- **Channels**: add by URL, `@handle` or channel ID; a channel's latest videos are shown like a playlist.
- Opening a video hides the window and plays normally; the selected list keeps playing in order.
- The **+Ulist** button, to the left of Like: add or remove the video from playlists, rate it with stars, add its channel.
- **Lyrics** (LRCLIB, NetEase, lyrics.ovh): shown only when found, in their own panel, with a **floating window** mode (Document Picture-in-Picture, always on top of every window).
- **Google Drive sync**: automatic two-way sync, using the Google account already signed in to Chrome.

Requires Chrome 116 or newer.

## Install

A ready-made package is in [`releases/`](releases/): unzip `ulist-chrome-1.0.0.zip`, open `chrome://extensions`, enable Developer mode, choose Load unpacked, and select the unzipped folder.

To build it yourself:

```bash
python3 build.py
```

This creates `dist/chrome` (load it as above) and `dist/ulist-chrome-<version>.zip`.

## Google Drive sync

Users press **Connect** in Settings. Chrome signs in with the Google account already in the browser (`identity.getAuthToken`): no sign-in window to set up, no Google Cloud steps, and Chrome renews the token itself.

Ulist creates a folder called `Ulist` in the user's Drive (they can pick or create another one), keeps `ulist-data.json` there, and merges changes both ways per item by last-modified time. It uses the narrow `drive.file` scope, so it only sees files and folders it created itself.

### For the developer (one-time setup)

1. In Google Cloud Console enable the **Google Drive API** and create an OAuth client of type **Chrome Extension** with Item ID `acadilnolhmgajolljlcchcnnodofcmc` (fixed by the `key` in the manifest).
2. Paste the client ID into `chromeClientId` in `src/config.js` and run `python3 build.py`. The build writes it into the manifest's `oauth2` field.
3. Configure the OAuth consent screen. `drive.file` is a non-sensitive scope, so going to production needs no security review. While in Testing mode only listed test users can sign in.

Without a client ID the Connect button explains that the build is not configured.

## Known limits

- View counts of saved videos refresh only when the video is played again.
- Drive access is limited to files and folders Ulist created.

## Structure

`src/` holds the source; `build.py` generates the manifest and icons; `test/harness.html` is a mock YouTube page for trying the UI.
