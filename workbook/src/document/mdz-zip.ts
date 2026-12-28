/**
 * The workbook profile admits one small, fixed ZIP layout. No path from the
 * archive is ever used for file I/O. Check both header sets before inflating.
 */
import { crc32, deflateRawSync, InflateRaw, inflateRawSync } from 'node:zlib';

export const MAX_ARCHIVE_BYTES = 32 * 1024 * 1024;
export const MAX_SOURCE_BYTES = 8 * 1024 * 1024;
export const MAX_PREVIEW_BYTES = 16 * 1024 * 1024;

const FILES = [
  { name: 'manifest.json', limit: 64 * 1024 },
  { name: 'document.md', limit: MAX_PREVIEW_BYTES },
  { name: 'assets/data/workbook.mtsw', limit: MAX_SOURCE_BYTES },
] as const;

// ZIP APPNOTE §§4.3.7, 4.3.12, 4.3.16. No optional fields or comments.
const LOCAL = 30;
const CENTRAL = 46;
const END = 22;
const LOCAL_SIGNATURE = 0x04034b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const END_SIGNATURE = 0x06054b50;
const STORE = 0;
const DEFLATE = 8;

function check(ok: boolean, reason: string): asserts ok {
  if (!ok) throw new Error(`Invalid MDZ workbook ZIP: ${reason}`);
}

/** Emit a single-disk ZIP with deterministic metadata and contiguous local records. */
export function writeWorkbookZip(manifest: Buffer, preview: Buffer, source: Buffer): Buffer {
  const files = [manifest, preview, source];
  const locals: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;
  for (const [i, { name, limit }] of FILES.entries()) {
    const bytes = files[i];
    check(bytes.length <= limit, `${name} exceeds ${limit} bytes`);
    const deflated = deflateRawSync(bytes);
    const store = deflated.length >= bytes.length;
    const data = store ? bytes : deflated;
    const header = Buffer.alloc(LOCAL + name.length);
    header.writeUInt32LE(LOCAL_SIGNATURE, 0);
    header.writeUInt16LE(20, 4); // ZIP 2.0
    header.writeUInt16LE(store ? STORE : DEFLATE, 8);
    header.writeUInt16LE(0x21, 12); // 1980-01-01
    header.writeUInt32LE(crc32(bytes), 14);
    header.writeUInt32LE(data.length, 18);
    header.writeUInt32LE(bytes.length, 22);
    header.writeUInt16LE(name.length, 26);
    header.write(name, LOCAL, 'ascii');

    const record = Buffer.alloc(CENTRAL + name.length);
    record.writeUInt32LE(CENTRAL_SIGNATURE, 0);
    record.writeUInt16LE(20, 4);
    header.copy(record, 6, 4, LOCAL); // version through extra field length
    record.writeUInt32LE(offset, 42);
    record.write(name, CENTRAL, 'ascii');
    locals.push(header, data);
    directory.push(record);
    offset += header.length + data.length;
  }
  const index = Buffer.concat(directory);
  const end = Buffer.alloc(END);
  end.writeUInt32LE(END_SIGNATURE, 0);
  end.writeUInt16LE(FILES.length, 8);
  end.writeUInt16LE(FILES.length, 10);
  end.writeUInt32LE(index.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, index, end]);
}

