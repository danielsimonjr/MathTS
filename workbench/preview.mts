import { Worker } from 'node:worker_threads';

let busy = false;

/** Run parsing and rendering off the main thread, independent of workbook execution. */
export async function preview(source: string, signal?: AbortSignal): Promise<string> {
  if (typeof source !== 'string' || source.length > 2048 || !source.trim()) {
    throw new Error('Enter a MathTS expression of up to 2,048 characters to preview.');
  }
  if (signal?.aborted) throw new Error('Equation preview cancelled.');
  if (busy) throw new Error('Wait for the current equation preview to finish.');
  const worker = new Worker(new URL('./preview-worker.mjs', import.meta.url), {
    workerData: source,
    resourceLimits: { maxOldGenerationSizeMb: 384 },
  });
  busy = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onAbort: (() => void) | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const done = (finish: () => void) => {
        clearTimeout(timer);
        if (onAbort) signal?.removeEventListener('abort', onAbort);
        finish();
      };
      timer = setTimeout(
        () => done(() => reject(new Error('Equation preview timed out.'))),
        30_000
      );
      onAbort = () => done(() => reject(new Error('Equation preview cancelled.')));
      signal?.addEventListener('abort', onAbort, { once: true });
      worker.once('message', (png: unknown) => {
        if (!(png instanceof Uint8Array)) {
          done(() => reject(new Error('The equation renderer returned an invalid image.')));
          return;
        }
        done(() => resolve('data:image/png;base64,' + Buffer.from(png).toString('base64')));
      });
      worker.once('error', (error) => done(() => reject(error)));
      worker.once('exit', () =>
        done(() => reject(new Error('The equation preview worker stopped.')))
      );
    });
  } finally {
    clearTimeout(timer);
    if (onAbort) signal?.removeEventListener('abort', onAbort);
    try {
      await worker.terminate();
    } finally {
      busy = false;
    }
  }
}
