import hooks from 'eslint-plugin-react-hooks'
import js from '@eslint/js'
import globals from 'globals'

export default [
  { ignores: ['dist/**', 'coverage/**', 'build/**'] },
  js.configs.recommended,
  {
    files: ['src/**/*.{js,jsx}', 'generate_test_data.js'],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': hooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
    },
  },
  {
    files: ['src/**/__tests__/**', 'src/**/__mocks__/**', 'src/setupTests.js'],
    languageOptions: { globals: { ...globals.jest, ...globals.node } },
  },
  { files: ['scripts/*.mjs'], languageOptions: { globals: globals.node } },
  { files: ['scripts/check-offline.mjs', 'scripts/local-browser.mjs'], languageOptions: { globals: globals.browser } },
  { files: ['*.cjs'], languageOptions: { globals: globals.node } },
]
