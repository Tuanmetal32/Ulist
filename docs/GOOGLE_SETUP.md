# Google Drive sync: developer setup

End users never open Google Cloud. You do this once, paste the client ID(s) into `src/config.js`, rebuild, and publish. Client IDs are public identifiers, not secrets, so it is fine to commit them to a public repo.

## Fastest path: one Web client (works in Chrome and every Chromium browser)

1. Open [Google Cloud Console](https://console.cloud.google.com/), create a project (or reuse one).
2. **APIs & Services → Library**: enable **Google Drive API**.
3. **APIs & Services → OAuth consent screen**: choose External, fill in app name and your email, add the scope `.../auth/drive.file`. Leave it in *Testing* and add your own Google account under *Test users* while you try it (up to 100 test users). Move it to *Production* when you want anyone to sign in; `drive.file` is a non-sensitive scope.
4. **Credentials → Create credentials → OAuth client ID → Web application**. Under *Authorized redirect URIs* add exactly:

   ```
   https://acadilnolhmgajolljlcchcnnodofcmc.chromiumapp.org/
   ```

5. Copy the client ID into `webClientId` in `src/config.js`, run `python3 build.py`, and reload the extension.

In Ulist, open Settings → Google Drive sync → Connect. A normal Google sign-in window opens. The token lasts about an hour and is renewed silently while the user is still signed in to Google in that browser; if not, Settings shows "Google sign-in needed again".

## Optional: use the Google account already in Chrome

Create a second client of type **Chrome Extension** with Item ID `acadilnolhmgajolljlcchcnnodofcmc` and put it in `chromeClientId`. Chrome then signs in with the account already in the browser (no sign-in window) and renews tokens itself. If Chrome has no usable account (Chromium, or a profile that is not signed in), Ulist falls back to the Web client above, so keep both set.

## Troubleshooting

| Message | Cause |
|---|---|
| "This build has no Google client ID configured" | `webClientId` and `chromeClientId` are both empty in the built extension. |
| `redirect_uri_mismatch` | The redirect URI in the Web client is not exactly the one above (including the trailing slash). |
| "Google denied access" / `access_denied` | The app is in Testing mode and the account is not in the test-user list. |
| `Drive 403 ... accessNotConfigured` | The Google Drive API is not enabled for the project. |
| The extension ID differs from `acadilnolhmgajolljlcchcnnodofcmc` | The extension was not built with `build.py` (the `key` field pins the ID). |

Ulist uses the `drive.file` scope, so it only sees files and folders it creates itself. If the chosen folder is deleted on Drive, the next sync creates a new `Ulist` folder.
