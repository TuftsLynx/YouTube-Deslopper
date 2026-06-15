import { defineConfig } from 'vitest/config';

// Deliberately NOT importing vite.config.ts: the web-extension plugin tries to
// read the manifest/entry points, which is irrelevant (and noisy) for unit tests.
// Detection logic in src/core is pure, so the default node environment is fastest;
// DOM-touching tests opt into jsdom per-file with `// @vitest-environment jsdom`.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.{test,spec}.ts', 'src/**/*.{test,spec}.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/core/**'],
      reporter: ['text', 'lcov'],
    },
  },
});
