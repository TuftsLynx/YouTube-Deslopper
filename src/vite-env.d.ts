/// <reference types="vite/client" />

// Injected by Vite's `define` (see vite.config.ts). Lets runtime code branch on
// the browser it was built for without importing build config.
declare const __BROWSER__: 'chrome' | 'firefox';
