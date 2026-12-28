import js from '@eslint/js';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
  { ignores: ['dist', 'dist-e2e', 'node_modules', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  {
    // Luật chơi phải chạy được không cần trình duyệt và cho kết quả lặp lại được.
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['three', 'three/*', '**/render/*', '**/ui/*', '**/audio/*', '**/app/*', '**/testing/*'] }],
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'performance', 'requestAnimationFrame'],
      'no-restricted-properties': ['error', { object: 'Math', property: 'random', message: 'Dùng Rng có hạt giống.' }],
    },
  },
);
