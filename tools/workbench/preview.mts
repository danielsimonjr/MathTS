import { Worker } from 'node:worker_threads';

let busy = false;

/** Run parsing and rendering off the main thread, independent of workbook execution. */
export async function preview(source: string): Promise<string> {
  if (typeof source !== 'string' || source.length > 2048 || !source.trim()) {
    throw new Error('Enter a MathTS expression of up to 2,048 characters to preview.');
  }
  if (busy) throw new Error('Wait for the current equation preview to finish.');
  const worker = new Worker(new URL('./preview-worker.mjs', import.meta.url), {
    workerData: source,
    resourceLimits: { maxOldGenerationSizeMb: 384 },
  });
  busy = true;
  try {
    return await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Equation preview timed out.')), 30_000);
      worker.once('message', (png: Uint8Array) => {
        resolve('data:image/png;base64,' + Buffer.from(png).toString('base64'));
      });
      worker.once('error', reject);
      worker.once('exit', () => {
        clearTimeout(timer);
        reject(new Error('The equation preview worker stopped.'));
      });
    });
  } finally {
    busy = false;
    await worker.terminate();
  }
}
