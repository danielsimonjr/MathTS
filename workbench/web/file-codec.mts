// Browser bindings for the existing workbook MDZ codec. No Node API is exposed to the UI.
import { sha256 } from '@noble/hashes/sha2.js';
import { Buffer } from 'buffer';
import { deflateRaw, Inflate } from 'pako';

export { Buffer };
export const randomUUID = () => crypto.randomUUID();

/** The synchronous workbook manifest builder uses only SHA-256 over one member at a time. */
export function createHash(name: string) {
  if (name !== 'sha256') throw new Error('Unexpected MDZ digest.');
  return {
    update(bytes: Uint8Array) {
      return {
        digest(encoding: string) {
          if (encoding !== 'hex') throw new Error('Unexpected MDZ digest encoding.');
          return Buffer.from(sha256(bytes)).toString('hex');
        },
      };
    },
  };
}

/** Strict comparison of the plain data accepted by the manifest and YAML validators. */
export function isDeepStrictEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
  if (Object.getPrototypeOf(left) !== Object.getPrototypeOf(right)) return false;
  if (Array.isArray(left) && (!Array.isArray(right) || left.length !== right.length)) return false;
  const keys = Object.keys(left);
  return (
    keys.length === Object.keys(right).length &&
    keys.every(
      (key) =>
        Object.hasOwn(right, key) &&
        isDeepStrictEqual(Reflect.get(left, key), Reflect.get(right, key))
    )
  );
}

const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  return value;
});

/** ZIP uses the unsigned CRC-32 checksum of the uncompressed bytes. */
export function crc32(bytes: Uint8Array): number {
  let value = 0xffffffff;
  for (const byte of bytes) value = crcTable[(value ^ byte) & 255] ^ (value >>> 8);
  return ~value >>> 0;
}

export const deflateRawSync = (bytes: Uint8Array) => Buffer.from(deflateRaw(bytes));

/** Expose actual input consumption to the workbook ZIP verifier, including any trailing bytes. */
export class InflateRaw extends Inflate {
  get bytesWritten(): number {
    // pako 2.1 exposes z_stream but its DefinitelyTyped declarations omit it.
    return (this as this & { strm: { next_in: number } }).strm.next_in;
  }
}

/** Bound output during decompression, before allocating or collecting any extra chunks. */
export function inflateRawSync(data: Uint8Array, options: { info: true; maxOutputLength: number }) {
  const limit = options.maxOutputLength;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 16 * 1024 * 1024 || !options.info) {
    throw new Error('Invalid MDZ member size.');
  }
  const engine = new InflateRaw({ raw: true, chunkSize: Math.min(64 * 1024, limit + 1) });
  const buffer = Buffer.alloc(limit);
  let offset = 0;
  let complete = false;
  engine.onData = (chunk) => {
    if (!(chunk instanceof Uint8Array) || offset + chunk.length > limit) {
      throw new Error('MDZ member exceeds its declared length.');
    }
    buffer.set(chunk, offset);
    offset += chunk.length;
  };
  engine.onEnd = (status) => {
    complete = status === 0;
  };
  if (!engine.push(data, true) || !complete) throw new Error('Invalid or truncated MDZ member.');
  return { engine, buffer: buffer.subarray(0, offset) };
}
