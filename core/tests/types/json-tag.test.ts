/**
 * The type tag of serialized values (#1800): the native packages write the key
 * `mathts`, every reader accepts `mathts` and `mathjs`, and the write key is a
 * process-wide setting that the compat package switches to `mathjs`.
 */
import { afterEach, describe, it, expect } from 'vitest';
import { BigNumber, Complex, Fraction, Unit, createRangeClass } from '../../src/index.js';
import {
  JSON_TYPE_KEY,
  LEGACY_JSON_TYPE_KEY,
  findJsonTypeKey,
  getJsonTypeKey,
  isJsonTypeKey,
  jsonTagged,
  readJsonTypeTag,
  setJsonTypeKey,
} from '../../src/internal.js';

const Range = createRangeClass({});

afterEach(() => {
  setJsonTypeKey(JSON_TYPE_KEY);
});

describe('native toJSON writes the mathts key', () => {
  const cases: [string, { toJSON(): object }, string][] = [
    ['Complex', new Complex(1, 2), '{"mathts":"Complex","re":1,"im":2}'],
    ['Fraction', new Fraction(1, 3), '{"mathts":"Fraction","n":1,"d":3}'],
    ['BigNumber', new BigNumber('2.5'), '{"mathts":"BigNumber","value":"2.5"}'],
    [
      'Unit',
      new Unit(2, 'cm'),
      '{"mathts":"Unit","value":2,"unit":"cm","fixPrefix":false,"skipSimp":true}',
    ],
    ['Range', new Range(2, 4), '{"mathts":"Range","start":2,"end":4,"step":1}'],
  ];

  for (const [name, value, json] of cases) {
    it(`${name} serializes with the type tag first, under mathts`, () => {
      expect(JSON.stringify(value)).toBe(json);
      expect(Object.keys(value.toJSON())[0]).toBe('mathts');
      expect(Object.hasOwn(value.toJSON(), 'mathjs')).toBe(false);
    });
  }
});

describe('fromJSON reads a value written under either key', () => {
  for (const key of ['mathts', 'mathjs'] as const) {
    it(`reads the ${key} envelope`, () => {
      expect(Complex.fromJSON({ [key]: 'Complex', re: 1, im: 2 }).toString()).toBe('1 + 2i');
      expect(Fraction.fromJSON({ [key]: 'Fraction', n: '1', d: '3' }).toString()).toBe('0.(3)');
      expect(BigNumber.fromJSON({ [key]: 'BigNumber', value: '2.5' }).toString()).toBe('2.5');
      const unit = { value: 5, unit: 'cm', fixPrefix: false, skipSimp: true };
      expect(
        Unit.fromJSON(
          key === 'mathts' ? { mathts: 'Unit', ...unit } : { mathjs: 'Unit', ...unit }
        ).toString()
      ).toBe('5 cm');
      const range = { start: 2, end: 4, step: 1 };
      expect(
        Range.fromJSON(
          key === 'mathts' ? { mathts: 'Range', ...range } : { mathjs: 'Range', ...range }
        ).toString()
      ).toBe('2:4');
    });
  }

  it('a value round-trips through JSON under the native key', () => {
    const json: unknown = JSON.parse(JSON.stringify(new Complex(3, -4)));
    expect(readJsonTypeTag(json)).toBe('Complex');
    expect(Complex.fromJSON(json as { re: number; im: number }).equals(new Complex(3, -4))).toBe(
      true
    );
  });
});

describe('the shared type-tag helper', () => {
  it('names the two keys', () => {
    expect(JSON_TYPE_KEY).toBe('mathts');
    expect(LEGACY_JSON_TYPE_KEY).toBe('mathjs');
    expect(isJsonTypeKey('mathts')).toBe(true);
    expect(isJsonTypeKey('mathjs')).toBe(true);
    expect(isJsonTypeKey('type')).toBe(false);
  });

  it('jsonTagged puts the tag first and keeps the field order', () => {
    expect(JSON.stringify(jsonTagged('Thing', { b: 1, a: 2 }))).toBe(
      '{"mathts":"Thing","b":1,"a":2}'
    );
  });

  it('readJsonTypeTag reads both keys and prefers mathts', () => {
    expect(readJsonTypeTag({ mathts: 'Complex' })).toBe('Complex');
    expect(readJsonTypeTag({ mathjs: 'Complex' })).toBe('Complex');
    expect(readJsonTypeTag({ mathjs: 'Fraction', mathts: 'Complex' })).toBe('Complex');
    expect(findJsonTypeKey({ mathjs: 'Complex' })).toBe('mathjs');
    expect(findJsonTypeKey({ mathts: 'Complex' })).toBe('mathts');
  });

  it('readJsonTypeTag rejects values without an own string tag', () => {
    expect(readJsonTypeTag(null)).toBeUndefined();
    expect(readJsonTypeTag('mathts')).toBeUndefined();
    expect(readJsonTypeTag({})).toBeUndefined();
    expect(readJsonTypeTag({ mathts: 1 })).toBeUndefined();
    // An inherited key is not a tag: a polluted prototype must not tag every object.
    expect(readJsonTypeTag(Object.create({ mathts: 'Complex' }))).toBeUndefined();
    expect(findJsonTypeKey(Object.create({ mathjs: 'Complex' }))).toBeUndefined();
  });

  it('setJsonTypeKey switches the write key for every toJSON', () => {
    expect(getJsonTypeKey()).toBe('mathts');
    setJsonTypeKey('mathjs');
    expect(getJsonTypeKey()).toBe('mathjs');
    expect(JSON.stringify(new Complex(1, 2))).toBe('{"mathjs":"Complex","re":1,"im":2}');
    expect(JSON.stringify(new Unit(2, 'cm'))).toBe(
      '{"mathjs":"Unit","value":2,"unit":"cm","fixPrefix":false,"skipSimp":true}'
    );
    setJsonTypeKey('mathts');
    expect(JSON.stringify(new Complex(1, 2))).toBe('{"mathts":"Complex","re":1,"im":2}');
  });

  it('setJsonTypeKey rejects any other key', () => {
    expect(() => setJsonTypeKey('type' as 'mathts')).toThrow(TypeError);
    expect(getJsonTypeKey()).toBe('mathts');
  });
});
