import { parentPort } from 'node:worker_threads';
import { render } from '@danielsimonjr/sciengjs';
import { mathMLDocument } from '@danielsimonjr/mathts-expression';
import { parse } from '@danielsimonjr/mathts-functions';

export type PreviewFormat = 'png' | 'svg';

export interface PreviewWorkerRequest {
  id: number;
  source: string;
  format: PreviewFormat;
  scale: number;
}

export type PreviewWorkerReply =
  | { id: number; ok: true; format: PreviewFormat; bytes: Uint8Array }
  | { id: number; ok: false; error: string };

const MAX_BYTES = 1024 * 1024;
const MAX_PIXELS = 4_000_000;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
const SCIENG_CONFIG = {
  allowNetwork: 'none',
  maxMathChars: 32_768,
  maxSourceBytes: 65_536,
  maxMemoryMb: 192,
  timeoutMs: 12_000,
} as const;

const utf8Decoder = new TextDecoder('utf-8', { fatal: true });

function hasPngSignature(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 24) return false;
  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) return false;
  }
  return true;
}

function validateSvgBytes(bytes: Uint8Array): void {
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) {
    throw new Error('Equation preview is too large. Try a shorter expression.');
  }
  const svg = utf8Decoder.decode(bytes);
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
}

function validatePngBytes(bytes: Uint8Array, mime: string): void {
  if (mime !== 'image/png' || !hasPngSignature(bytes)) {
    throw new Error('The equation renderer returned an invalid image.');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  if (bytes.byteLength > MAX_BYTES || width === 0 || height === 0 || width * height > MAX_PIXELS) {
    throw new Error('Equation preview is too large. Try a shorter expression.');
  }
}

function toTransferableBytes(bytes: Uint8Array): { view: Uint8Array; buffer: ArrayBuffer } {
  if (
    bytes.buffer instanceof ArrayBuffer &&
    bytes.byteOffset === 0 &&
    bytes.byteLength === bytes.buffer.byteLength
  ) {
    return { view: bytes, buffer: bytes.buffer };
  }
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return { view: copy, buffer: copy.buffer };
}

const port = parentPort;
if (!port) throw new Error('Run equation preview in a worker.');

port.on('message', async (request: PreviewWorkerRequest) => {
  const id = typeof request?.id === 'number' ? request.id : 0;
  try {
    if (
      !request ||
      typeof request.source !== 'string' ||
      request.source.length > 2048 ||
      !request.source.trim()
    ) {
      throw new Error('Enter a MathTS expression of up to 2,048 characters to preview.');
    }
    const format: PreviewFormat = request.format === 'svg' ? 'svg' : 'png';
    const scale =
      typeof request.scale === 'number' &&
      Number.isFinite(request.scale) &&
      request.scale >= 0.5 &&
      request.scale <= 4
        ? request.scale
        : 2;

    // The input is a MathTS expression. Never evaluate it or accept user-supplied markup.
    const mathml = mathMLDocument(parse(request.source));
    const result =
      format === 'png'
        ? await render(
            { type: 'mathml', source: mathml, format: 'png', options: { scale } },
            SCIENG_CONFIG
          )
        : await render({ type: 'mathml', source: mathml, format: 'svg' }, SCIENG_CONFIG);

    if (format === 'png') {
      validatePngBytes(result.bytes, result.mime);
    } else {
      if (result.mime !== 'image/svg+xml') {
        throw new Error('The equation renderer returned an invalid SVG.');
      }
      validateSvgBytes(result.bytes);
    }

    const { view, buffer } = toTransferableBytes(result.bytes);
    const reply: PreviewWorkerReply = { id, ok: true, format, bytes: view };
    port.postMessage(reply, [buffer]);
  } catch (error) {
    const reply: PreviewWorkerReply = {
      id,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
    port.postMessage(reply);
  }
});
