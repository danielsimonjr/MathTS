import { Fraction } from '@danielsimonjr/mathts-core';
import { property0 } from './fixtures/properties.js';
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseLeanExtraction, translateLeanDefinitions } from '../src/read/index.js';
// Only static, reviewable code is imported. Never run a string emitted during testing.
import * as generated from './fixtures/translated.js';
const fixture = (file: string) =>
  readFileSync(new URL('./fixtures/' + file, import.meta.url), 'utf8');
const all = parseLeanExtraction(fixture('lean-translation.json'));
const json = JSON.stringify({
  ...all,
  declarations: all.declarations.filter((d) => d.kind === 'def'),
});
const theorems = JSON.stringify({
  ...all,
  declarations: all.declarations.filter((d) => d.kind === 'theorem'),
});
const provenance = {
  repository: 'https://github.com/danielsimonjr/MathTS',
  commit: 'working tree',
  license: 'MIT',
};
const translation = translateLeanDefinitions(json, provenance);
const values: { name: string; args: [string, string?]; value: string }[] = JSON.parse(
  fixture('lean-translation-values.json')
);

const rows = values.filter((r) => translation.exports.has(r.name));
function fraction(s: string) {
  const [a, b] = s.split('/');
  return new Fraction(BigInt(a), BigInt(b));
}
describe('Lean scalar definitions', () => {
  it('reproduces the statically compiled translation and covers every generated function', () => {
    expect(translation.source).toBe(fixture('translated.ts'));
    expect(new Set(rows.map((r) => r.name))).toEqual(new Set(translation.exports.keys()));
    expect(new Set(translation.exports.values())).toEqual(new Set(Object.keys(generated)));
    expect(rows).toHaveLength(161);
  });
  for (const {
    name,
    args: [x, y],
    value,
  } of rows) {
    it(name + ' ' + x + ' ' + y, () => {
      const key = translation.exports.get(name) as keyof typeof generated;
      if (key === 'translated13') {
        expect(y).toBeUndefined();
        expect(String(generated[key](BigInt(x)))).toBe(value);
        return;
      }
      if (y === undefined) throw new Error('Missing second input');
      if (key === 'translated8' || key === 'translated9') {
        const f = generated[key](fraction(x), fraction(y));
        expect(f.numerator + '/' + String(f.denominator)).toBe(value);
        return;
      }
      const actual =
        key === 'translated6'
          ? generated[key](x === 'true', y === 'true')
          : generated[key](BigInt(x), BigInt(y));
      expect(String(actual)).toBe(value);
    });
  }
  it('checks types, Nat domain and proof assumptions', () => {
    expect(() => generated.translated0(-1n, 0n)).toThrow('Expected Nat');
    expect(() => generated.translated0(1n, -1n)).toThrow('Expected Nat');
    expect(() => generated.translated7(3n, 3n)).toThrow('Lean hypothesis');
    expect(() => generated.translated7(3n, 1n)).toThrow('Lean hypothesis');
    expect(() => generated.translated3(JSON.parse('1'), 2n)).toThrow('Expected bigint');
    expect(() => generated.translated6(JSON.parse('1'), false)).toThrow('Expected boolean');
  });
  it('keeps the Lean zero divisor convention local to Rat and guards finite domains', () => {
    const zero = new Fraction(0n),
      one = new Fraction(1n);
    expect(() => one.divide(zero)).toThrow();
    expect(generated.translated8(one, zero).numerator).toBe(0n);
    expect(() => generated.translated8(JSON.parse('1'), zero)).toThrow('Expected Fraction');
    expect(() => generated.translated10(-1n, 0n)).toThrow('Expected Fin');
    expect(() => generated.translated11(0n, 7n)).toThrow('Expected Fin');
    expect(() => generated.translated12(9007199254740997n, 1n)).toThrow('Expected Fin');
    expect(() => generated.translated13(-1n)).toThrow('Expected Nat');
    expect(generated.translated13(100000n)).toBe(5000050000n);
  });
  it('rejects different arithmetic instances, finite bounds and recursive arguments', () => {
    for (const [old, change] of [
      ['Rat.instDiv', 'Untrusted.div'],
      ['Fin.instMul', 'Fin.instAdd'],
      ['Nat.succ', 'Nat.pred'],
      ['instOfNatNat', 'Untrusted.nat'],
      ['"resultType":"Fin 7"', '"resultType":"Fin 8"'],
    ]) {
      const modified = json.replaceAll(old, change);
      expect(modified).not.toBe(json);
      expect(() => translateLeanDefinitions(modified, provenance)).toThrow();
    }
    const bad = parseLeanExtraction(json);
    const step = bad.declarations.at(-1)?.equations?.[1];
    if (step?.tag !== 'forall' || step.body.tag !== 'app')
      throw new Error('expected successor equation');
    const [_, lhs, sum] = step.body.args;
    if (lhs.tag !== 'app' || sum.tag !== 'app') throw new Error('expected recursive sum');
    sum.args[4] = lhs;
    expect(() => translateLeanDefinitions(JSON.stringify(bad), provenance)).toThrow('predecessor');
  });
  it('keeps malicious provenance, docs and identifiers out of executable text', () => {
    const input = parseLeanExtraction(json);
    const injection = '*/\nthrow Error("boom")\r\u2028\u2029';
    input.declarations[0].doc = '*/\nexport const docInjection=true';
    const raw = JSON.stringify(input)
      .replaceAll('LeanTranslation.natSub', JSON.stringify(injection).slice(1, -1))
      .replaceAll('"x"', '"class"')
      .replaceAll('"y"', '"class"');
    const result = translateLeanDefinitions(raw, {
      repository: injection,
      commit: injection,
      license: injection,
    });
    expect(result.exports.get(injection)).toBe('translated0');
    expect(result.source).not.toContain('*/');
    expect(result.source).not.toMatch(/[\r\u2028\u2029]|docInjection/);
    const code = (s: string) =>
      s
        .split('\n')
        .filter((line) => !line.startsWith('//'))
        .join('\n');
    expect(code(result.source)).toBe(code(translation.source));
  });
  it('rejects unknown operations and inconsistent equations', () => {
    const raw = JSON.stringify(parseLeanExtraction(json));
    for (const [name, sub, error] of [
      ['HSub.hSub', 'User.hSub', 'User.hSub'],
      ['instSubNat', 'UnknownSub', 'nonstandard instance'],
      ['"computable"', '"partial"', 'unexpected equations'],
      ['"unchecked"', '"unverified"', 'computable equation'],
      ['"value":"2"', '"value":"2n;throw"', 'literal'],
      ['"id":32},{"tag":"var","id":33', '"id":31},{"tag":"var","id":33', 'equation head'],
    ]) {
      const modified = raw.replaceAll(name, sub);
      expect(modified).not.toBe(raw);
      expect(() => translateLeanDefinitions(modified, provenance)).toThrow(error);
    }
  });
});

