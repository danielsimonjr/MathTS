import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseLeanExtraction, translateLeanDefinitions } from '../src/read/index.js';
// Only static, reviewable code is imported. Never run a string emitted during testing.
import * as generated from './fixtures/translated.js';
const fixture = (file: string) =>
  readFileSync(new URL('./fixtures/' + file, import.meta.url), 'utf8');
const json = fixture('lean-translation.json');
const provenance = {
  repository: 'https://github.com/danielsimonjr/MathTS',
  commit: 'working tree',
  license: 'MIT',
};
const translation = translateLeanDefinitions(json, provenance);
const rows: { name: string; args: [string, string]; value: string }[] = JSON.parse(
  fixture('lean-translation-values.json')
);

describe('Lean scalar definitions', () => {
  it('reproduces the statically compiled translation and covers every generated function', () => {
    expect(translation.source).toBe(fixture('translated.ts'));
    expect(new Set(rows.map((r) => r.name))).toEqual(new Set(translation.exports.keys()));
    expect(new Set(translation.exports.values())).toEqual(new Set(Object.keys(generated)));
    expect(rows).toHaveLength(44);
  });
  for (const {
    name,
    args: [x, y],
    value,
  } of rows) {
    it(name + ' ' + x + ' ' + y, () => {
      const key = translation.exports.get(name) as keyof typeof generated;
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
    expect(() => generated.translated3(1 as unknown as bigint, 2n)).toThrow('Expected bigint');
    expect(() => generated.translated6(1 as unknown as boolean, false)).toThrow('Expected boolean');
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
