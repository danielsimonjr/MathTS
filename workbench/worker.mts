import { parentPort } from 'node:worker_threads';
import { executeRequest, type WorkerRequest } from './calculation.mjs';

export type { WorkerReply, WorkerRequest } from './calculation.mjs';

const port = parentPort;
if (!port) throw new Error('Workbench evaluator must run in a worker');

port.on('message', async (request: WorkerRequest) => {
  const { response, transferList } = await executeRequest(request);
  port.postMessage(response, transferList);
});
