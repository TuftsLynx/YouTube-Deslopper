import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'dist-chrome/**',
      'dist-firefox/**',
      'web-ext-artifacts/**',
      'coverage/**',
      'node_modules/**',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
      globals: {
        ...globals.browser,
        ...globals.webextensions,
        __BROWSER__: 'readonly',
      },
    },
  },
  // Config/build/script files run in Node and are not part of the typed program.
  // Two separate config objects so disableTypeChecked's languageOptions (parserOptions)
  // doesn't clobber the node globals.
  {
    files: ['**/*.config.{js,ts}', 'scripts/**/*.{js,mjs}'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    files: ['**/*.config.{js,ts}', 'scripts/**/*.{js,mjs}'],
    languageOptions: {
      globals: globals.node,
    },
  },
  // Prettier owns formatting; turn off any conflicting stylistic rules. Keep last.
  prettier,
);
