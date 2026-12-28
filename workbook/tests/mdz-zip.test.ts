import { describe, it, expect } from 'vitest';
import {
  MAX_ARCHIVE_BYTES,
  MAX_PREVIEW_BYTES,
  MAX_SOURCE_BYTES,
  readWorkbookZip,
  writeWorkbookZip,
} from '../src/document/mdz-zip.js';

// Independent Python zipfile fixture. STORE manifest, DEFLATE preview/source.
// Only exercise ZIP framing here, not the manifest or the preview contract.
const fixture = Buffer.from(
  'UEsDBBQAAAAAAAAAIQBDv6ajAgAAAAIAAAANAAAAbWFuaWZlc3QuanNvbnt9UEsDBBQAAAAIAAAAIQDWh2ZVCQAAAAcAAAALAAAAZG9jdW1lbnQubWRTVvBIzcnJBwBQSwMEFAAAAAgAAAAhALnuvr4bAAAAGQAAABkAAABhc3NldHMvZGF0YS93b3JrYm9vay5tdHN3K0stKs7Mz7NSUDLUM1DiSk7NySm2UoiO5QIAUEsBAhQDFAAAAAAAAAAhAEO/pqMCAAAAAgAAAA0AAAAAAAAAAAAAAIABAAAAAG1hbmlmZXN0Lmpzb25QSwECFAMUAAAACAAAACEA1odmVQkAAAAHAAAACwAAAAAAAAAAAAAAgAEtAAAAZG9jdW1lbnQubWRQSwECFAMUAAAACAAAACEAue6+vhsAAAAZAAAAGQAAAAAAAAAAAAAAgAFfAAAAYXNzZXRzL2RhdGEvd29ya2Jvb2subXRzd1BLBQYAAAAAAwADALsAAACxAAAAAAA=',
  'base64'
);
const end = fixture.length - 22;
const directory = fixture.readUInt32LE(end + 16);
const previewRecord = directory + 46 + 'manifest.json'.length;
const sourceRecord = previewRecord + 46 + 'document.md'.length;
const sourceHeader = fixture.readUInt32LE(sourceRecord + 42);

