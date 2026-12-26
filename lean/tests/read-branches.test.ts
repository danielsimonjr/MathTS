import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Fraction } from '@danielsimonjr/mathts-core';
import {
  parseLeanExtraction,
  translateLeanDefinitions,
  type LeanApplication,
  type LeanExpression,
} from '../src/read/index.js';
// Import only a static fixture reviewed before testing. Never execute generated strings.
import * as compiled from './fixtures/branches.js';

const fixture = (file: string) =>
  readFileSync(new URL('./fixtures/' + file, import.meta.url), 'utf8');
const json = fixture('lean-branches.json');
const provenance = {
  repository: 'https://github.com/danielsimonjr/MathTS',
  commit: 'working tree',
  license: 'MIT',
};
const translation = translateLeanDefinitions(json, provenance);
const values: { name: string; args: string[]; value: string }[] = JSON.parse(
  fixture('lean-translation-values.json')
);
const rows = values.filter(({ name }) => translation.exports.has(name));

function fraction(text: string) {
  const [n, d] = text.split('/');
  return new Fraction(BigInt(n), BigInt(d));
}

function run(key: keyof typeof compiled, [x, y, z]: string[]) {
  if (key === 'translated0') return compiled[key](BigInt(x), BigInt(y), BigInt(z));
  if (key === 'translated6') return compiled[key](fraction(x), fraction(y), BigInt(z));
  if (key === 'translated7') return compiled[key](fraction(x), BigInt(y));
  return compiled[key](BigInt(x), BigInt(y));
}

// Select one real equation by name and mutate exactly the requested application.
function edit(name: string, operation: string, update: (e: LeanApplication) => void) {
  const input = parseLeanExtraction(json);
  const d = input.declarations.find((row) => row.name === 'LeanTranslation.' + name)!;
  const apps: LeanApplication[] = [];
  function visit(e: LeanExpression) {
    if (e.tag === 'forall') {
      visit(e.domain);
      visit(e.body);
    }
    if (e.tag === 'app') {
      if (e.name === operation) apps.push(e);
      e.args.forEach(visit);
    }
  }
  d.equations!.forEach(visit);
  update(apps.at(-1)!);
  return () =>
    translateLeanDefinitions(JSON.stringify({ ...input, declarations: [d] }), provenance);
}

describe('Lean comparisons, branches and primitive recursion', () => {
  it('regenerates every checked function and compares each result to the isolated Lean run', () => {
    expect(translation.source).toBe(fixture('branches.ts'));
    expect(rows).toHaveLength(255);
    expect(new Set(rows.map((r) => r.name))).toEqual(new Set(translation.exports.keys()));
    expect(new Set(translation.exports.values())).toEqual(new Set(Object.keys(compiled)));
    for (const { name, args, value } of rows) {
      const actual = run(translation.exports.get(name) as keyof typeof compiled, args);
      const text =
        actual instanceof Fraction
          ? String(actual.numerator) + '/' + actual.denominator
          : String(actual);
      expect([name, args, text]).toEqual([name, args, value]);
    }
  });

  it('preserves strict, non-strict, and nonzero preconditions', () => {
    expect(compiled.translated0(0n, 5n, 9n)).toBe(5n);
    expect(() => compiled.translated0(5n, 4n, 9n)).toThrow('Lean hypothesis');
    expect(() => compiled.translated3(-2n, -2n)).toThrow('Lean hypothesis');
    expect(() => compiled.translated4(1n, 0n)).toThrow('Lean hypothesis');
    expect(() => compiled.translated10(2n, 1n)).toThrow('Lean hypothesis');
    expect(() => compiled.translated1(-1n, 0n)).toThrow('Expected Nat');
    expect(() => compiled.translated2(1n, JSON.parse('0'))).toThrow('Expected bigint');
  });

  it('evaluates only the selected branch', () => {
    class DivisionProbe extends Fraction {
      override divide(): never {
        throw new Error('division reached');
      }
    }
    const x = new DivisionProbe(7n);
    const y = new Fraction(3n);
    expect(compiled.translated6(x, y, 0n)).toBe(x);
    expect(() => compiled.translated6(x, y, 1n)).toThrow('division reached');
    expect(() => compiled.translated6(x, y, -1n)).toThrow('Expected Nat');
  });

  it('uses exact rational recurrence, validates the index and preserves the fixed parameter', () => {
    expect(compiled.translated7(new Fraction(2n, 3n), 5n)).toEqual(new Fraction(211n, 81n));
    expect(compiled.translated7(new Fraction(1n), 10000n)).toEqual(new Fraction(10000n));
    expect(() => compiled.translated7(new Fraction(1n), -1n)).toThrow('Expected Nat');
    expect(() => compiled.translated7(JSON.parse('1'), 1n)).toThrow('Expected Fraction');
    expect(
      edit('qInt', 'LeanTranslation.qInt', (e) => {
        e.args[0] = e.args[1];
      })
    ).toThrow('keep the Rat parameter');
    expect(
      edit('qInt', 'LeanTranslation.qInt', (e) => {
        e.args[1] = e.args[0];
      })
    ).toThrow('predecessor');
  });

  it('rejects mismatched guards, decisions and branch types before emitting source', () => {
    expect(
      edit('clampI', 'LE.le', (e) => {
        [e.args[2], e.args[3]] = [e.args[3], e.args[2]];
      })
    ).toThrow('guard mismatch');
    expect(
      edit('clampI', 'Int.decLt', (e) => {
        e.args.reverse();
      })
    ).toThrow('comparison decision');
    expect(
      edit('mismatch', 'Int.instDecidableEq', (e) => {
        e.name = 'Untrusted.decide';
      })
    ).toThrow('comparison decision');
    expect(
      edit('natDistance', 'LE.le', (e) => {
        e.args[1] = { tag: 'const', name: 'customOrder' };
      })
    ).toThrow('Nat comparison');
    expect(
      edit('guardedDiv', 'Ne', (e) => {
        e.argumentTypes[1] = 'Nat';
      })
    ).toThrow('comparison operand type');
    expect(
      edit('piecewise', 'ite', (e) => {
        e.argumentTypes[4] = 'Int';
      })
    ).toThrow('ill-typed conditional');
    expect(
      edit('piecewise', 'ite', (e) => {
        e.args[4] = { tag: 'const', name: 'Injected.body' };
      })
    ).toThrow('Injected.body');
    expect(
      edit('natSafe', 'ite', (e) => {
        e.name = 'dite';
      })
    ).toThrow('dite');
  });
});
