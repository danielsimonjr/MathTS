import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  parseLeanExtraction,
  type LeanDeclaration,
  type LeanExpression,
} from '../src/read/index.js';

const fixture = (file: string) =>
  readFileSync(new URL('./fixtures/' + file + '.json', import.meta.url), 'utf8');
const sample = parseLeanExtraction(fixture('lean-core'));
const decl = sample.declarations.find((d) => d.name === 'LeanFixture.guarded')!;
function encode(change: Partial<LeanDeclaration>, version = 1): string {
  return JSON.stringify({
    schemaVersion: version,
    leanVersion: '4.33.1',
    declarations: [{ ...decl, ...change }],
  });
}
const nat: LeanExpression = { tag: 'const', name: 'Nat' };
const ref: LeanExpression = { tag: 'var', id: 51 };
function bind(body: LeanExpression, domain: LeanExpression = nat): LeanExpression {
  return { tag: 'forall', name: 'x', id: 51, implicit: false, hypothesis: false, domain, body };
}

describe('Lean extraction schema', () => {
  it('keeps typed operations, metadata and equation availability from compiled modules', () => {
    expect(sample.schemaVersion).toBe(1);
    expect(sample.leanVersion).toBe('4.37.1');
    expect(parseLeanExtraction(encode({})).leanVersion).toBe('4.33.1');
    const byName = new Map(sample.declarations.map((d) => [d.name, d]));
    for (const [name, type] of [
      ['natSub', 'Nat'],
      ['ratSub', 'Rat'],
    ]) {
      const eq = byName.get('LeanFixture.' + name)!.equations![0];
      if (eq.tag !== 'forall' || eq.body.tag !== 'forall' || eq.body.body.tag !== 'app')
        throw Error('expected equation');
      const sub = eq.body.body.args.at(-1)!;
      if (sub.tag !== 'app') throw Error('expected subtraction');
      expect(sub.name).toBe('HSub.hSub');
      expect(sub.argumentTypes.slice(-2)).toEqual([type, type]);
      expect(sub.resultType).toBe(type);
      expect(sub.implicit).toEqual([true, true, true, true, false, false]);
      expect(Object.getPrototypeOf(sub)).toBeNull();
    }
    expect(byName.get('LeanFixture.opaqueValue')?.equations).toBeNull();
    expect(byName.get('LeanFixture.opaqueValue')?.equationReason).toBe('opaque');
    expect(byName.get('LeanFixture.Pair')?.fields).toHaveLength(2);
    expect(byName.get('LeanFixture.Direction')?.constructors).toHaveLength(2);
  });
  it('requires an explicit inspection override and never upgrades an axiom to a proof', () => {
    const bad = fixture('lean-unproved');
    expect(() => parseLeanExtraction(bad)).toThrow(/axiom/);
    expect(
      parseLeanExtraction(bad.replace('unproved', 'unchecked'), { inspect: true }).declarations[0]
        .status
    ).toBe('unproved');
    const other = encode({ axioms: ['Project.unsound'] });
    expect(() => parseLeanExtraction(other)).toThrow(/axiom/);
    expect(parseLeanExtraction(other, { inspect: true }).declarations[0].status).toBe('unverified');
    expect(() => parseLeanExtraction(encode({}).replace('"unchecked"', '"verified"'))).toThrow();
  });
  it('checks scope across binder domains, bodies, sibling terms and separate equations', () => {
    expect(parseLeanExtraction(encode({ type: bind(ref) })).declarations).toHaveLength(1);
    for (const type of [bind(ref, ref), ref, bind(bind(ref))]) {
      expect(() => parseLeanExtraction(encode({ type }))).toThrow(/scope|duplicate/);
    }
    expect(() =>
      parseLeanExtraction(encode({ type: bind(ref), equations: [ref], equationReason: null }))
    ).toThrow(/scope/);
    expect(() =>
      parseLeanExtraction(encode({ type: bind(ref), equations: [bind(ref)], equationReason: null }))
    ).toThrow(/duplicate/);
    expect(() =>
      parseLeanExtraction(
        encode({
          type: {
            tag: 'app',
            name: 'f',
            args: [bind(ref), ref],
            implicit: [true, false],
            argumentTypes: ['Nat', 'Nat'],
            resultType: 'Nat',
          },
        })
      )
    ).toThrow(/scope/);
  });
  it('rejects inconsistent metadata and unexpected keys', () => {
    const malformed = [
      encode({}, 2),
      encode({ position: { line: -1, column: 0 } }),
      encode({ computability: 'partial', equations: [nat], equationReason: null }),
      encode({ equationReason: null }),
      encode({ type: { tag: 'nat', value: '1e3' } }),
      encode({
        type: {
          tag: 'app',
          name: 'f',
          args: [nat],
          implicit: [],
          argumentTypes: ['Type'],
          resultType: 'Nat',
        },
      }),
      encode({}).replace('{', '{"__proto__":{},'),
      encode({}).replace('"forall"', '"unknown"'),
      JSON.stringify({ ...sample, declarations: [decl, decl] }),
    ];
    for (const json of malformed) expect(() => parseLeanExtraction(json)).toThrow();
  });
  it('bounds bytes and depth, including hidden arguments', () => {
    expect(() => parseLeanExtraction('é'.repeat(1024 * 1024 + 1))).toThrow(RangeError);
    let type: LeanExpression = nat;
    for (let i = 0; i < 66; i++)
      type = {
        tag: 'app',
        name: 'f',
        args: [type],
        argumentTypes: ['Type'],
        implicit: [true],
        resultType: 'Nat',
      };
    expect(() => parseLeanExtraction(encode({ type }))).toThrow(RangeError);
  });
});
