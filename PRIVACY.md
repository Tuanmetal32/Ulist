# Ulist privacy policy

Last updated: 2026-12-05

Ulist is a Chrome extension that adds playlists, channels, lyrics and optional Google Drive sync to YouTube. It has no server of its own and does not collect analytics.

## What Ulist stores
- Your playlists, star ratings and saved channels are stored in your browser (`chrome.storage.local`) on your device.
- Nothing is sent to the developer.

## Google Drive sync (optional)
- If you press **Connect**, Ulist asks Google for the `drive.file` permission. It can only see and change **one file it created itself, `ulist-data.json`**, in your Google Drive. It cannot read any other file or folder.
- That file contains the same data listed above. It is used only to sync your lists between your own devices.
- Ulist stores a Google refresh token in your browser to keep syncing. **Disconnect** in Settings revokes it, and you can also remove access at https://myaccount.google.com/permissions.
- Ulist's use of information received from Google APIs adheres to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements. The data is not shared with third parties, used for advertising, or read by people.

## Other network requests
- **Lyrics:** to find lyrics, the title, channel name and length of the video you are watching are sent to LRCLIB (lrclib.net), NetEase Music (music.163.com) and lyrics.ovh.
- **Updates:** Ulist checks this GitHub repository (raw.githubusercontent.com) for new versions; GitHub sees your IP address like any web request.
- **YouTube:** Ulist runs on youtube.com pages and reads the current video's title, channel and length from the page. To list your own YouTube playlists it asks youtube.com for your library, using the sign-in you already have on YouTube. That data is only shown in the Ulist window and is not stored or sent anywhere else.

## Your control
Delete a playlist or channel in Ulist, press **Disconnect**, or remove the extension to delete everything stored in your browser. The Drive file can be deleted from your Google Drive at any time.

## Contact
Open an issue at https://github.com/Tuanmetal32/Ulist/issues
