/* Ulist - build-time config. Fill in ONCE as the developer; end users never see this.
   Create an OAuth client (type: Web application) in Google Cloud, enable the Drive API,
   add the redirect URIs listed in README.md, then paste the client ID here. */
globalThis.ULIST_CONFIG = {
  /* Chrome only: client ID of type "Chrome Extension", Item ID = acadilnolhmgajolljlcchcnnodofcmc.
     Lets Chrome sign in with the Google account already in the browser. */
  chromeClientId: '',
  /* Edge / Firefox (and Chrome fallback): client ID of type "Web application". */
  clientId: '',
};
