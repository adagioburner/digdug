import { defineConfig } from 'vitest/config';

/** The test runner (docs/STACK.md). */
export default defineConfig({
  test: {
    // Tests sit beside the code they cover and import it by relative path, so
    // they need no build step and the type check already covers them. The tests
    // of the whole server in Cloudflare's runtime need Node, so they are apart.
    include: ['{packages,apps,tools}/*/src/**/*.test.{ts,tsx}', 'apps/server/test/**/*.test.ts'],
    globals: false,
    environment: 'node',
  },
});
