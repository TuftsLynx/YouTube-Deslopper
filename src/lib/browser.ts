import browser from 'webextension-polyfill';

/**
 * Single import point for the cross-browser extension API.
 *
 * webextension-polyfill exposes one Promise-based `browser.*` namespace that behaves
 * identically on Chrome (where it wraps `chrome.*`) and Firefox (where it maps to the
 * native `browser.*`). Importing it everywhere from here means there is exactly one
 * place to swap the runtime if that ever changes.
 *
 * IMPORTANT: this module must only be imported by extension-context code (background,
 * content scripts, popup/options). It must NOT be imported by anything in `src/core`,
 * which stays pure so it can be unit-tested without a browser.
 */
export { browser };
export default browser;
