/* Ulist - build-time config (client IDs are public identifiers, not secrets).
   Fill in once as the developer; end users never see this. See docs/GOOGLE_SETUP.md.

   webClientId    - OAuth client of type "Web application". Enough on its own: works in Chrome and Chromium-based browsers.
   chromeClientId - OPTIONAL client of type "Chrome Extension" (Item ID acadilnolhmgajolljlcchcnnodofcmc).
                    Lets Chrome use the Google account already signed in to the browser, without a sign-in window.
                    build.py writes it into the manifest's oauth2 field. */
globalThis.ULIST_CONFIG = {
  webClientId: '',
  chromeClientId: '',
  updateRepo: 'Tuanmetal32/Ulist',
};
