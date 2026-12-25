import { defineConfig } from 'vitest/config';

/** The test runner (docs/STACK.md). */
export default defineConfig({
  test: {
    // Tests sit beside the code they cover and import it by relative path, so
    // they need no build step and the type check already covers them.
    include: ['{packages,apps,tools}/*/src/**/*.test.{ts,tsx}'],
    globals: false,
    environment: 'node',
  },
});
