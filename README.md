# Ulist

A Chrome extension for YouTube (Manifest V3). The logo is the word **Ulist** in red, the interface is square-edged, and every interaction uses a morph animation. The UI language is Vietnamese by default, with English available in Settings.

- The **Ulist** button sits to the right of the YouTube logo and opens a management window floating over the page.
- **Playlists**: the list on the left, the most recently played playlist on the right. Videos are shuffled by default; sort by date (old/new), YouTube view count, or your own 3-level star rating.
- **Playlists** is the home page, laid out like a gallery: the list of playlists on the left (All / random, your Ulist playlists, your YouTube account playlists including Liked videos and Watch later), and on the right a masonry wall of videos (thumbnails only, details and stars on hover, endless scroll). The window fills most of the screen. It opens on random videos from all playlists; pick a playlist to see only its videos, sort by shuffle / date / views / stars, and play the whole mix. YouTube account playlists are read-only: play, shuffle, sort, star them or add their videos to a Ulist playlist. Channels use the same layout.
- **Look:** the window is 30% transparent so the YouTube page shows through (adjustable in Settings, Appearance).
- **Always ready:** while you are on YouTube, Ulist refreshes your account playlists in the background (only the ones that changed), keeps them cached, and pre-loads the next random order and its first thumbnails, so the page opens instantly and updates itself while open. It reads them from the YouTube page with your existing sign-in; nothing leaves your browser.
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

Users press **Connect** in Settings and sign in with Google in the normal window. No Google Cloud steps on their side, and no repeated sign-ins: Ulist keeps a refresh token and renews access silently (the same model as Floccus).

Like Floccus, there is no folder to pick: Ulist keeps one file, `ulist-data.json`, in the user's Drive, found by name, and merges changes both ways per item by last-modified time. It uses the narrow `drive.file` scope, so it only ever sees the file it created itself, on every device signed in to the same Google account.

**Developer setup (once):** register an OAuth Web client and paste its ID and secret into `src/config.js`. Step-by-step with the exact redirect URI and troubleshooting: [docs/GOOGLE_SETUP.md](docs/GOOGLE_SETUP.md). Until that is done, Connect shows that the build is not configured.

## Updates

Ulist checks this repository every 6 hours (`update.json` on `main`). When a newer version exists, the extension icon shows a **NEW** badge, the Ulist button gets a red dot, and Settings shows the new version.

Chrome cannot auto-update an extension installed with Load unpacked, so the update page does it in one click: pick the extension folder once, then **Update now** downloads the zip from `releases/`, writes the files over that folder and reloads the extension. Keep the extension in a folder of its own (not directly in Downloads or Home).

## Publishing a new version

```bash
python3 release.py patch              # or: minor, major, or an exact X.Y.Z
python3 release.py patch -m "What changed"   # optional notes; default = commit subjects since the last tag
python3 release.py patch --dry-run    # preview only
```

Commit your work first (the release commit must contain only the version bump). The script bumps `VERSION` in `build.py`, builds, writes `releases/ulist-chrome-<version>.zip` and `update.json`, commits, tags `v<version>`, and pushes the branch and the tag. Installed copies see the new version through `update.json` within 6 hours.

### Automatic releases

The **Releases** tab on GitHub is separate from the `releases/` folder. Pick one way to fill it automatically:

- **Workflow (recommended).** Copy [docs/release-workflow.yml](docs/release-workflow.yml) to `.github/workflows/release.yml` once. Pushing a workflow file needs a token with the `workflow` scope, so the simplest way is to add the file on github.com (Add file, Create new file) and then `git pull`. From then on every tag pushed by `release.py` publishes a Release with the zip attached.
- **Token.** Without a workflow, set `GITHUB_TOKEN` (a personal access token with the `repo` scope) in your shell and `release.py` creates the Release through the API itself.

With neither, the script still pushes everything and prints the link to create the Release by hand.

If the extension is later published on the Chrome Web Store, Chrome updates it by itself and this mechanism is not needed.

## Known limits

- View counts of saved videos refresh only when the video is played again.
- Drive access is limited to files and folders Ulist created.

## Structure

`src/` holds the source; `build.py` generates the manifest and icons; `test/harness.html` is a mock YouTube page for trying the UI.
