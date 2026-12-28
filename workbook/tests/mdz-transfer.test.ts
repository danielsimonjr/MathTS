import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import fs, {
  existsSync,
  lstatSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
  truncateSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dispatch } from '../src/cli.js';
import { WorkbookExecutor } from '../src/execution/executor.js';
import { Session } from '../src/execution/session.js';

const source = Buffer.from(
  '\uFEFF# Keep this comment\r\nversion: "1.0"\r\nmetadata: {title: "Δ"}\r\ncells:\r\n' +
    '  - {id: _n, code: "unknownFunction()", output: 2}\r\n' +
    '  - {id: check, test: "_n == 2", depends_on: [_n], output: true}\r\n'
);
const sourceSha256 = createHash('sha256').update(source).digest('hex');
let dir: string;
let input: string;
let archive: string;
let recovered: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'mtsw-transfer-'));
  input = join(dir, 'author file.mtsw');
  archive = join(dir, 'share.mdz');
  recovered = join(dir, 'recovered.mtsw');
  writeFileSync(input, source);
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('MDZ workbook transfer', () => {
  it('advertises both static commands and the export alias', async () => {
    const help = (await dispatch(['--help'])).stdout;
    for (const verb of ['pack', 'extract', 'export <file> --format mdz']) {
      expect(help).toContain('mtsw ' + verb);
    }
    const { data } = JSON.parse((await dispatch(['capabilities', '--json'])).stdout);
    expect(data.commands).toContain('pack');
    expect(data.commands).toContain('extract');
    expect(data.features.mdzTransfer).toBe(true);
  });

  it('archives and restores the exact bytes without executing or printing the workbook', async () => {
    const run = vi.spyOn(WorkbookExecutor.prototype, 'runReport');
    try {
      for (const args of [
        ['pack'],
        ['export', '--format', 'mdz'],
        ['export', '--format=mdz', '--no-run'],
        ['export', '-f', 'mdz'],
      ]) {
        const packed = join(dir, args.join('-') + '.mdz');
        const output = packed + '.mtsw';
        for (const [argv, path] of [
          [[...args, input, '-o', packed], packed],
          [['extract', '--output', output, packed], output],
        ] as const) {
          const result = await dispatch([...argv, '--json']);
          expect(result.exitCode).toBe(0);
          expect(result.stderr).toBe('');
          const envelope = JSON.parse(result.stdout);
          expect(envelope.command).toBe(argv[0]);
          expect(envelope.ok).toBe(true);
          expect(envelope.data).toEqual({ path, bytes: statSync(path).size, sourceSha256 });
          expect(envelope.problems).toEqual([]);
        }
        expect(readFileSync(output)).toEqual(source);
        expect(readFileSync(input)).toEqual(source);
      }
      expect(run).not.toHaveBeenCalled();
    } finally {
      run.mockRestore();
    }
  });

  it('consumes output names beginning with -f before scanning export formats', async () => {
    const relative = mkdtempSync('-final-');
    try {
      for (const flag of ['-o', '--output']) {
        const name = join(relative, flag + '.html');
        const result = await dispatch(['export', input, flag, name, '--no-run']);
        expect(result.exitCode).toBe(0);
        expect(readFileSync(name, 'utf8')).toMatch(/<html/i);
      }
    } finally {
      rmSync(relative, { recursive: true, force: true });
    }
  });

  it('rejects ambiguous arguments, execution flags, implicit paths and wrong extensions', async () => {
    for (const args of [
      ['pack', input],
      ['pack', input, '-o'],
      ['pack', input, '-o', archive, '--output', archive],
      ['pack', input, '-o', archive, input],
      ['pack', input, '-o', archive, '--force'],
      ['pack', input, '-o', archive, '--run'],
      ['pack', input, '-o', recovered],
      ['extract', input, '-o', archive],
      ['export', input, '--format', 'mdz'],
      ['export', input, '-o', '--format', 'mdz'],
      ['export', input, '--format'],
      ['export', input, '--format=html', '-f', 'mdz', '-o', archive],
      ['export', input, '--format=mdz', '--format', 'json', '-o', archive],
      ['export', input, '--format=mdz', '--fragment', '-o', archive],
    ]) {
      const result = await dispatch([...args, '--json']);
      expect(result.exitCode).toBe(1);
      expect(result.stderr).toBe('');
      const envelope = JSON.parse(result.stdout);
      expect(envelope.ok).toBe(false);
      expect(envelope.command).toBe(args[0]);
      expect(envelope.problems.length).toBeGreaterThan(0);
    }
    expect(readdirSync(dir)).toEqual(['author file.mtsw']);
  });

  it('refuses invalid workbooks and malformed archives before creating any output', async () => {
    writeFileSync(input, 'version: "1.0"\ncells: [{id: loop, code: 1, depends_on: [loop]}]');
    expect((await dispatch(['pack', input, '-o', archive])).exitCode).toBe(1);
    expect(existsSync(archive)).toBe(false);
    writeFileSync(archive, source);
    expect((await dispatch(['extract', archive, '-o', recovered])).exitCode).toBe(1);
    expect(existsSync(recovered)).toBe(false);
  });

  it('enforces file limits before loading untrusted data', async () => {
    truncateSync(input, 8 * 1024 * 1024 + 1);
    expect((await dispatch(['pack', input, '-o', archive])).stderr).toContain('byte limit');
    writeFileSync(archive, '');
    truncateSync(archive, 32 * 1024 * 1024 + 1);
    expect((await dispatch(['extract', archive, '-o', recovered])).stderr).toContain('byte limit');
    expect(existsSync(recovered)).toBe(false);
  });

  it('refuses existing files and dangling output links and cleans up staging files', async () => {
    expect((await dispatch(['pack', input, '-o', archive])).exitCode).toBe(0);
    const previous = readFileSync(archive);
    const repeat = await dispatch(['pack', input, '-o', archive]);
    expect(repeat.exitCode).toBe(1);
    expect(repeat.stderr).toMatch(/already exists/);
    expect(readFileSync(archive)).toEqual(previous);
    expect((await dispatch(['extract', archive, '-o', input])).exitCode).toBe(1);
    expect(readFileSync(input)).toEqual(source);
    if (process.platform !== 'win32') {
      const target = join(dir, 'missing');
      symlinkSync(target, recovered);
      expect((await dispatch(['extract', archive, '-o', recovered])).exitCode).toBe(1);
      expect(lstatSync(recovered).isSymbolicLink()).toBe(true);
      expect(existsSync(target)).toBe(false);
    }
    expect(readdirSync(dir).filter((name) => name.endsWith('.tmp'))).toEqual([]);
  });

  it('preserves the publication result when removing a staging link fails', async () => {
    const cleanup = vi.spyOn(fs, 'unlinkSync').mockImplementation(() => {
      throw new Error('staging link is busy');
    });
    try {
      expect((await dispatch(['pack', input, '-o', archive])).exitCode).toBe(0);
      const previous = readFileSync(archive);
      const repeat = await dispatch(['pack', input, '-o', archive]);
      expect(repeat.exitCode).toBe(1);
      expect(repeat.stderr).toMatch(/already exists/);
      expect(readFileSync(archive)).toEqual(previous);
      expect(cleanup).toHaveBeenCalledTimes(2);
    } finally {
      cleanup.mockRestore();
    }
  });

  it('keeps text exports, session saves and CLI writeback away from archive paths', async () => {
    const protectedPath = join(dir, 'existing.MDZ');
    const original = Buffer.from('keep');
    writeFileSync(protectedPath, original);
    const run = vi.spyOn(WorkbookExecutor.prototype, 'runReport');
    try {
      for (const argv of [
        ['export', input, '-o', protectedPath],
        ['export', input, '-f', 'pdf', '-o', protectedPath],
        ['run', protectedPath, '--write'],
      ]) {
        expect((await dispatch(argv)).exitCode).toBe(1);
      }
      expect(run).not.toHaveBeenCalled();
    } finally {
      run.mockRestore();
    }
    const session = new Session();
    session.open(input);
    expect(() => session.save(protectedPath)).toThrow(/already exists|EEXIST/i);
    expect(session.path).toBe(input);
    expect(readFileSync(protectedPath)).toEqual(original);
  });
});
