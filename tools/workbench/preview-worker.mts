import { parentPort, workerData } from 'node:worker_threads';
import { render } from '@danielsimonjr/sciengjs';
// Resolve these from this checkout, independent of the versions installed by FourJS.
import { mathMLDocument } from '../../expression/dist/index.js';
import { parse } from '../../functions/dist/index.js';

if (!parentPort) throw new Error('Run equation preview in a worker.');

// The input is a MathTS expression. Never evaluate it or accept user-supplied markup.
const mathml = mathMLDocument(parse(workerData));
const { bytes, mime } = await render(
  { type: 'mathml', source: mathml, format: 'png', options: { scale: 2 } },
  {
    allowNetwork: 'none',
    maxMathChars: 32_768,
    maxSourceBytes: 65_536,
    maxMemoryMb: 192,
    timeoutMs: 12_000,
  }
);
const png = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
if (
  mime !== 'image/png' ||
  png.length < 24 ||
  png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a'
) {
  throw new Error('The equation renderer returned an invalid image.');
}
if (png.length > 1024 * 1024 || png.readUInt32BE(16) * png.readUInt32BE(20) > 4_000_000) {
  throw new Error('Equation preview is too large. Try a shorter expression.');
}
parentPort.postMessage(png);
