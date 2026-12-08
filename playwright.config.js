import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  workers: 1, // SwiftShader renders on the CPU; parallel workers stretch frames and break the timing tests
  outputDir: 'test-results/artifacts',
  webServer: { command: 'npm run serve', url: 'http://127.0.0.1:8124', reuseExistingServer: true },
  use: {
    baseURL: 'http://127.0.0.1:8124',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 860 } } },
    { name: 'mobile', use: { browserName: 'chromium', viewport: { width: 375, height: 812 }, hasTouch: true } },
  ],
});
