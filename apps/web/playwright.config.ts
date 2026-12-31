import { defineConfig, devices } from '@playwright/test';

const PORT = 4174;

/**
 * The scripted game (docs/STACK.md): the pages as they are built, in a browser
 * with no window, at the size of a phone, served by the site's own Worker. `pnpm run test:e2e` builds them first.
 */
export default defineConfig({
  testDir: './e2e',
  outputDir: './out/e2e',
  // A test that passes on a second try has still failed once: say so.
  retries: 0,
  forbidOnly: process.env['CI'] !== undefined,
  reporter: 'list',
  use: {
    ...devices['Pixel 7'],
    // The smallest phone the screens are laid out for.
    viewport: { width: 360, height: 640 },
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  webServer: {
    // The whole site, accounts and games included, with nothing stored yet.
    command: `node ../server/test/serve.ts ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
  },
});
