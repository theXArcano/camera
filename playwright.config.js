import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    permissions: ['camera', 'microphone'],
    launchOptions: {
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
    },
  },
  projects: [
    {
      name: 'iphone-chromium',
      testIgnore: /qr\.spec/,
      use: { ...devices['iPhone 14 Plus'], browserName: 'chromium' },
    },
    {
      // Câmera simulada mostrando um QR code (tests/e2e/fixtures/qr-link.mjpeg)
      name: 'qr',
      testMatch: /qr\.spec/,
      use: {
        ...devices['iPhone 14 Plus'],
        browserName: 'chromium',
        launchOptions: {
          args: [
            '--use-fake-ui-for-media-stream',
            '--use-fake-device-for-media-stream',
            '--use-file-for-fake-video-capture=tests/e2e/fixtures/qr-link.mjpeg',
          ],
        },
      },
    },
  ],
  webServer: {
    command: 'npx --yes http-server -p 4173 -c-1 -s .',
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
});
