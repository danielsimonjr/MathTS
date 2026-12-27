/**
 * The hand-written scanners from #3006 stay aligned with the patterns they replaced.
 */
import { describe, expect, it } from 'vitest';
import { primesToDiff } from '../../../cas/src/domain/calculus-kernel/ex-text.js';
import { calledNames } from '../../../cas/src/domain/recurrences/difference-root-reduce.js';
import { parseFeetInches } from '../../src/support/measure-text.js';

const ALPHABET = [
  ...'abcdefghijklmnopqrstuvwxyz',
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  ...'0123456789',
  '_',
  "'",
  "'",
  '\u2032',
  '\u2033',
  '"',
  ' ',
  '\t',
  '(',
  ')',
  '[',
  ']',
  '.',
  '/',
  '-',
  '+',
];

describe('hand-written scanners match the previous patterns', () => {
  it('rewrites primes the same way as the previous pattern', () => {
    const next = mulberry32(0x3006a);
    for (let n = 0; n < 2000; n++) {
      const text = randomText(next);
      expect(primesToDiff(text), text).toBe(legacyPrimesToDiff(text));
      expect(primesToDiff(text, 'x'), text).toBe(legacyPrimesToDiff(text, 'x'));
    }
  });

  it('collects called names the same way as the previous pattern', () => {
    const next = mulberry32(0x3006b);
    for (let n = 0; n < 2000; n++) {
      const text = randomText(next);
      expect(calledNames(text), text).toEqual(legacyCalledNames(text));
    }
  });

  it('reads feet and inches the same way as the previous pattern', () => {
    const next = mulberry32(0x3006c);
    for (let n = 0; n < 2000; n++) {
      const text = randomText(next);
      expectSameFeet(text);
    }
    for (const text of [`6' 4-1/2"`, `4.5"`, `6'`, `-3' 2"`, `1/2"`, `6' 4 1/2"`]) {
      expectSameFeet(text);
    }
  });
});

function expectSameFeet(text: string): void {
  const next = capture(() => parseFeetInches(text).toNumeric('in'));
  const prev = capture(() => legacyParseFeetInches(text));
  if (next.ok && prev.ok) {
    expect(Object.is(next.value, prev.value), text).toBe(true);
    return;
  }
  expect(next.ok, text).toBe(false);
  expect(prev.ok, text).toBe(false);
  if (next.ok || prev.ok) return;
  expect(next.error, text).toBeInstanceOf(RangeError);
  expect(prev.error, text).toBeInstanceOf(RangeError);
}

function capture<T>(fn: () => T): { ok: true; value: T } | { ok: false; error: unknown } {
  try {
    return { ok: true, value: fn() };
  } catch (error) {
    return { ok: false, error };
  }
}

function legacyPrimesToDiff(text: string, variable?: string): string {
  return text.replace(
    /([A-Za-z_]\w*)\s*('+)(?:\s*\(\s*([A-Za-z_]\w*)\s*\))?/g,
    (whole: string, name: string, primes: string, arg: string | undefined) => {
      const v = arg ?? variable;
      if (v === undefined) return whole;
      return `diff(${name}(${v}), ${v}, ${primes.length})`;
    }
  );
}

function legacyCalledNames(text: string): string[] {
  return [...text.matchAll(/([A-Za-z_]\w*)\s*[([]/g)].map((m) => m[1]!);
}

function legacyParseFeetInches(text: string): number {
  const match =
    /^\s*([+-]?)\s*(?:(\d+(?:\.\d+)?)\s*['\u2032])?\s*-?\s*(?:(?:(\d+(?:\.\d+)?)(?!\s*\/|\d))?(?:\s*-?\s*(\d+)\/(\d+))?\s*(?:"|''|\u2033))?\s*$/.exec(
      text
    );
  const [, sign, feet, inches, top, bottom] = match ?? [];
  if (match === null || (feet === undefined && inches === undefined && top === undefined)) {
    throw new RangeError(`parseFeetInches: "${text}" is not a length such as 6' 4-1/2"`);
  }
  if (bottom !== undefined && Number(bottom) === 0) {
    throw new RangeError(`parseFeetInches: the fraction in "${text}" has the denominator 0`);
  }
  const fraction = top === undefined ? 0 : Number(top) / Number(bottom);
  const size = Number(feet ?? 0) * 12 + Number(inches ?? 0) + fraction;
  return sign === '-' ? -size : size;
}

function randomText(next: () => number): string {
  const length = 1 + Math.floor(next() * 16);
  let text = '';
  for (let i = 0; i < length; i++) {
    text += ALPHABET[Math.floor(next() * ALPHABET.length)]!;
  }
  return text;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
