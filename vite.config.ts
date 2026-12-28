import { defineConfig } from 'vitest/config';

// Bản e2e giữ nguyên `base` để kiểm đúng đường dẫn con của GitHub Pages.
export default defineConfig(({ mode }) => ({
  base: '/tieng-vong-trong-dong/',
  define: { __E2E__: JSON.stringify(mode === 'e2e') },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node', testTimeout: 60_000 },
}));
