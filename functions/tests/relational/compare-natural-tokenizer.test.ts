/**
 * Tokenizer performance and sort-order stability for compareNatural / naturalSort.
 */

import { describe, it, expect } from 'vitest';
import { compareNatural } from '../../src/typed/relational.js';
import { naturalSort } from '../../src/relational/natural-sort.js';
import { evaluate, sort } from '../../src/index.js';

interface NaturalSortFn {
  (a: unknown, b: unknown): number;
  insensitive?: boolean;
}

/** Frozen copy of the previous naturalSort implementation, used as the order oracle. */
let previousInsensitive = false;
const previousNaturalSort = function previousNaturalSortImpl(a: unknown, b: unknown): number {
  const re = /(^([+-]?(?:0|[1-9]\d*)(?:\.\d*)?(?:[eE][+-]?\d+)?)?$|^0x[0-9a-f]+$|\d+)/gi;
  const sre = /(^[ ]*|[ ]*$)/g;
  const dre =
    /(^([\w ]+,?[\w ]+)?[\w ]+,?[\w ]+\d+:\d+(:\d+)?[\w ]?|^\d{1,4}[/\\-]\d{1,4}[/\\-]\d{1,4}|^\w+, \w+ \d+, \d{4})/;
  const hre = /^0x[0-9a-f]+$/i;
  const ore = /^0/;
  const i = (s: unknown): string => (previousInsensitive ? String(s).toLowerCase() : String(s));
  const x = i(a).replace(sre, '') || '';
  const y = i(b).replace(sre, '') || '';
  const xN = x.replace(re, '\0$1\0').replace(/\0$/, '').replace(/^\0/, '').split('\0');
  const yN = y.replace(re, '\0$1\0').replace(/\0$/, '').replace(/^\0/, '').split('\0');
  const xMatch = x.match(hre);
  const yMatch = y.match(hre);
  const xD =
    (xMatch ? parseInt(xMatch[0], 16) : 0) || (xN.length !== 1 && x.match(dre) && Date.parse(x));
  const yD =
    (yMatch ? parseInt(yMatch[0], 16) : 0) || (xD && y.match(dre) && Date.parse(y)) || null;
  if (yD) {
    if ((xD || 0) < yD) return -1;
    if ((xD || 0) > yD) return 1;
  }
  for (let cLoc = 0, numS = Math.max(xN.length, yN.length); cLoc < numS; cLoc++) {
    let oFxNcL: number | string =
      (!(xN[cLoc] || '').match(ore) && parseFloat(xN[cLoc] || '')) || xN[cLoc] || 0;
    let oFyNcL: number | string =
      (!(yN[cLoc] || '').match(ore) && parseFloat(yN[cLoc] || '')) || yN[cLoc] || 0;
    if (isNaN(oFxNcL as number) !== isNaN(oFyNcL as number)) {
      return isNaN(oFxNcL as number) ? 1 : -1;
    }
    if (typeof oFxNcL !== typeof oFyNcL) {
      oFxNcL = String(oFxNcL);
      oFyNcL = String(oFyNcL);
    }
    if (oFxNcL < oFyNcL) return -1;
    if (oFxNcL > oFyNcL) return 1;
  }
  return 0;
} as NaturalSortFn;

const previousDre =
  /(^([\w ]+,?[\w ]+)?[\w ]+,?[\w ]+\d+:\d+(:\d+)?[\w ]?|^\d{1,4}[/\\-]\d{1,4}[/\\-]\d{1,4}|^\w+, \w+ \d+, \d{4})/;
const currentDre =
  /(^(?:[\w ]{2,}|[\w ]+,[\w ]+|[\w ]+,[\w ]{2,},[\w ]+)\d:\d|^\d{1,4}[/\\-]\d{1,4}[/\\-]\d{1,4}|^\w+, \w+ \d+, \d{4})/;

function elapsedMs(fn: () => void): number {
  const start = performance.now();
  fn();
  return performance.now() - start;
}

function expectUnder100ms(fn: () => void): void {
  fn();
  expect(elapsedMs(fn)).toBeLessThan(100);
}

describe('compareNatural tokenizer performance', () => {
  const attack500 = '1' + 'a'.repeat(500) + '!';
  const attack5000 = '1' + 'a'.repeat(5000) + '!';
  const attack50000 = '1' + 'a'.repeat(50000) + '!';
  const file10 = 'file10'.repeat(80);
  const file10Long = 'file10'.repeat(800);
  const spaces = 'x' + ' '.repeat(100000) + 'y';

  it.each([
    ['attack 500', attack500, 'b'],
    ['attack 500 reversed', 'b', attack500],
    ['attack 5000', attack5000, 'b'],
    ['attack 5000 reversed', 'b', attack5000],
    ['attack 50000', attack50000, 'b'],
    ['attack 50000 reversed', 'b', attack50000],
    ['file10 repeated', file10, file10 + 'x'],
    ['file10 repeated reversed', file10 + 'x', file10],
    ['file10 long', file10Long, file10Long + 'x'],
    ['internal spaces', spaces, 'z'],
    ['internal spaces reversed', 'z', spaces],
    ['leading and trailing spaces', '  ' + attack500 + '  ', 'b'],
  ] as const)('%s finishes under 100 ms', (_label, left, right) => {
    expectUnder100ms(() => {
      compareNatural(left, right);
    });
    expectUnder100ms(() => {
      naturalSort(left, right);
    });
  });

  it('evaluate(compareNatural) stays under 100 ms on a long attack string', () => {
    expectUnder100ms(() => {
      evaluate('compareNatural(a, b)', { a: attack5000, b: 'b' });
    });
  });

  it("sort(..., 'natural') stays under 100 ms on long attack strings", () => {
    const values = [attack5000, 'b', attack500, 'file10'.repeat(40)];
    expectUnder100ms(() => {
      sort(values, 'natural');
    });
  });
});

