import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { unstable_startWorker } from 'wrangler';

const here = dirname(fileURLToPath(import.meta.url));
const pages = resolve(here, '../../web/dist');

/** The whole site, running in Cloudflare's own runtime on this machine. */
export interface Site {
  readonly url: URL;
  readonly stop: () => Promise<void>;
}

/** Starts the Worker with its Durable Objects and nothing stored, on any free port or on the one named. */
export async function startSite(port = 0): Promise<Site> {
  // The Worker serves the built pages. Where they have not been built, one page stands in for them.
  if (!existsSync(resolve(pages, 'index.html'))) {
    mkdirSync(pages, { recursive: true });
    writeFileSync(resolve(pages, 'index.html'), '<!doctype html><title>Not built</title>');
  }
  const worker = await unstable_startWorker({
    config: resolve(here, '../wrangler.jsonc'),
    dev: { server: { port }, inspector: false, persist: false, remote: false, logLevel: 'error' },
  });
  return { url: await worker.url, stop: () => worker.dispose() };
}