describe('Nat theorem tests', () => {
  it('checks only inputs satisfying the hypothesis and reproduces Lean counts', () => {
    const tests = translateLeanDefinitions(theorems, provenance, 'tests');
    expect(tests.source).toBe(fixture('properties.ts'));
    const [row] = values.filter((r) => tests.exports.has(r.name));
    expect(tests.exports.get(row.name)).toBe('property0');
    expect(row.args).toEqual(['3046', '128']);
    const { checked, discarded } = property0();
    expect(checked + '/' + discarded).toBe(row.value);
    expect(checked + discarded).toBe(128);
    expect(checked).toBeGreaterThan(0);
    expect(discarded).toBeGreaterThan(0);
  });
  it('keeps theorem tests separate from definitions and refuses unsupported statements', () => {
    expect(() => translateLeanDefinitions(theorems, provenance)).toThrow('computable equation');
    expect(() => translateLeanDefinitions(json, provenance, 'tests')).toThrow('expected a theorem');
    expect(() =>
      translateLeanDefinitions(theorems.replace('LT.lt', 'LE.le'), provenance, 'tests')
    ).toThrow('Nat comparison');
    expect(() =>
      translateLeanDefinitions(theorems.replace('"Eq"', '"Exists"'), provenance, 'tests')
    ).toThrow('expected equality');
  });
});