describe('compareNatural tokenizer behavior versus previous implementation', () => {
  const corpus = [
    'file2',
    'file10',
    'file10file10',
    '10',
    '2',
    ' 10 ',
    '  2',
    'x  y',
    '\tx',
    'x\t',
    '   ',
    '',
    '0x10',
    '0x20',
    'aa1:2',
    'aa1:2:3',
    'aa12:34:56',
    'a1:2',
    '12:34',
    'Meeting 10:30 AM',
    'Meeting 11:00 AM',
    'Monday, January 1, 2020',
    'Monday, January 2, 2020',
    'January, 1 2020',
    '1/2/2020',
    '1/3/2020',
    '01-02-2020',
    '2020-01-02',
    'hello, world 10:30',
    'hello, world 11:30',
    'aa,bb,cc 1:23',
    'aa,bb,cc 1:24',
    'aa,b,cc 12:00',
    'aa,bb,c 12:00',
    '1' + 'a'.repeat(40) + '!',
    '1' + 'a'.repeat(40) + '?',
    'file10'.repeat(8),
    'file10'.repeat(8) + 'x',
    'x' + ' '.repeat(40) + 'y',
    'x' + ' '.repeat(40) + 'z',
    ' alpha',
    'alpha ',
    'alpha',
    'Alpha',
  ];

  it('matches previous compare results on the corpus', () => {
    for (const left of corpus) {
      for (const right of corpus) {
        expect(
          naturalSort(left, right),
          `${JSON.stringify(left)} vs ${JSON.stringify(right)}`
        ).toBe(previousNaturalSort(left, right));
        expect(compareNatural(left, right)).toBe(previousNaturalSort(left, right));
      }
    }
  });

  it('sorts the corpus in the same order as the previous implementation', () => {
    const next = [...corpus].sort((a, b) => naturalSort(a, b));
    const prev = [...corpus].sort((a, b) => previousNaturalSort(a, b));
    expect(next).toEqual(prev);
  });

  it('keeps case-insensitive ordering aligned with the previous implementation', () => {
    naturalSort.insensitive = true;
    previousInsensitive = true;
    try {
      expect(naturalSort('Alpha', 'alpha')).toBe(previousNaturalSort('Alpha', 'alpha'));
      expect(naturalSort('FILE10', 'file2')).toBe(previousNaturalSort('FILE10', 'file2'));
    } finally {
      naturalSort.insensitive = false;
      previousInsensitive = false;
    }
  });

  it('strips only ASCII spaces, including internal-space strings', () => {
    expect(naturalSort('  file2  ', 'file2')).toBe(0);
    expect(naturalSort('\tfile2', 'file2')).toBe(previousNaturalSort('\tfile2', 'file2'));
    expect(naturalSort('x  y', 'x y')).toBe(previousNaturalSort('x  y', 'x y'));
    expect(compareNatural('  10  ', '2')).toBe(1);
  });
});

describe('date-prefix matcher equivalence on a generated corpus', () => {
  it('accepts the same strings as the previous dre pattern', () => {
    const alphabet = [...'aA0_ ,:/-\\!.'];
    const samples: string[] = [''];
    const walk = (prefix: string, depth: number): void => {
      if (prefix.length > 0) samples.push(prefix);
      if (depth === 0) return;
      for (const ch of alphabet) walk(prefix + ch, depth - 1);
    };
    walk('', 4);

    const seeds = [
      'aa1:2',
      'aa12:34:56',
      'Meeting 10:30 AM',
      'Monday, January 1, 2020',
      '1/2/2020',
      'hello, world 10:30',
      'aa,bb,cc 1:23',
      'aa,b,cc 12:00',
      '12:34',
      'a1:2',
    ];
    for (const seed of seeds) {
      samples.push(seed, ' ' + seed, seed + ' extra', 'xx' + seed);
      for (let i = 0; i < seed.length; i++) {
        samples.push(seed.slice(0, i) + seed.slice(i + 1));
        samples.push(seed.slice(0, i) + '9' + seed.slice(i));
      }
    }

    let checked = 0;
    for (const sample of samples) {
      expect(currentDre.test(sample), sample).toBe(previousDre.test(sample));
      checked += 1;
    }
    expect(checked).toBeGreaterThan(10000);
  });
});
