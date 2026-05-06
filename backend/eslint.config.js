import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: ['data']
  },
  js.configs.recommended,
  {
    files: ['src/**/*.js', 'tests/**/*.js', 'scripts/**/*.js'],
    languageOptions: {
      globals: {
        ...globals.node
      },
      sourceType: 'module'
    }
  }
];
