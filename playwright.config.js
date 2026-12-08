import { defineConfig } from '@playwright/test';

// CHIPFLOW_PORT lets a second checkout run its own server beside this one
const PORT = process.env.CHIPFLOW_PORT ?? '8124', BASE = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  workers: 1, // SwiftShader renders on the CPU; parallel workers stretch frames and break the timing tests
  outputDir: 'test-results/artifacts',
  webServer: { command: `python3 -m http.server ${PORT} --bind 127.0.0.1 --directory site`, url: BASE, reuseExistingServer: true },
  use: {
    baseURL: BASE,
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 860 } } },
    { name: 'mobile', use: { browserName: 'chromium', viewport: { width: 375, height: 812 }, hasTouch: true } },
  ],
});
