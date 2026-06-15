import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import webExtension from 'vite-plugin-web-extension';
import { generateManifest, type BrowserTarget } from './manifest.config';

// One codebase, two browser builds. `TARGET` selects which manifest variant and
// output directory we produce. Defaults to chrome for a bare `vite build`.
const target = (process.env.TARGET as BrowserTarget) || 'chrome';

export default defineConfig({
  // Expose the build target to runtime code for the rare case it needs to branch.
  define: {
    __BROWSER__: JSON.stringify(target),
  },
  build: {
    outDir: resolve(__dirname, `dist-${target}`),
    emptyOutDir: true,
    sourcemap: true,
    // Keep readable output for an open-source extension reviewers must audit.
    minify: false,
    target: 'es2022',
  },
  plugins: [
    webExtension({
      // Return the fully-resolved manifest for this target; no {{browser}}
      // templating needed because we branch in generateManifest itself.
      manifest: () => generateManifest(target),
      browser: target,
      // Skip web-ext auto-launch unless explicitly developing interactively.
      disableAutoLaunch: process.env.WEB_EXT_AUTOLAUNCH !== 'true',
    }),
  ],
});
