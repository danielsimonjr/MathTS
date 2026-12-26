import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from '@danielsimonjr/mathts-functions';
import { toLeanIdeal } from '../src/write/ideal.js';
import { toLeanInequality } from '../src/write/inequality.js';
import { integerCertificate, toLeanIntegerStatement } from '../src/write/integer.js';
import { toLeanExpression } from '../src/write/structured.js';

describe('certificate reconstruction', () => {
  it('stores the inverse of the Hermite row transformation after a JSON round trip', () => {
    const cert = integerCertificate(
      'HermiteDecomposition',
      [
        [
          [1, -3],
          [0, 1],
        ],
      ],
      {
        U: [
          [1, 3],
          [0, 1],
        ],
        R: [
          [1, 0],
          [0, 1],
        ],
      }
    );
    expect(toLeanIntegerStatement(JSON.parse(JSON.stringify(cert)))).toBe(
      ': MathTS.Cert.IntegerMatrix.hermite [[1,-3],[0,1]] [[1,3],[0,1]] [[1,0],[0,1]] [[1,-3],[0,1]] = true'
    );
    expect(() =>
      toLeanIntegerStatement({ ...cert, call: { ...cert.call, fn: 'Hermite' } })
    ).toThrow('Unsupported integer function');
    expect(() => toLeanIntegerStatement({ ...cert, data: {} })).toThrow(
      'Unexpected integer certificate fields'
    );
  });

  it('normalizes parentheses around both a relation and its operands within a bounded budget', () => {
    const wrapped = toLeanExpression(parse('((x) < (1/y))'), { type: 'Rat', decimals: 'exact' });
    expect(wrapped).toEqual(toLeanExpression(parse('x < 1/y'), { type: 'Rat', decimals: 'exact' }));
    expect(wrapped.nonzero).toEqual(['x1']);
    let nested: unknown = parse('x');
    for (let i = 0; i < 2049; i++) nested = { type: 'ParenthesisNode', content: nested };
    expect(() => toLeanExpression(nested, { type: 'Rat', decimals: 'exact' })).toThrow(
      'Expression too large'
    );
  });

  it('requires the existential counterexample to satisfy both denominator guards', () => {
    const claim = {
      version: 1,
      kind: 'inequality',
      call: { fn: 'ForAll', args: [['x', 'y'], '1/x + 1/y > 0'], result: false },
      data: {},
      witness: { x: '-1/2', y: '1' },
    };
    const proof = toLeanInequality(claim);
    expect(proof?.statement).toContain('x0 ≠ 0 ∧ x1 ≠ 0 ∧');
    expect(proof?.solution).toContain('((-1 : Rat) / 2)');
    expect(() => toLeanInequality({ ...claim, witness: { x: '-1/2', y: '0' } })).toThrow();
  });

  it('reconstructs both supplied Bézout coefficients in addition to divisibility', () => {
    const result = toLeanIdeal({
      version: 1,
      kind: 'polynomial-ideal',
      witness: {},
      call: {
        fn: 'PolynomialExtendedGCD',
        args: ['x^2-1', 'x^2-2*x+1', 'x'],
        result: ['x-1', ['1/2', '-1/2']],
      },
    });
    expect(result.identities).toBe(3);
    expect(result.claim).toBe('gcd over Q');
    expect(result.statement).toContain('≠ 0');
  });
});

const batchModule = () =>
  import(new URL('../scripts/check-certificates.mjs', import.meta.url).href);
function division(result: string, x: string) {
  return {
    version: 1,
    kind: 'polynomial-identity',
    call: { fn: 'apart', args: ['x/x', 'x'], result },
    witness: { x },
  };
}

describe('polynomial batch verification', () => {
  it('separates positive theorems from counterexamples and tests every guard at a closed point', async () => {
    const { prepareCorpus, checkCorpus } = await batchModule();
    const valid = division('1', '3');
    const wrong = division('2', '3');
    const unresolved = division('2', '0');
    expect(() => prepareCorpus([], [wrong])).toThrow('Invalid polynomial corpus');
    expect(() => prepareCorpus([valid], [])).toThrow('Invalid polynomial corpus');
    expect(() => prepareCorpus([valid, unresolved], [wrong])).toThrow(
      'Unresolved guards at index 1'
    );
    expect(() => prepareCorpus([valid], [unresolved])).toThrow('Corruption has unresolved guards');
    const { items, emit } = prepareCorpus([valid], [wrong]);
    expect(items).toHaveLength(2);
    expect(items[0].name).toBe('cert0');
    expect(items[1].name).toBe('cert1');
    expect(items[0].statement).toContain('(h0 : x0 ≠ (0 : Rat))');
    expect(items[1].statement).toContain('let x0 : Rat := 2; x0 ≠ 0 ∧ ¬ (');
    expect(items.map(emit)).toEqual(['by grind', 'by decide +kernel']);
    const root = process.env.LEAN_SYSROOT;
    try {
      delete process.env.LEAN_SYSROOT;
      expect(() => checkCorpus([valid], [wrong])).toThrow('Install leanprover/lean4');
    } finally {
      if (root !== undefined) process.env.LEAN_SYSROOT = root;
    }
  });
  it('does not classify a failed proof as false after sampling a removable singularity', async () => {
    const { checkBatch } = await batchModule();
    const [result] = checkBatch([division('1', '1')], () => 'not proved');
    expect(result).toEqual({ index: 0, status: 'not proved', search: 'no counterexample found' });
  });
  it('reports unsupported entries and unresolved hypotheses in input order with a failing CLI status', async () => {
    const { runCLI } = await batchModule();
    const dir = mkdtempSync(join(tmpdir(), 'lean-batch-'));
    try {
      const file = join(dir, 'certs.json');
      writeFileSync(file, JSON.stringify([{}, division('1', '0')]));
      const lines: string[] = [];
      expect(runCLI(file, (line: string) => lines.push(line))).toBe(1);
      expect(lines.map((line) => JSON.parse(line))).toEqual([
        [
          { index: 0, status: 'unsupported' },
          { index: 1, status: 'unresolved hypotheses' },
        ],
      ]);
      writeFileSync(file, ' '.repeat(4_000_001));
      expect(() => runCLI(file)).toThrow('Certificate input too large');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
