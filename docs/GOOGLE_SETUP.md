# Google Drive sync: developer setup

Ulist signs in the same way Floccus does: the developer registers **one** Google OAuth client once and ships its ID inside the extension. End users never open Google Cloud: they press **Connect**, sign in with Google in the normal window, and sync keeps working afterwards (the extension stores a refresh token and renews access silently).

How it works: authorization-code flow with PKCE (S256) through `chrome.identity.launchWebAuthFlow`, `access_type=offline`, scope `drive.file`. Ulist only ever sees the file it creates itself.

## One-time setup (about 10 minutes)

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create a project (or reuse one).
2. **APIs & Services → Library**: enable **Google Drive API**.
3. **APIs & Services → OAuth consent screen** (or *Google Auth Platform*): choose **External**, fill in app name (Ulist) and your email, and add the scope `https://www.googleapis.com/auth/drive.file`. Keep it in **Testing** and add your own Google account under *Test users* while trying it (max 100 test users, and Google expires refresh tokens after 7 days in Testing). Click **Publish app** to move to Production when you want anyone to sign in and tokens to last; `drive.file` is a non-sensitive scope.
4. **Credentials → Create credentials → OAuth client ID → Web application**. Under *Authorized redirect URIs* add exactly:

   ```
   https://acadilnolhmgajolljlcchcnnodofcmc.chromiumapp.org/
   ```

5. Copy the **Client ID** and **Client secret** into `src/config.js`:

   ```js
   googleClientId: '1234-abc.apps.googleusercontent.com',
   googleClientSecret: 'GOCSPX-...',
   ```

6. Run `python3 build.py`, reload the extension, then Ulist → Settings → Google Drive sync → Connect. To publish it, run `python3 release.py patch`.

About the client secret: Google treats the secret of an app that runs on the user's device as non-confidential, and Floccus ships its own the same way. It is visible in the published extension and in a public repo, so keep the scope at `drive.file` (it cannot read the rest of the user's Drive) and never reuse that client for anything else. Do not reuse another project's client ID; each extension needs its own.

## Troubleshooting

| Message | Cause |
|---|---|
| "This build has no Google client ID configured" | `googleClientId` is empty in the built extension. |
| `redirect_uri_mismatch` | The redirect URI in the client is not exactly the one above (trailing slash included). |
| "Google denied access" / `access_denied` | The app is in Testing mode and the account is not in the test-user list. |
| `invalid_client` | Client ID or secret is wrong, or the client is not of type *Web application*. |
| "Google sign-in needed again" | The refresh token was revoked or expired (7 days in Testing mode). Press Connect. |
| `Drive 403 ... accessNotConfigured` | The Google Drive API is not enabled for the project. |
| "did not return a refresh token" | Remove Ulist at myaccount.google.com/permissions and connect again. |
| Extension ID differs from `acadilnolhmgajolljlcchcnnodofcmc` | The extension was not built with `build.py` (the `key` field pins the ID). |

The data lives in one file, `ulist-data.json`, in the root of the user's Drive (no folder to choose, like Floccus). If the user deletes it, the next sync recreates it from the local data.
