/* Ulist - build-time config. Fill in ONCE as the developer; end users never see this (same model as Floccus).
   Google Cloud: OAuth client of type "Web application" with the redirect URI from docs/GOOGLE_SETUP.md.
   Google treats the client secret of an installed app as non-confidential, so it ships inside the extension. */
globalThis.ULIST_CONFIG = {
  googleClientId: '',
  googleClientSecret: '',
  updateRepo: 'Tuanmetal32/Ulist',
};
