/**
 * Worker entry for parallel {@link evaluateScalarPopulation} (M14). Built as its own
 * tsdown entry next to `index.js` and loaded by URL; the package barrel never imports it.
 */

import { runScalarBatchTask, type ScalarBatchTask } from './scalar-batch-task.js';
import { runRefitTask, type ScalarRefitTask } from './worker-tasks/refit-task.js';
import { importModule } from '@danielsimonjr/mathts-core/internal';

interface WorkerMessage<T = unknown> {
  id: string;
  type: 'task' | 'result' | 'error';
  data?: T;
  error?: string;
}

const isNode = typeof process !== 'undefined' && process.versions?.node !== undefined;

let nodeParentPort: { postMessage: (value: unknown) => void } | null = null;

function sendMessage(message: WorkerMessage): void {
  if (isNode) {
    nodeParentPort?.postMessage(message);
  } else {
    (postMessage as (msg: unknown) => void)(message);
  }
}

function handleMessage(message: WorkerMessage): void {
  try {
    const task = message.data as ScalarBatchTask | ScalarRefitTask;
    const result = 'items' in task ? runScalarBatchTask(task) : runRefitTask(task);
    sendMessage({ id: message.id, type: 'result', data: result });
  } catch (error) {
    sendMessage({
      id: message.id,
      type: 'error',
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

if (isNode) {
  void importModule('node:worker_threads').then((mod) => {
    const { parentPort } = mod as typeof import('node:worker_threads');
    if (parentPort) {
      nodeParentPort = parentPort;
      parentPort.on('message', handleMessage);
    } else if (typeof process.send === 'function') {
      // A child process of `parallelism: 'multiprocessing'`.
      nodeParentPort = { postMessage: (value) => void process.send!(value) };
      process.on('message', handleMessage as (message: unknown) => void);
      process.on('disconnect', () => process.exit());
    } else {
      throw new Error('scalar-batch.worker: missing parentPort');
    }
  });
} else {
  addEventListener('message', (event: MessageEvent<WorkerMessage>) => {
    handleMessage(event.data);
  });
}
