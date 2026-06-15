import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Build target. Chrome/Chromium and Firefox have different Manifest V3 shapes
 * (background service worker vs. event-page scripts, gecko settings, etc.), so we
 * author ONE manifest here and emit the correct variant per target at build time.
 */
export type BrowserTarget = 'chrome' | 'firefox';

/**
 * A superset of the Chrome MV3 manifest that also allows the Firefox background form
 * (`scripts`) and Firefox-only keys.
 */
type Manifest = Omit<chrome.runtime.ManifestV3, 'background'> & {
  background?: { service_worker: string; type?: 'module' } | { scripts: string[] };
  browser_specific_settings?: {
    gecko: {
      id: string;
      strict_min_version?: string;
      data_collection_permissions?: { required: string[] };
    };
  };
};

function readVersion(): string {
  const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as {
    version: string;
  };
  return pkg.version;
}

/**
 * Produce the manifest object for a given browser target.
 *
 * vite-plugin-web-extension discovers every entry point (background, content
 * scripts, popup/options HTML, icons) directly from the fields below, so the
 * `src/...` paths here are the single source of truth for what gets built.
 */
export function generateManifest(target: BrowserTarget): Manifest {
  const base: Manifest = {
    manifest_version: 3,
    name: 'YouTube Deslopper',
    version: readVersion(),
    description: 'Flags AI-generated videos and content-mill channels while you browse YouTube.',
    default_locale: undefined,
    // Icon paths are relative to the output root; the PNGs live in public/icons
    // (Vite's publicDir) and are copied verbatim into each dist on build.
    icons: {
      16: 'icons/icon-16.png',
      32: 'icons/icon-32.png',
      48: 'icons/icon-48.png',
      128: 'icons/icon-128.png',
    },
    action: {
      default_title: 'YouTube Deslopper',
      default_popup: 'src/popup/popup.html',
      default_icon: {
        16: 'icons/icon-16.png',
        32: 'icons/icon-32.png',
      },
    },
    options_ui: {
      page: 'src/options/options.html',
      open_in_tab: true,
    },
    permissions: ['storage'],
    host_permissions: ['*://*.youtube.com/*'],
    content_scripts: [
      {
        matches: ['*://*.youtube.com/*'],
        js: ['src/content/index.ts'],
        run_at: 'document_idle',
        all_frames: false,
      },
    ],
    content_security_policy: {
      extension_pages: "script-src 'self'; object-src 'self'",
    },
  };

  // `default_locale` is only valid when a _locales directory exists; drop the
  // placeholder so neither store rejects the manifest.
  delete base.default_locale;

  if (target === 'firefox') {
    // Firefox MV3 has no service worker — it uses a non-persistent event page.
    base.background = {
      scripts: ['src/background/service-worker.ts'],
    };
    base.browser_specific_settings = {
      gecko: {
        id: 'youtube-deslopper@example.com',
        strict_min_version: '121.0',
        // The extension collects no user data; declare that explicitly for AMO.
        data_collection_permissions: { required: ['none'] },
      },
    };
  } else {
    // Chrome/Chromium MV3 — module service worker.
    base.background = {
      service_worker: 'src/background/service-worker.ts',
      type: 'module',
    };
  }

  return base;
}

export default generateManifest;
