import { defineConfig } from '@playwright/test';

// CHIPFLOW_PORT lets a second checkout run its own server beside this one
const PORT = process.env.CHIPFLOW_PORT ?? '8124', BASE = `http://127.0.0.1:${PORT}`;

// The world is drawn by the machine's GPU. CHIPFLOW_GL=swiftshader draws it on the CPU instead, for a machine without one:
// frames then take about ten times as long
const SOFT = process.env.CHIPFLOW_GL === 'swiftshader';
const GPU = ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])];

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  // One worker: with more, frames stretch and the tests that time a drag, a wheel or a walk fail now and then
  // (seen 2026-12-12 on the GPU: 2 of 248 with four workers, 1 with two). `--workers=4` is there for a quick look.
  workers: 1,
  outputDir: 'test-results/artifacts',
  webServer: { command: `python3 -m http.server ${PORT} --bind 127.0.0.1 --directory site`, url: BASE, reuseExistingServer: true },
  use: {
    baseURL: BASE,
    launchOptions: { args: SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : GPU },
  },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 860 } } },
    { name: 'mobile', use: { browserName: 'chromium', viewport: { width: 375, height: 812 }, hasTouch: true } },
  ],
});