describe('MDZ workbook ZIP framing', () => {
  it('reads mixed STORE and DEFLATE members even in reverse central directory order', () => {
    const reversed = Buffer.concat([
      fixture.subarray(0, directory),
      fixture.subarray(sourceRecord, end),
      fixture.subarray(previewRecord, sourceRecord),
      fixture.subarray(directory, previewRecord),
      fixture.subarray(end),
    ]);
    expect(readWorkbookZip(reversed)).toEqual({
      manifest: Buffer.from('{}'),
      preview: Buffer.from('# Hello'),
      source: Buffer.from('version: "1.0"\ncells: []\n'),
    });
  });

  it('writes reproducible local records in profile order without changing bytes', () => {
    const manifest = Buffer.from('{}');
    const preview = Buffer.from('Δ\n'.repeat(1000));
    const source = Buffer.from('\uFEFF# comment\r\ncells: []\r\n');
    const bytes = writeWorkbookZip(manifest, preview, source);
    expect(bytes).toEqual(writeWorkbookZip(manifest, preview, source));
    expect(bytes.subarray(30, 43).toString()).toBe('manifest.json');
    expect(readWorkbookZip(bytes)).toEqual({ manifest, preview, source });
  });

  it('rejects names outside the profile in either or both headers', () => {
    for (const offsets of [[30], [directory + 46], [30, directory + 46]]) {
      const zip = Buffer.from(fixture);
      for (const offset of offsets) zip.write('../other.json', offset);
      expect(() => readWorkbookZip(zip)).toThrow(/expected manifest/);
    }
  });

  it('rejects offsets that alias another member, skip data or point outside the archive', () => {
    for (const offset of [0, sourceHeader + 1, 0xffffffff]) {
      const zip = Buffer.from(fixture);
      zip.writeUInt32LE(offset, sourceRecord + 42);
      expect(() => readWorkbookZip(zip)).toThrow(/offset/);
    }
  });

  it('checks central and local headers and verifies CRC even when both headers agree', () => {
    const zip = Buffer.from(fixture);
    zip.writeUInt32LE(0, 14);
    expect(() => readWorkbookZip(zip)).toThrow(/disagree/);
    zip.writeUInt32LE(0, directory + 16);
    expect(() => readWorkbookZip(zip)).toThrow(/CRC/);
  });

  it('rejects unsupported archive records and attributes', () => {
    for (const [pos, value] of [
      [end + 4, 1], // split ZIP
      [end + 10, 4], // extra member
      [end + 8, 2], // missing member
      [directory + 30, 1], // extra field
      [directory + 32, 1], // comment
      [directory + 38, 0x10], // directory
      [directory + 40, 0xa1ff], // symlink
    ]) {
      const zip = Buffer.from(fixture);
      zip.writeUInt16LE(value, pos);
      expect(() => readWorkbookZip(zip)).toThrow(/ZIP/);
    }
  });

  it('rejects encryption, descriptors, ZIP64 and unsupported compression', () => {
    for (const [pos, value] of [
      [6, 1],
      [6, 8],
      [4, 45],
      [8, 99],
    ]) {
      const zip = Buffer.from(fixture);
      zip.writeUInt16LE(value, pos);
      zip.writeUInt16LE(value, directory + pos + 2);
      expect(() => readWorkbookZip(zip)).toThrow(/unsupported/);
    }
  });

  it('rejects truncated files, prefixes, appendages and undeclared compressed tails', () => {
    const padding = Buffer.from('!');
    for (const zip of [
      fixture.subarray(0, 4),
      fixture.subarray(0, -1),
      Buffer.concat([padding, fixture]),
      Buffer.concat([fixture, padding]),
    ]) {
      expect(() => readWorkbookZip(zip)).toThrow(/ZIP/);
    }
    // Add a byte *inside* the declared DEFLATE payload. Update every offset
    // and compressed length so the only discrepancy is stream consumption.
    const zip = Buffer.from(fixture);
    zip.writeUInt32LE(directory + 1, end + 16);
    const size = zip.readUInt32LE(sourceHeader + 18) + 1;
    zip.writeUInt32LE(size, sourceHeader + 18);
    zip.writeUInt32LE(size, sourceRecord + 20);
    const trailing = Buffer.concat([zip.subarray(0, directory), padding, zip.subarray(directory)]);
    expect(() => readWorkbookZip(trailing)).toThrow(/trailing compressed data/);
  });

  it('enforces per-member and overall limits before inflation', () => {
    const empty = Buffer.alloc(0);
    expect(() => writeWorkbookZip(Buffer.alloc(65537), empty, empty)).toThrow(/manifest/);
    expect(() => writeWorkbookZip(empty, Buffer.alloc(MAX_PREVIEW_BYTES + 1), empty)).toThrow(
      /document/
    );
    expect(() => writeWorkbookZip(empty, empty, Buffer.alloc(MAX_SOURCE_BYTES + 1))).toThrow(
      /workbook/
    );
    expect(() => readWorkbookZip(Buffer.alloc(MAX_ARCHIVE_BYTES + 1))).toThrow(/exceeds/);
    const zip = Buffer.from(fixture);
    zip.writeUInt32LE(MAX_SOURCE_BYTES + 1, sourceHeader + 22);
    zip.writeUInt32LE(MAX_SOURCE_BYTES + 1, sourceRecord + 24);
    expect(() => readWorkbookZip(zip)).toThrow(/exceeds/);
  });

  it('bounds actual inflation even if both headers understate the size', () => {
    const zip = writeWorkbookZip(Buffer.alloc(0), Buffer.alloc(0), Buffer.alloc(1024 * 1024));
    const record = zip.length - 22 - 46 - 'assets/data/workbook.mtsw'.length;
    const header = zip.readUInt32LE(record + 42);
    zip.writeUInt32LE(32, record + 24);
    zip.writeUInt32LE(32, header + 22);
    expect(() => readWorkbookZip(zip)).toThrow(/larger than 32/);
  });
});
