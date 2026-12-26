import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dispatch } from '../src/cli.js';

let dir: string;
const saved = process.env.LEAN_SYSROOT;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'mtsw-lean-'));
  process.env.LEAN_SYSROOT = join(dir, 'missing-toolchain');
});
afterAll(() => {
  if (saved === undefined) delete process.env.LEAN_SYSROOT;
  else process.env.LEAN_SYSROOT = saved;
  rmSync(dir, { recursive: true, force: true });
});
function fixture(cells: string): string {
  const file = join(dir, 'preview.mtsw');
  writeFileSync(file, 'cells:\n' + cells);
  return file;
}
const valid = `  - equation: "(nonce+1)^2 = nonce^2+2*nonce+1"
    id: binomial
    output: "sorry"
  - test: "nonce/nonce == 1"
    id: ratio
    leanWitness: {nonce: "1"}
`;
const ignored = `  - code: "unknownFunction()"
    id: first
    depends_on: [second]
  - code: "1/0"
    id: second
    depends_on: [first]
  - markdown: "#eval IO.println 123"
    id: comment
`;

describe('mtsw Lean preview', () => {
  it('never runs the workbook, even without --no-run or an installed toolchain', async () => {
    const file = fixture(valid + ignored);
    const plain = await dispatch(['export', '--format', 'lean', file]);
    expect(plain.exitCode).toBe(0);
    expect(plain.stdout).toContain('theorem cert0 (x0 : Rat)');
    expect(plain.stdout).toContain('theorem cert1 (x0 : Rat) (h0 : x0 ≠ (0 : Rat))');
    expect(plain.stdout).not.toMatch(/#eval|nonce|sorry|binomial|ratio|Proved/);
    expect(plain.stderr).toContain('unchecked');
    for (const flags of [['--format', 'lean', '--no-run'], ['--format=lean'], ['-f', 'lean']]) {
      expect((await dispatch(['export', file, ...flags])).stdout).toBe(plain.stdout);
    }
    expect(
      (await dispatch(['export', '--format', 'html', '--format', 'lean', file])).exitCode
    ).toBe(1);
    expect((await dispatch(['--help'])).stdout).toContain('mtsw prove');
  });
  it('exposes generated status and hypotheses, and writes only requested output', async () => {
    const file = fixture(valid);
    const before = readFileSync(file, 'utf8');
    const out = join(dir, 'result.lean');
    const args = ['export', file, '--format', 'lean', '--json'];
    const data = JSON.parse((await dispatch(args)).stdout).data;
    expect(data.status).toBe('generated');
    expect(data.cells[1].hypotheses).toEqual(['x0 ≠ (0 : Rat)']);
    expect(data.cells[0].variables).toEqual([{ lean: 'x0', name: 'nonce' }]);
    const result = JSON.parse((await dispatch([...args, '-o', out])).stdout);
    expect(result.data.path).toBe(out);
    expect(readFileSync(out, 'utf8')).toBe(data.source);
    expect(readFileSync(file, 'utf8')).toBe(before);
  });
  it('reports skipped assertions and fails closed on unsupported claims', async () => {
    const unsupported = `  - equation: "x / x = 1"
    id: missingWitness
  - test: "x == x; #eval 1"
    id: injection
  - test: "f(x) == x"
    id: call
  - test: "x == x"
    id: dependent
    depends_on: [call]
`;
    const file = fixture(valid + unsupported);
    const report = JSON.parse(
      (await dispatch(['export', file, '--format', 'lean', '--json'])).stdout
    );
    expect(report.data.unsupported).toHaveLength(4);
    expect(report.data.source).not.toContain('#eval');
    const refused = await dispatch(['prove', file]);
    expect(refused.exitCode).toBe(1);
    expect(refused.stderr).toContain('missingWitness');
    const out = join(dir, 'absent.lean');
    expect(
      (await dispatch(['export', fixture(unsupported), '--format', 'lean', '-o', out])).exitCode
    ).toBe(1);
    expect(existsSync(out)).toBe(false);
  });
  it('returns installation guidance without invoking a PATH proxy or asserting success', async () => {
    const file = fixture(valid);
    const r = await dispatch(['prove', file, '--json']);
    expect(r.exitCode).toBe(1);
    const env = JSON.parse(r.stdout);
    expect(env.command).toBe('prove');
    expect(env.ok).toBe(false);
    expect(env.problems.join(' ')).toMatch(/Install leanprover\/lean4:v.*LEAN_SYSROOT/);
    expect(r.stdout).not.toContain('Proved');
    expect((await dispatch(['prove', file, '--no-run'])).exitCode).toBe(1);
  });
});
