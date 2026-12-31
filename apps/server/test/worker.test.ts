import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type Site, startSite } from './site.ts';

let site: Site;

beforeAll(async () => {
  site = await startSite();
}, 60_000);

afterAll(async () => {
  await site?.stop();
});

const get = (path: string): Promise<Response> => fetch(new URL(path, site.url));

describe('the site', () => {
  it('serves the pages', async () => {
    const page = await get('/');
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('<!doctype html>');
  });

  it('keeps what its server stores', async () => {
    const first = (await (await get('/api/health')).json()) as { stored: number };
    const second = (await (await get('/api/health')).json()) as { stored: number };
    expect(second.stored).toBe(first.stored + 1);
  });

  it('says so where there is nothing', async () => {
    expect((await get('/api/nothing')).status).toBe(404);
  });
});
