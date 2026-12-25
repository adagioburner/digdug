import { defineConfig } from 'vite';

/**
 * The pages' build (docs/STACK.md). The deploy workflow passes in the commit
 * and the repository's address, which src/env.d.ts names.
 */
export default defineConfig({
  build: { outDir: 'dist', emptyOutDir: true },
});
