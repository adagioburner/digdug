import { startSite } from './site.ts';

/** The whole site on this machine, as the browser tests play it: `node serve.ts [port]`. What is stored is gone when it stops. */
const { url } = await startSite(Number(process.argv[2] ?? 8787));
console.log(`The site is at ${url}`);
