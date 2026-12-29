import { createHash } from 'node:crypto';
import { Worker } from 'node:worker_threads';
import type { PreviewFormat, PreviewWorkerReply, PreviewWorkerRequest } from './preview-worker.mjs';

export type { PreviewFormat };

/** Options for {@link previewEquation}. */
export interface PreviewOptions {
  /** Output format: `'png'` returns a base64 data URL; `'svg'` returns sanitized inline SVG. */
  format?: PreviewFormat;
  /** Rasterization scale factor for `'png'` output (`0.5`–`4`, default `2`). Ignored for `'svg'`. */
  scale?: number;
  /** Optional cancellation signal. */
  signal?: AbortSignal;
}

/** Cache telemetry for equation preview rendering. */
export interface PreviewCacheStats {
  size: number;
  maxSize: number;
  hits: number;
  misses: number;
}

const PREVIEW_MAX_CHARS = 2048;
const PREVIEW_TIMEOUT_MS = 30_000;
const PREVIEW_HEAP_LIMIT_MB = 384;
const PREVIEW_CACHE_MAX = 128;
const MAX_OUTPUT_BYTES = 1024 * 1024;
const MAX_PNG_PIXELS = 4_000_000;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;

let busy = false;
let persistentWorker: Worker | undefined;
let nextRequestId = 1;
let cacheHits = 0;
let cacheMisses = 0;
const previewCache = new Map<string, string>();

function cacheKey(format: PreviewFormat, scale: number, source: string): string {
  const effectiveScale = format === 'png' ? scale : 1;
  return createHash('sha256')
    .update(format)
    .update('\0')
    .update(String(effectiveScale))
    .update('\0')
    .update(source)
    .digest('hex');
}

function getCached(key: string): string | undefined {
  const hit = previewCache.get(key);
  if (hit === undefined) return undefined;
  // Refresh LRU recency.
  previewCache.delete(key);
  previewCache.set(key, hit);
  return hit;
}

function setCached(key: string, value: string): void {
  if (previewCache.has(key)) {
    previewCache.delete(key);
  } else if (previewCache.size >= PREVIEW_CACHE_MAX) {
    const oldest = previewCache.keys().next().value;
    if (oldest !== undefined) previewCache.delete(oldest);
  }
  previewCache.set(key, value);
}

function validatePng(bytes: Uint8Array): void {
  if (bytes.byteLength < 24 || bytes.byteLength > MAX_OUTPUT_BYTES) {
    throw new Error('The equation renderer returned an invalid image.');
  }
  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) {
      throw new Error('The equation renderer returned an invalid image.');
    }
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  if (width === 0 || height === 0 || width * height > MAX_PNG_PIXELS) {
    throw new Error('Equation preview is too large. Try a shorter expression.');
  }
}