function readDirectory(zip: Buffer, start: number): number[] {
  const end = zip.length - END;
  check(
    zip.readUInt32LE(end) === END_SIGNATURE && zip.readUInt16LE(end + 20) === 0,
    'missing end record or trailing data'
  );
  check(zip.readUInt32LE(end + 4) === 0, 'multiple disks');
  check(
    zip.readUInt16LE(end + 8) === FILES.length && zip.readUInt16LE(end + 10) === FILES.length,
    'expected exactly three members'
  );
  check(start + zip.readUInt32LE(end + 12) === end, 'invalid directory size');

  const records: number[] = [];
  let pos = start;
  for (let i = 0; i < FILES.length; i++) {
    check(
      pos + CENTRAL <= end && zip.readUInt32LE(pos) === CENTRAL_SIGNATURE,
      'invalid directory record'
    );
    check(
      zip.readUInt32LE(pos + 30) === 0 && zip.readUInt16LE(pos + 34) === 0,
      'extra fields, comments or split records'
    );
    const attributes = zip.readUInt32LE(pos + 38);
    const type = attributes >>> 28; // POSIX S_IFMT, or unspecified
    // Also reject DOS volume labels, directories, devices and reparse points.
    check((type === 0 || type === 8) && !(attributes & 0x458), 'non-regular file');
    records.push(pos);
    pos += CENTRAL + zip.readUInt16LE(pos + 28);
  }
  check(pos === end, 'unexpected directory data');
  // Local order is normative. Central entries can be listed in any order.
  return records.sort((a, b) => zip.readUInt32LE(a + 42) - zip.readUInt32LE(b + 42));
}

function inflate(data: Buffer, size: number): Buffer {
  // @types/node currently omits the {info: true} result overload. Check total
  // input consumption so a second stream or trailing bytes cannot be hidden.
  const result = inflateRawSync(data, {
    info: true,
    maxOutputLength: Math.max(1, size),
  });
  check(
    'engine' in result && result.engine instanceof InflateRaw && Buffer.isBuffer(result.buffer),
    'missing DEFLATE stream information'
  );
  check(result.engine.bytesWritten === data.length, 'trailing compressed data');
  return result.buffer;
}

/** Return only the three verified member buffers, with no filesystem extraction. */
export function readWorkbookZip(zip: Buffer): {
  manifest: Buffer;
  preview: Buffer;
  source: Buffer;
} {
  check(zip.length <= MAX_ARCHIVE_BYTES, 'archive exceeds 32 MiB');
  check(zip.length >= END, 'truncated archive');
  const start = zip.readUInt32LE(zip.length - END + 16);
  const records = readDirectory(zip, start);
  let offset = 0;
  const members = records.map((record, i) => {
    const { name, limit } = FILES[i];
    check(
      zip.readUInt32LE(record + 42) === offset &&
        offset + LOCAL <= start &&
        zip.readUInt32LE(offset) === LOCAL_SIGNATURE,
      'invalid local record offset'
    );
    check(
      zip.subarray(record + 6, record + 32).equals(zip.subarray(offset + 4, offset + LOCAL)),
      'local and central headers disagree'
    );
    const expected = Buffer.from(name, 'ascii');
    check(
      zip.readUInt16LE(offset + 26) === expected.length &&
        zip.subarray(offset + LOCAL, offset + LOCAL + expected.length).equals(expected) &&
        zip.subarray(record + CENTRAL, record + CENTRAL + expected.length).equals(expected),
      `expected ${name} in local order`
    );
    const flags = zip.readUInt16LE(offset + 6);
    const method = zip.readUInt16LE(offset + 8);
    check(method === STORE || method === DEFLATE, 'unsupported compression');
    const allowed = 0x800 | (method === DEFLATE ? 6 : 0); // UTF-8 and compression level only
    check(
      zip.readUInt16LE(offset + 4) <= 20 && !(flags & ~allowed),
      'unsupported version or flags'
    );
    const crc = zip.readUInt32LE(offset + 14);
    const compressed = zip.readUInt32LE(offset + 18);
    const size = zip.readUInt32LE(offset + 22);
    check(size <= limit, `${name} exceeds ${limit} bytes`);
    check(method !== STORE || compressed === size, 'incorrect stored length');
    const first = offset + LOCAL + expected.length;
    offset = first + compressed;
    check(offset <= start, 'truncated member');
    return { data: zip.subarray(first, offset), crc, size, method, name };
  });
  check(offset === start, 'unexpected data before directory');
  const [manifest, preview, source] = members.map(({ data, crc, size, method, name }) => {
    const bytes = method === STORE ? data : inflate(data, size);
    check(bytes.length === size && crc32(bytes) === crc, `wrong size or CRC for ${name}`);
    return bytes;
  });
  return { manifest, preview, source };
}
