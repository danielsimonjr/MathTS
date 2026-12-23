/**
 * fromDMS string parsing stays linear on a long digit run that is not a DMS value.
 */
import { describe, expect, it } from 'vitest';
import { fromDMS } from '../src/trig-dispatch/trig-variants.js';

describe('fromDMS text bounds', () => {
  it('keeps the documented string forms', () => {
    expect(fromDMS(`40° 26' 46"`)).toBeCloseTo(40 + 26 / 60 + 46 / 3600, 12);
    expect(fromDMS('40:30:0')).toBeCloseTo(40.5, 12);
    expect(fromDMS('40d 26m 46s')).toBeCloseTo(40 + 26 / 60 + 46 / 3600, 12);
    expect(() => fromDMS('not-a-dms')).toThrow(RangeError);
  });

  it('keeps the previous split of a trailing seconds mark', () => {
    expect(fromDMS('40"')).toBeCloseTo(4, 12);
    expect(fromDMS('12.34"')).toBeCloseTo(12.3 + 4 / 3600, 12);
    expect(fromDMS('40 10"')).toBeCloseTo(40 + 1 / 60, 12);
  });

  it('rejects long DMS strings quickly', () => {
    const cases = [
      '1'.repeat(100_000) + 'x',
      '1'.repeat(100_000) + '°"',
      '1'.repeat(100_000) + '\'"',
      '1'.repeat(100_000) + '"',
      '1'.repeat(50_000) + '.' + '1'.repeat(50_000) + 'x',
    ];
    for (const text of cases) {
      const t0 = performance.now();
      try {
        fromDMS(text);
      } catch (err) {
        expect(err).toBeInstanceOf(RangeError);
      }
      expect(performance.now() - t0).toBeLessThan(750);
    }
  });

  it('matches the previous fromDMS parser on short DMS text', () => {
    const next = mulberry32(0xd315);
    for (let n = 0; n < 2000; n++) {
      const text = randomDmsText(next);
      expectSameDms(text);
    }
  });

  it('matches the previous fromDMS parser on every short digit split', () => {
    const marks = ['', '°', "'", '"', 'd', 'm', 's', 'D', 'M', 'S'];
    for (let length = 1; length <= 6; length++) {
      const digits = '123456'.slice(0, length);
      for (let cuts = 0; cuts < 1 << (length - 1); cuts++) {
        const parts: string[] = [];
        let start = 0;
        for (let i = 0; i < length - 1; i++) {
          if ((cuts & (1 << i)) !== 0) {
            parts.push(digits.slice(start, i + 1));
            start = i + 1;
          }
        }
        parts.push(digits.slice(start));
        if (parts.length > 3) continue;
        for (const text of markedSplits(parts, marks)) expectSameDms(text);
      }
    }
  });
});

/** Same number, or both reject the string. */
function expectSameDms(text: string): void {
  const next = capture(() => fromDMS(text));
  const prev = capture(() => legacyFromDMS(text));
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

function capture(fn: () => number): { ok: true; value: number } | { ok: false; error: unknown } {
  try {
    return { ok: true, value: fn() };
  } catch (error) {
    return { ok: false, error };
  }
}

/**
 * The `fromDMS` string parser from before the linear scan. The direction match,
 * the colon pattern, and the symbol pattern are copied verbatim.
 */
function legacyFromDMS(raw: string): number {
  const trimmed = raw.trim().replace(/\u2212/g, '-');
  if (trimmed.length === 0) {
    throw new RangeError('fromDMS: empty DMS string');
  }

  let sign = 1;
  let body = trimmed;

  const dirMatch = /(?:(?<=[^a-zA-Z])([NEWnew])|(?<=[\s°'"\u2032\u2033])([Ss]))\s*$/.exec(body);
  if (dirMatch !== null) {
    const dir = (dirMatch[1] ?? dirMatch[2]).toUpperCase();
    if (dir === 'S' || dir === 'W') sign = -sign;
    body = body.slice(0, dirMatch.index).trim();
  }

  if (body.startsWith('-')) {
    sign = -sign;
    body = body.slice(1).trim();
  } else if (body.startsWith('+')) {
    body = body.slice(1).trim();
  }

  const colonMatch = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)(?::(\d+(?:\.\d+)?))?$/.exec(body);
  if (colonMatch !== null) {
    const d = Number(colonMatch[1]);
    const m = Number(colonMatch[2]);
    const s = colonMatch[3] !== undefined ? Number(colonMatch[3]) : 0;
    return sign * (d + m / 60 + s / 3600);
  }

  const symMatch =
    /^(\d+(?:\.\d+)?)\s*(?:°|[dD])?(?:\s*(\d+(?:\.\d+)?)\s*(?:['\u2032]|[mM])?)?(?:\s*(\d+(?:\.\d+)?)\s*(?:["\u2033]|[sS])?)?$/.exec(
      body
    );
  if (symMatch !== null && symMatch[1] !== undefined) {
    const d = Number(symMatch[1]);
    const m = symMatch[2] !== undefined ? Number(symMatch[2]) : 0;
    const s = symMatch[3] !== undefined ? Number(symMatch[3]) : 0;
    return sign * (d + m / 60 + s / 3600);
  }

  throw new RangeError(`fromDMS: invalid DMS string "${raw}"`);
}

const DMS_ALPHABET = [
  ...'0123456789',
  ...'0123456789',
  '.',
  ':',
  ' ',
  '\t',
  '°',
  'd',
  'D',
  "'",
  '\u2032',
  'm',
  'M',
  '"',
  '\u2033',
  's',
  'S',
  'N',
  'E',
  'W',
  'n',
  'e',
  'w',
];

function randomDmsText(next: () => number): string {
  const length = 1 + Math.floor(next() * 16);
  let text = '';
  if (next() < 0.25) text += next() < 0.5 ? '-' : '+';
  while (text.length < length) {
    text += DMS_ALPHABET[Math.floor(next() * DMS_ALPHABET.length)]!;
  }
  return text.slice(0, length);
}

/** Every combination of an optional mark after each digit run, with an optional space. */
function markedSplits(parts: string[], marks: string[]): string[] {
  const out: string[] = [];
  const walk = (index: number, built: string) => {
    if (index === parts.length) {
      out.push(built);
      return;
    }
    for (const mark of marks) {
      walk(index + 1, built + parts[index] + mark);
      if (index + 1 < parts.length) walk(index + 1, built + parts[index] + mark + ' ');
    }
  };
  walk(0, '');
  return out;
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
