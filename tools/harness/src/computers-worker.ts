import { parentPort, workerData } from 'node:worker_threads';

import type { Config } from '@digdug/config';

import { type Batch, type Job, playJob } from './computers-report.ts';

/** One of the threads that play a batch: it is sent a game at a time, and answers each with its numbers. */
const { batch, config } = workerData as { readonly batch: Batch; readonly config: Config };
parentPort?.on('message', (job: Job) => parentPort?.postMessage(playJob(batch, job, config)));
