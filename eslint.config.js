import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

export default [
  { ignores: ['node_modules/**', 'dist/**', 'coverage/**', '.worktrees/**', '.quality-tools/**'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['test/**/*.js', 'test-support/**/*.js', 'scripts/*.mjs', '*.config.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['src/stages/stage01/**/*.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/stage02/**', '**/stage03/**'],
              message: 'Gebruik core, entities, ui of shared; importeer geen andere stage.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/stages/stage02/**/*.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/stage01/**', '**/stage03/**'],
              message: 'Gebruik core, entities, ui of shared; importeer geen andere stage.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/stages/stage03/**/*.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/stage01/**', '**/stage02/**'],
              message: 'Gebruik core, entities, ui of shared; importeer geen andere stage.',
            },
          ],
        },
      ],
    },
  },
  prettier,
];