function validateSvg(svg: string): string {
  const byteLength = Buffer.byteLength(svg, 'utf8');
  if (byteLength === 0 || byteLength > MAX_OUTPUT_BYTES) {
    throw new Error('Equation preview is too large. Try a shorter expression.');
  }
  if (!svg.includes('<svg') || !svg.includes('</svg>')) {
    throw new Error('The equation renderer returned an invalid SVG.');
  }
  if (
    /<!(?:DOCTYPE|ENTITY)\b/i.test(svg) ||
    /<\s*(?:script|foreignObject|iframe|object|embed|applet|meta|link|base)\b/i.test(svg) ||
    /<[^!?][^>]*[\s/]on[a-z]+\s*=/i.test(svg) ||
    /(?:javascript|vbscript)\s*:/i.test(svg) ||
    /(?:^|[\s<])(?:xlink:)?(?:href|src|action|formaction|poster)\s*=\s*["']?\s*(?:https?:|\/\/|file:|ftp:|data:)/i.test(
      svg
    ) ||
    /@import\b/i.test(svg) ||
    /url\(\s*["']?\s*(?:https?:|\/\/|file:|ftp:|javascript:|vbscript:|data:)/i.test(svg) ||
    /expression\s*\(/i.test(svg)
  ) {
    throw new Error('The equation renderer returned unsafe SVG content.');
  }
  return svg;
}

function acquireWorker(): Worker {
  if (persistentWorker) return persistentWorker;
  const worker = new Worker(new URL('./preview-worker.mjs', import.meta.url), {
    resourceLimits: { maxOldGenerationSizeMb: PREVIEW_HEAP_LIMIT_MB },
  });
  const detach = () => {
    if (persistentWorker === worker) persistentWorker = undefined;
  };
  worker.on('exit', detach);
  worker.on('error', detach);
  persistentWorker = worker;
  return worker;
}

/** Terminate any idle equation preview worker cleanly. */
export async function disposePreviewWorker(): Promise<void> {
  const worker = persistentWorker;
  persistentWorker = undefined;
  if (worker) {
    try {
      await worker.terminate();
    } catch {
      // Ignore termination errors on already-exited workers.
    }
  }
}

/** Clear the bounded in-memory equation preview LRU cache. */
export function clearPreviewCache(): void {
  previewCache.clear();
  cacheHits = 0;
  cacheMisses = 0;
}

/** Return equation preview cache hit/miss telemetry. */
export function previewCacheStats(): PreviewCacheStats {
  return {
    size: previewCache.size,
    maxSize: PREVIEW_CACHE_MAX,
    hits: cacheHits,
    misses: cacheMisses,
  };
}

/**
 * Render a MathTS expression off the main thread to PNG (data URL) or sanitized inline SVG,
 * reusing a warm persistent worker thread and bounded SHA-256 LRU cache.
 */
export async function previewEquation(source: string, options?: PreviewOptions): Promise<string> {
  if (typeof source !== 'string' || source.length > PREVIEW_MAX_CHARS || !source.trim()) {
    throw new Error('Enter a MathTS expression of up to 2,048 characters to preview.');
  }
  const format: PreviewFormat = options?.format ?? 'png';
  if (format !== 'png' && format !== 'svg') {
    throw new Error('Unsupported equation preview format. Use "png" or "svg".');
  }
  const scale = options?.scale ?? 2;
  if (typeof scale !== 'number' || !Number.isFinite(scale) || scale < 0.5 || scale > 4) {
    throw new Error('Equation preview scale must be a finite number between 0.5 and 4.');
  }
  const signal = options?.signal;
  if (signal?.aborted) throw new Error('Equation preview cancelled.');
  if (busy) throw new Error('Wait for the current equation preview to finish.');

  const key = cacheKey(format, scale, source);
  const cached = getCached(key);
  if (cached !== undefined) {
    cacheHits++;
    return cached;
  }

  cacheMisses++;
  const worker = acquireWorker();
  // Hold the event loop only while a render is actively in flight.
  worker.ref();
  busy = true;

  const requestId = nextRequestId++;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onAbort: (() => void) | undefined;
  let terminateWorker = false;

  try {
    const output = await new Promise<string>((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        clearTimeout(timer);
        if (onAbort) signal?.removeEventListener('abort', onAbort);
        worker.off('message', onMessage);
        worker.off('error', onError);
        worker.off('exit', onExit);
        worker.off('messageerror', onMessageError);
      };
      const done = (finish: () => void) => {
        if (settled) return;
        settled = true;
        cleanup();
        finish();
      };

      const onMessage = (reply: unknown) => {
        if (!reply || typeof reply !== 'object') {
          terminateWorker = true;
          done(() => reject(new Error('The equation renderer returned an invalid image.')));
          return;
        }
        const msg = reply as PreviewWorkerReply;
        if (msg.id !== requestId) return;
        if (!msg.ok) {
          done(() => reject(new Error(msg.error || 'Equation preview failed.')));
          return;
        }
        if (!(msg.bytes instanceof Uint8Array)) {
          terminateWorker = true;
          done(() => reject(new Error('The equation renderer returned an invalid image.')));
          return;
        }
        try {
          if (format === 'png') {
            validatePng(msg.bytes);
            const dataUrl =
              'data:image/png;base64,' +
              Buffer.from(msg.bytes.buffer, msg.bytes.byteOffset, msg.bytes.byteLength).toString(
                'base64'
              );
            done(() => resolve(dataUrl));
          } else {
            const svg = validateSvg(
              Buffer.from(msg.bytes.buffer, msg.bytes.byteOffset, msg.bytes.byteLength).toString(
                'utf8'
              )
            );
            done(() => resolve(svg));
          }
        } catch (err) {
          done(() => reject(err instanceof Error ? err : new Error(String(err))));
        }
      };

      const onError = (error: Error) => {
        terminateWorker = true;
        done(() => reject(error));
      };

      const onExit = () => {
        terminateWorker = true;
        done(() => reject(new Error('The equation preview worker stopped.')));
      };

      const onMessageError = () => {
        terminateWorker = true;
        done(() => reject(new Error('The equation renderer returned an unreadable message.')));
      };

      timer = setTimeout(() => {
        terminateWorker = true;
        done(() => reject(new Error('Equation preview timed out.')));
      }, PREVIEW_TIMEOUT_MS);

      onAbort = () => {
        terminateWorker = true;
        done(() => reject(new Error('Equation preview cancelled.')));
      };
      signal?.addEventListener('abort', onAbort, { once: true });

      worker.on('message', onMessage);
      worker.once('error', onError);
      worker.once('exit', onExit);
      worker.once('messageerror', onMessageError);

      const request: PreviewWorkerRequest = { id: requestId, source, format, scale };
      try {
        worker.postMessage(request);
      } catch (err) {
        terminateWorker = true;
        done(() => reject(err instanceof Error ? err : new Error(String(err))));
      }
    });

    setCached(key, output);
    return output;
  } finally {
    clearTimeout(timer);
    if (onAbort) signal?.removeEventListener('abort', onAbort);
    try {
      if (terminateWorker) {
        if (persistentWorker === worker) persistentWorker = undefined;
        await worker.terminate();
      } else {
        // Release the event-loop ref when idle so tests and CLI processes exit cleanly.
        worker.unref();
      }
    } finally {
      busy = false;
    }
  }
}

/** Run parsing and rendering off the main thread, independent of workbook execution. */
export async function preview(source: string, signal?: AbortSignal): Promise<string> {
  return previewEquation(source, { format: 'png', scale: 2, signal });
}
