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

A ready-made package is in [`releases/`](releases/): unzip the newest `ulist-chrome-<version>.zip` into a folder of its own, open `chrome://extensions`, enable Developer mode, choose Load unpacked, and select the unzipped folder.

To build it yourself:

```bash
python3 build.py
```

This creates `dist/chrome` (load it as above) and `dist/ulist-chrome-<version>.zip`.

## Google Drive sync

Users press **Connect** in Settings. No Google Cloud steps on their side.

- With a Chrome Extension client configured, Chrome signs in with the Google account already in the browser.
- Otherwise (or when Chrome has no usable account), the normal Google sign-in window opens.

Ulist creates a folder called `Ulist` in the user's Drive (they can pick or create another one), keeps `ulist-data.json` there, and merges changes both ways per item by last-modified time. It uses the narrow `drive.file` scope, so it only sees files and folders it created itself.

**Developer setup (once):** register a client ID and paste it into `src/config.js`. Step-by-step, including the exact redirect URI and troubleshooting: [docs/GOOGLE_SETUP.md](docs/GOOGLE_SETUP.md).

## Updates

Ulist checks this repository every 6 hours (`update.json` on `main`). When a newer version exists, the extension icon shows a **NEW** badge, the Ulist button gets a red dot, and Settings shows the new version.

Chrome cannot auto-update an extension installed with Load unpacked, so the update page does it in one click: pick the extension folder once, then **Update now** downloads the zip from `releases/`, writes the files over that folder and reloads the extension. Keep the extension in a folder of its own (not directly in Downloads or Home).

To publish a new version: bump `VERSION` in `build.py`, run `python3 build.py` (it writes `releases/ulist-chrome-<version>.zip` and `update.json`), commit and push. The **Releases** tab on GitHub is separate from the `releases/` folder. To list a version there, create a release from the tag `v<version>` and attach `releases/ulist-chrome-<version>.zip`. To do it automatically on every tag, copy [docs/release-workflow.yml](docs/release-workflow.yml) to `.github/workflows/release.yml` (pushing a workflow file needs a token with the `workflow` scope, or add the file on github.com).

If the extension is later published on the Chrome Web Store, Chrome updates it by itself and this mechanism is not needed.

## Known limits

- View counts of saved videos refresh only when the video is played again.
- Drive access is limited to files and folders Ulist created.

## Structure

`src/` holds the source; `build.py` generates the manifest and icons; `test/harness.html` is a mock YouTube page for trying the UI.
