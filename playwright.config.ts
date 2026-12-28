import { defineConfig } from '@playwright/test';

const port = { that: 4173, nhanh: 4174 };
const url = (p: number) => `http://localhost:${p}/tieng-vong-trong-dong/`;

/** `that`: bản phát hành, bấm phím thật. `nhanh`: bản có móc kiểm thử, người chơi máy chạy nhanh. */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  retries: 0,
  timeout: 150_000,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: { viewport: { width: 1280, height: 720 }, screenshot: 'only-on-failure', trace: 'off', launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } },
  projects: [
    { name: 'that', testMatch: 'that/**/*.spec.ts', use: { baseURL: url(port.that) } },
    { name: 'nhanh', testMatch: 'nhanh/**/*.spec.ts', use: { baseURL: url(port.nhanh) } },
  ],
  webServer: [
    { command: `npx vite preview --outDir dist --port ${port.that} --strictPort --bypass-lock`, url: url(port.that), reuseExistingServer: !process.env.CI },
    { command: `npx vite preview --outDir dist-e2e --port ${port.nhanh} --strictPort --bypass-lock`, url: url(port.nhanh), reuseExistingServer: !process.env.CI },
  ],
});
