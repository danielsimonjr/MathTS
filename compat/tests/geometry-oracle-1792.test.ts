/**
 * #1792 — `distance` and `intersect` of the compat instance against the real mathjs 15.3.0.
 *
 * Every case runs on a mathjs instance (the oracle) and on a compat instance, and the two
 * outcomes must be the same string: the result rendered bit for bit with its types, or the
 * thrown error with its class, its `name` and its message. No expected value is typed by
 * hand, except in the transcription of the upstream unit tests that the issue lists, and
 * that transcription also runs on the oracle.
 */
import assert from 'node:assert';
import { describe, expect, it } from 'vitest';
import * as mathjsNamed from 'mathjs';
import * as compatNamed from '../src/index.js';
import { isMathjsIdentifierValue, createCompatGeometry } from '../src/mathjs-geometry-parity.js';
import { toMathjsTypedError } from '../src/mathjs-typed-errors.js';

/**
 * The typed-error boundary that the geometry functions share with every compat function
 * (#1787), applied to an error of `distance` called with `args`.
 */
function distanceError(args: unknown[], err: unknown): unknown {
  const distance = function distance(): void {};
  return toMathjsTypedError(err, distance, args, () => undefined);
}

type Fn = (...args: unknown[]) => unknown;
/** The structural surface that this file needs from either library. */
interface Lib {
  [name: string]: Fn;
}
type Args = (m: Lib) => unknown[];
interface Case {
  fn: string;
  label: string;
  args: Args;
}

// The one cast of this file: both libraries are read through the same loose surface.
const asLib = (value: unknown): Lib => value as Lib;
const createOracle = (config: object = {}): Lib =>
  asLib(mathjsNamed.create(mathjsNamed.all, config));
const createCompat = (config: object = {}): Lib =>
  asLib(compatNamed.create(compatNamed.all, config));

const oracle = createOracle();
const compat = createCompat();

function flag(value: object, name: string): boolean {
  return Reflect.get(value, name) === true;
}

/** Renders a value with its types; numbers print exactly, so one ulp shows. */
function render(value: unknown): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'number') return Object.is(value, -0) ? 'num:-0' : `num:${String(value)}`;
  if (typeof value !== 'object') return `${typeof value}:${String(value)}`;
  if (Array.isArray(value)) return `[${value.map(render).join(',')}]`;
  if (flag(value, 'isBigNumber')) return `big:${String(value)}`;
  if (flag(value, 'isFraction')) return `frac:${String(value)}`;
  if (flag(value, 'isComplex')) return `complex:${String(value)}`;
  if (flag(value, 'isUnit')) return `unit:${String(value)}`;
  if (flag(value, 'isMatrix')) {
    const matrix = value as { type: string; toArray(): unknown };
    return `${matrix.type}:${render(matrix.toArray())}`;
  }
  return `obj:${JSON.stringify(value)}`;
}

const WRONG_TYPE =
  /^(Unexpected type of argument in function (\w+) \(expected: )(.*)(, actual: .*)$/;

/**
 * The message of an error, for comparison. When the error comes from a function OTHER than
 * the one under test (`multiplyScalar`, `isNumeric`, ...), the order of its `expected:` list
 * is not compared: that order belongs to the signature list of that function, which is not
 * the subject of #1792. The set of expected types, the actual type and the index still are.
 */
function comparableMessage(owner: string, message: string): string {
  const match = WRONG_TYPE.exec(message);
  if (!match || match[2] === owner) return message;
  return `${match[1]}${match[3].split(' or ').sort().join(' or ')}${match[4]}`;
}

function outcome(lib: Lib, fn: string, args: Args, owner: string = fn): string {
  try {
    return `ok ${render(lib[fn](...args(lib)))}`;
  } catch (err) {
    if (!(err instanceof Error)) return `throw non-error ${String(err)}`;
    return `throw ${err.constructor.name}|${err.name}|${comparableMessage(owner, err.message)}`;
  }
}

/** The mismatches of a case list, as readable lines (empty when every case agrees). */
function mismatches(cases: readonly Case[], o: Lib = oracle, c: Lib = compat): string[] {
  const lines: string[] = [];
  for (const { fn, label, args } of cases) {
    const owner = fn === 'evaluate' ? label.slice(0, label.indexOf('(')) : fn;
    const expected = outcome(o, fn, args, owner);
    const actual = outcome(c, fn, args, owner);
    if (expected !== actual) {
      lines.push(`${fn} ${label}\n  mathjs: ${expected}\n  compat: ${actual}`);
    }
  }
  return lines;
}

let comparisons = 0;
function expectParity(cases: readonly Case[], o?: Lib, c?: Lib): void {
  expect(cases.length).toBeGreaterThan(0);
  comparisons += cases.length;
  expect(mismatches(cases, o, c)).toEqual([]);
}

const big = (m: Lib, p: readonly number[]): unknown[] => p.map((x) => m.bignumber(x));

// ---------------------------------------------------------------------------------------
// distance
// ---------------------------------------------------------------------------------------

const POINTS_2D: number[][] = [
  [0, 0],
  [1, 2],
  [3, 5],
  [10, 1],
  [-100.78, 60.04],
  [0.3, 500.09],
  [1e200, 1e200],
  [1e-200, 3e-200],
  [Infinity, 1],
  [NaN, 1],
  [Infinity, NaN],
  [0.1, 0.2],
];
const POINTS_3D: number[][] = [
  [0, 0, 0],
  [1, 2, 2000],
  [-21, -230, -2141],
  [-1234, -3122, -1242],
  [4, 5, 8],
  [2, 7, 9],
  [0.1, 0.2, 0.3],
  [1e160, 1e160, 1e160],
  [1, 2, 3],
];

function distancePointPoint(): Case[] {
  const cases: Case[] = [];
  const add = (label: string, args: Args): number => cases.push({ fn: 'distance', label, args });
  for (const a of POINTS_2D) {
    for (const b of POINTS_2D) {
      const tag = `${String(a)} | ${String(b)}`;
      add(`2d array ${tag}`, () => [a, b]);
      add(`2d object ${tag}`, () => [
        { pointOneX: a[0], pointOneY: a[1] },
        { pointTwoX: b[0], pointTwoY: b[1] },
      ]);
      add(`2d matrix ${tag}`, (m) => [m.matrix(a), m.matrix(b)]);
      add(`2d matrix/array ${tag}`, (m) => [m.matrix(a), b]);
      add(`2d BigNumber ${tag}`, (m) => [big(m, a), big(m, b)]);
    }
  }
  for (const a of POINTS_3D) {
    for (const b of POINTS_3D) {
      const tag = `${String(a)} | ${String(b)}`;
      add(`3d array ${tag}`, () => [a, b]);
      add(`3d object ${tag}`, () => [
        { pointOneX: a[0], pointOneY: a[1], pointOneZ: a[2] },
        { pointTwoX: b[0], pointTwoY: b[1], pointTwoZ: b[2] },
      ]);
      add(`3d matrix ${tag}`, (m) => [m.matrix(a), m.matrix(b)]);
      add(`3d array/matrix ${tag}`, (m) => [a, m.matrix(b)]);
      add(`3d BigNumber ${tag}`, (m) => [big(m, a), big(m, b)]);
      add(`3d number/BigNumber ${tag}`, (m) => [a, big(m, b)]);
    }
  }
  add('1d', () => [[1], [2]]);
  add('4d', () => [
    [0.1, 0.2, 0.3, 0.4],
    [4, 3, 2, 1],
  ]);
  add('9d', () => [
    [10, 2, -5, 13, -6, 12, 0, 16, 8],
    [1, 11, 4, 4, 3, 3, -9, 7, 17],
  ]);
  add('9d matrix', (m) => [
    m.matrix([10, 2, -5, 13, -6, 12, 0, 16, 8]),
    m.matrix([1, 11, 4, 4, 3, 3, -9, 7, 17]),
  ]);
  add('negative zero', () => [
    [-0, 0],
    [0, -0],
  ]);
  add('object keys in another order', () => [
    { pointOneY: 2, pointOneX: 1 },
    { pointTwoY: 6, pointTwoX: 4 },
  ]);
  add('BigNumber mixed per coordinate', (m) => [
    [m.bignumber(1), 2],
    [3, m.bignumber(5)],
  ]);
  add('BigNumber object 3d', (m) => [
    { pointOneX: m.bignumber(4), pointOneY: m.bignumber(5), pointOneZ: m.bignumber(8) },
    { pointTwoX: m.bignumber(2), pointTwoY: m.bignumber(7), pointTwoZ: m.bignumber(9) },
  ]);
  add('range arguments', (m) => [m.range(0, 3), m.range(3, 6)]);
  return cases;
}

function distancePointLine(): Case[] {
  const cases: Case[] = [];
  const add = (label: string, args: Args): number => cases.push({ fn: 'distance', label, args });
  // point and line `ax + by + c = 0`
  for (const a of POINTS_2D) {
    for (const b of POINTS_3D) {
      const tag = `${String(a)} | ${String(b)}`;
      add(`2d equation array ${tag}`, () => [a, b]);
      add(`2d equation object ${tag}`, () => [
        { pointX: a[0], pointY: a[1] },
        { xCoeffLine: b[0], yCoeffLine: b[1], constant: b[2] },
      ]);
      add(`2d equation BigNumber ${tag}`, (m) => [big(m, a), big(m, b)]);
      add(`2d equation matrix ${tag}`, (m) => [m.matrix(a), m.matrix(b)]);
    }
  }
  // point and line through two points
  const few = POINTS_2D.slice(0, 6);
  for (const a of few) {
    for (const b of few) {
      for (const c of few) {
        const tag = `${String(a)} | ${String(b)} | ${String(c)}`;
        add(`2d two points array ${tag}`, () => [a, b, c]);
        add(`2d two points object ${tag}`, () => [
          { pointX: a[0], pointY: a[1] },
          { lineOnePtX: b[0], lineOnePtY: b[1] },
          { lineTwoPtX: c[0], lineTwoPtY: c[1] },
        ]);
        add(`2d two points matrix ${tag}`, (m) => [m.matrix(a), m.matrix(b), m.matrix(c)]);
        add(`2d two points array/matrix ${tag}`, (m) => [a, m.matrix(b), c]);
        add(`2d two points BigNumber ${tag}`, (m) => [big(m, a), big(m, b), big(m, c)]);
      }
    }
  }
  // point and parametric line in 3d
  for (const a of POINTS_3D) {
    for (const b of POINTS_3D) {
      const tag = `${String(a)} | ${String(b)}`;
      add(`3d parametric array ${tag}`, () => [a, [...b, ...a]]);
      add(`3d parametric array reversed ${tag}`, () => [a, [...a, ...b]]);
      add(`3d parametric object ${tag}`, () => [
        { pointX: a[0], pointY: a[1], pointZ: a[2] },
        { x0: b[0], y0: b[1], z0: b[2], a: a[0], b: a[1], c: a[2] },
      ]);
      add(`3d parametric BigNumber ${tag}`, (m) => [big(m, a), big(m, [...b, ...a])]);
      add(`3d parametric matrix ${tag}`, (m) => [m.matrix(a), m.matrix([...b, ...a])]);
    }
  }
  add('3d parametric object keys in another order', () => [
    { pointZ: 1, pointY: 3, pointX: 2 },
    { c: 1, b: 0, a: 5, z0: 2, y0: 1, x0: 1 },
  ]);
  add('2d equation with a zero normal', () => [
    [1, 2],
    [0, 0, 5],
  ]);
  add('3d parametric with a zero direction', () => [
    [1, 2, 3],
    [0, 0, 0, 0, 0, 0],
  ]);
  add('BigNumber point and BigNumber zero line', (m) => [
    [m.bignumber(0), m.bignumber(0)],
    [m.bignumber(0), m.bignumber(0), m.bignumber(0)],
  ]);
  return cases;
}

function distancePairwise(): Case[] {
  const cases: Case[] = [];
  const add = (label: string, args: Args): number => cases.push({ fn: 'distance', label, args });
  const few = POINTS_2D.slice(0, 6);
  for (const a of few) {
    for (const b of few) {
      for (const c of few) {
        const tag = `${String(a)} | ${String(b)} | ${String(c)}`;
        add(`pairwise 2d array ${tag}`, () => [[a, b, c]]);
        add(`pairwise 2d matrix ${tag}`, (m) => [m.matrix([a, b, c])]);
        add(`pairwise 2d BigNumber ${tag}`, (m) => [[big(m, a), big(m, b), big(m, c)]]);
      }
    }
  }
  for (const a of POINTS_3D) {
    for (const b of POINTS_3D) {
      const tag = `${String(a)} | ${String(b)}`;
      add(`pairwise 3d array ${tag}`, () => [[a, b, [1.5, 2.25, 4.1], a]]);
      add(`pairwise 3d matrix ${tag}`, (m) => [m.matrix([a, b, [8, 1.3, 3]])]);
      add(`pairwise 3d BigNumber ${tag}`, (m) => [[big(m, a), big(m, b), big(m, [8, 1, 3])]]);
    }
  }
  add('pairwise of two points', () => [
    [
      [1, 2],
      [4, 6],
    ],
  ]);
  add('pairwise of one point', () => [[[1, 2]]]);
  return cases;
}

function distanceErrors(): Case[] {
  const wrong: [string, Args][] = [
    ['no argument', () => []],
    ['one point', () => [[0, 0]]],
    ['one 3d point', () => [[9, 4, 3.6]]],
    ['a number', () => [0.5]],
    ['two numbers', () => [1, 2]],
    ['a numeric string', () => ['1']],
    ['two strings', () => ['a', 'b']],
    ['null twice', () => [null, null]],
    ['undefined twice', () => [undefined, undefined]],
    [
      'four arguments',
      () => [
        [1, 2],
        [1, 2],
        [1, 2],
        [1, 2],
      ],
    ],
    [
      'strings in the second point',
      () => [
        [1, 3],
        ['abc', 'def'],
      ],
    ],
    [
      'strings in the first point',
      () => [
        ['abc', 'def'],
        [1, 3],
      ],
    ],
    [
      'strings in a 4d point',
      () => [
        ['a', ' b', 'c', 'd'],
        [1, 2, 3, 4],
      ],
    ],
    [
      'strings in the second 4d point',
      () => [
        [1, 2, 3, 4],
        ['a', ' b', 'c', 'd'],
      ],
    ],
    [
      'numeric strings',
      () => [
        ['1', '2'],
        ['3', '4'],
      ],
    ],
    [
      'booleans',
      () => [
        [true, false],
        [1, 2],
      ],
    ],
    [
      'bigints',
      () => [
        [1n, 2n],
        [3n, 5n],
      ],
    ],
    [
      'a Complex coordinate',
      (m) => [
        [m.complex(1, 2), 1],
        [1, 2],
      ],
    ],
    [
      'a Fraction coordinate',
      (m) => [
        [m.fraction(1, 2), 1],
        [1, 2],
      ],
    ],
    [
      'Unit coordinates',
      (m) => [
        [m.unit('1 m'), m.unit('1 m')],
        [m.unit('2 m'), m.unit('2 m')],
      ],
    ],
    [
      'lengths 2 and 4',
      () => [
        [1, 2],
        [1, 2, 3, 4],
      ],
    ],
    [
      'lengths 2 and 5',
      () => [
        [-0.5, 4.3],
        [3.2, -4.654323, 3.3, 6.5, 3.4],
      ],
    ],
    [
      'lengths 5 and 6',
      () => [
        [1, 2, 3, 4, 5],
        [1, 2, 3, 4, 5, 6],
      ],
    ],
    ['empty arrays', () => [[], []]],
    ['nested row vectors', () => [[[1, 2]], [[3, 4]]]],
    ['row matrices', (m) => [m.matrix([[1, 2]]), m.matrix([[3, 4]])]],
    ['an array and an object', () => [[1, 2], { pointTwoX: 1, pointTwoY: 2 }]],
    ['an object and an array', () => [{ pointOneX: 1, pointOneY: 2 }, [1, 2]]],
    ['a matrix and an object', (m) => [m.matrix([1, 2]), { pointTwoX: 1, pointTwoY: 2 }]],
    ['a chain', (m) => [m.chain([1, 2]), [3, 4]]],
    // point and line `ax + by + c = 0`
    [
      'equation: string in the point',
      () => [
        ['a', 1],
        [1, 2, 3],
      ],
    ],
    [
      'equation: string in the line',
      () => [
        [1, 1],
        [1, 'b', 3],
      ],
    ],
    [
      'equation object: strings in the point',
      () => [
        { pointX: 'a', pointY: 'b' },
        { xCoeffLine: 8, yCoeffLine: 1, constant: 3 },
      ],
    ],
    [
      'equation object: strings in the line',
      () => [
        { pointX: 10, pointY: 10 },
        { xCoeffLine: 'a', yCoeffLine: 'b', constant: 'c' },
      ],
    ],
    [
      'equation object: wrong point key',
      () => [
        { wrongkeyname: 10, pointY: 10 },
        { xCoeffLine: 8, yCoeffLine: 1, constant: 3 },
      ],
    ],
    [
      'equation object: wrong line key',
      () => [
        { pointX: 10, pointY: 10 },
        { wrongkeyname: 8, yCoeffLine: 1, constant: 3 },
      ],
    ],
    [
      'equation object: an extra line key',
      () => [
        { pointX: 10, pointY: 10 },
        { xCoeffLine: 8, yCoeffLine: 1, constant: 3, extraElement: 4 },
      ],
    ],
    // point and line through two points
    [
      'three 3d arrays',
      () => [
        [1, 2, 3],
        [1, 2, 3],
        [4, 5, 6],
      ],
    ],
    [
      'two points: equal line points',
      () => [
        [0, 0],
        [3, 0],
        [3, 0],
      ],
    ],
    [
      'two points: equal line points, matrices',
      (m) => [m.matrix([0, 0]), m.matrix([3, 0]), m.matrix([3, 0])],
    ],
    [
      'two points: equal line points, BigNumber',
      (m) => [big(m, [1, 4]), big(m, [6, 3]), big(m, [6, 3])],
    ],
    [
      'two points: equal line points, number and BigNumber',
      (m) => [
        [1, 4],
        [m.bignumber(6), 3],
        [6, m.bignumber(3)],
      ],
    ],
    ['two points: strings in the point', (m) => [['2', '3'], m.matrix([1, 2]), [1, 2]]],
    ['two points: strings in the first line point', (m) => [[2, 3], m.matrix(['a', 'b']), [1, 2]]],
    ['two points: strings in the second line point', (m) => [[2, 3], m.matrix([1, 2]), ['a', 'b']]],
    [
      'two points object: equal line points',
      () => [
        { pointX: 0, pointY: 0 },
        { lineOnePtX: 3, lineOnePtY: 0 },
        { lineTwoPtX: 3, lineTwoPtY: 0 },
      ],
    ],
    [
      'two points object: string in the point',
      () => [
        { pointX: 'l', pointY: 4 },
        { lineOnePtX: 1, lineOnePtY: 3 },
        { lineTwoPtX: 2, lineTwoPtY: 8 },
      ],
    ],
    [
      'two points object: string in the first line point',
      () => [
        { pointX: 1, pointY: 4 },
        { lineOnePtX: 'l', lineOnePtY: 3 },
        { lineTwoPtX: 2, lineTwoPtY: 8 },
      ],
    ],
    [
      'two points object: string in the second line point',
      () => [
        { pointX: 1, pointY: 4 },
        { lineOnePtX: 1, lineOnePtY: 3 },
        { lineTwoPtX: 'l', lineTwoPtY: 8 },
      ],
    ],
    [
      'two points object: wrong point key',
      () => [
        { wrongkeyname: 1, pointY: 4 },
        { lineOnePtX: 1, lineOnePtY: 3 },
        { lineTwoPtX: 2, lineTwoPtY: 8 },
      ],
    ],
    [
      'two points object: wrong first line key',
      () => [
        { pointX: 1, pointY: 4 },
        { wrongkeyname: 1, lineOnePtY: 3 },
        { lineTwoPtX: 2, lineTwoPtY: 8 },
      ],
    ],
    [
      'two points object: wrong second line key',
      () => [
        { pointX: 1, pointY: 4 },
        { lineOnePtX: 1, lineOnePtY: 3 },
        { wrongkeyname: 2, lineTwoPtY: 8 },
      ],
    ],
    ['three objects of one key', () => [{ a: 1 }, { b: 2 }, { c: 3 }]],
    // point and parametric line in 3d
    [
      'parametric: string in the point',
      () => [
        [1, 'a', 1],
        [1, 2, 3, 4, 5, 6],
      ],
    ],
    [
      'parametric: string in the line',
      () => [
        [1, 1, 1],
        [1, 2, 3, 4, 5, 'x'],
      ],
    ],
    [
      'parametric object: strings in the point',
      () => [
        { pointX: 'a', pointY: 'b', pointZ: 'c' },
        { x0: 1, y0: 1, z0: 2, a: 5, b: 0, c: 1 },
      ],
    ],
    [
      'parametric object: strings in the line',
      () => [
        { pointX: 2, pointY: 3, pointZ: 1 },
        { x0: 'a', y0: 'b', z0: 'c', a: 5, b: 0, c: 1 },
      ],
    ],
    [
      'parametric object: wrong point keys',
      () => [
        { wrongkeyname: 2, english: 3, pointZ: 1 },
        { x0: 1, y0: 1, z0: 2, a: 5, b: 0, c: 1 },
      ],
    ],
    [
      'parametric object: wrong line key',
      () => [
        { pointX: 2, pointY: 3, pointZ: 1 },
        { wrongkeyname: 1, y0: 1, z0: 2, a: 5, b: 0, c: 1 },
      ],
    ],
    // mathjs checks `pointX` and `pointY` only, then reads the missing `pointZ`
    [
      'parametric object: no pointZ key',
      () => [
        { pointX: 1, pointY: 1, pointQ: 3 },
        { x0: 1, y0: 1, z0: 2, a: 5, b: 0, c: 1 },
      ],
    ],
    // two points as objects
    [
      'object points: wrong key',
      () => [
        { pointOneX: 0, pointOneY: 0 },
        { pointTwoX: 10, foo: 10 },
      ],
    ],
    [
      'object points: swapped arguments',
      () => [
        { pointTwoX: 1, pointTwoY: 2 },
        { pointOneX: 3, pointOneY: 4 },
      ],
    ],
    [
      'object points: string in the first',
      () => [
        { pointOneX: '0', pointOneY: 0 },
        { pointTwoX: 10, pointTwoY: 10 },
      ],
    ],
    [
      'object points: string in the second',
      () => [
        { pointOneX: 0, pointOneY: 0 },
        { pointTwoX: 10, pointTwoY: 'x' },
      ],
    ],
    [
      'object points: an extra key',
      () => [
        { pointOneX: 1, pointOneY: 2, extra: 3 },
        { pointTwoX: 1, pointTwoY: 2 },
      ],
    ],
    [
      'object points 3d: wrong key',
      () => [
        { pointOneX: 0, pointOneY: 0, pointOneZ: 0 },
        { pointTwoX: 10, pointTwoY: 10, zz: 1 },
      ],
    ],
    [
      'object points 3d: string in the first',
      () => [
        { pointOneX: 0, pointOneY: 0, pointOneZ: '0' },
        { pointTwoX: 10, pointTwoY: 10, pointTwoZ: 1 },
      ],
    ],
    [
      'object points 3d: boolean in the second',
      () => [
        { pointOneX: 0, pointOneY: 0, pointOneZ: 0 },
        { pointTwoX: 10, pointTwoY: 10, pointTwoZ: true },
      ],
    ],
    ['objects of one key', () => [{ a: 1 }, { b: 2 }]],
    // pairwise
    [
      'pairwise: 2d then 3d',
      () => [
        [
          [1, 2],
          [1, 2, 3],
        ],
      ],
    ],
    [
      'pairwise: 3d then 2d',
      () => [
        [
          [1, 2, 3],
          [1, 2],
        ],
      ],
    ],
    [
      'pairwise: 3d, 2d, 3d',
      () => [
        [
          [1, 2, 4],
          [1, 2],
          [8, 1, 3],
        ],
      ],
    ],
    [
      'pairwise: 2d, 2d, 3d',
      () => [
        [
          [1, 2],
          [2, 3],
          [2, 4, 5],
        ],
      ],
    ],
    ['pairwise: a matrix among the points', (m) => [[[1, 2, 4], m.matrix([1, 2]), [8, 1, 3]]]],
    [
      'pairwise: a string',
      () => [
        [
          [1, 'a'],
          [1, 2],
        ],
      ],
    ],
    [
      'pairwise: 4d points',
      () => [
        [
          [1, 2, 3, 4],
          [1, 2, 3, 4],
        ],
      ],
    ],
    ['pairwise: a flat array', () => [[1, 2, 3]]],
    ['pairwise: an empty array', () => [[]]],
    [
      'pairwise: a sparse matrix',
      (m) => [
        m.sparse([
          [1, 2],
          [3, 4],
        ]),
      ],
    ],
    ['sparse column vectors', (m) => [m.sparse([[1], [2]]), m.sparse([[3], [4]])]],
  ];
  return wrong.map(([label, args]) => ({ fn: 'distance', label, args }));
}

// ---------------------------------------------------------------------------------------
// intersect
// ---------------------------------------------------------------------------------------

type Line = number[][];
const LINES_2D: Line[] = [
  [
    [0, 0],
    [10, 10],
    [10, 0],
    [0, 10],
  ], // cross
  [
    [300, 90],
    [400, 97],
    [300, 130],
    [400, 125],
  ],
  [
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 4],
  ], // coincident
  [
    [0, 0],
    [1, 1],
    [0, 1],
    [1, 2],
  ], // parallel
  [
    [0, 1],
    [0, 0],
    [1, 1],
    [1, 0],
  ], // parallel, vertical
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1.0000000000001],
  ], // nearly parallel
  [
    [0, 0],
    [0, 0],
    [1, 1],
    [2, 2],
  ], // a degenerate first line
  [
    [1, 2],
    [3, 4],
    [5, -6],
    [7.5, 8],
  ],
  [
    [0.1, 0.2],
    [0.3, 0.7],
    [0.9, 0.1],
    [0.2, 0.6],
  ],
  [
    [0, 0],
    [1e-13, 1],
    [1, 0],
    [1, 1],
  ],
  [
    [0, 0],
    [1e-7, 1e-7],
    [1e-7, 0],
    [0, 1e-7],
  ], // a determinant below relTol
  [
    [Infinity, 0],
    [1, 1],
    [2, 0],
    [0, 2],
  ],
  [
    [NaN, 0],
    [1, 1],
    [2, 0],
    [0, 2],
  ],
];
const LINES_3D: Line[] = [
  [
    [0, 0, 0],
    [10, 10, 0],
    [10, 0, 0],
    [0, 10, 0],
  ], // cross
  [
    [1, 0, 0],
    [2, 0, 0],
    [3, 0, 0],
    [4, 0, 0],
  ], // coincident
  [
    [0, 1, 0],
    [0, 0, 0],
    [1, 1, 0],
    [1, 0, 0],
  ], // parallel
  [
    [1, 0, 0],
    [1, 1, 1],
    [0, 1, 0],
    [1, 1, 0],
  ],
  [
    [0, 0, 0],
    [1, 1, 1],
    [1, 0, 0],
    [0, 1, 1],
  ],
  [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 1],
    [0, 1, 2],
  ], // skew
  [
    [1, 2, 3],
    [4, 5, 7],
    [2, -1, 4],
    [0.5, 3, 9],
  ], // skew
  [
    [0, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
    [1, 1, 1],
  ], // the same line
  [
    [0, 0, 0],
    [0, 0, 0],
    [1, 1, 1],
    [2, 2, 2],
  ], // a degenerate first line
  [
    [0, 0, 0],
    [1, 0, 0],
    [0, 0, 0],
    [0, 1, 0],
  ], // meet at an end point
  [
    [0.1, 0.2, 0.3],
    [0.4, 0.5, 0.6],
    [0.7, 0.8, 0.9],
    [1.1, 1.2, 1.5],
  ],
  [
    [0, 0, 0],
    [1, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
  ],
  [
    [0, 0, 0],
    [1, 1, 1],
    [1, 0, 0],
    [0, 1, 1.000000000000001],
  ], // within equalScalar tolerance
];
const LINE_PLANES: Line[] = [
  [
    [1, 0, 1],
    [4, -2, 2],
    [1, 1, 1, 6],
  ],
  [
    [0, 30, 0],
    [0, 21, 0],
    [0, 9, 0, 0],
  ],
  [
    [0, 0, 0],
    [1, 1, 1],
    [1, 1, 1, 0],
  ],
  [
    [1, 0, 0],
    [2, 0, 0],
    [0, 0, 1, 5],
  ], // parallel to the plane: mathjs divides by zero
  [
    [1, 0, 0],
    [2, 0, 0],
    [0, 0, 1, 0],
  ], // inside the plane
  [
    [1, 2, 3],
    [1, 2, 3],
    [1, 1, 1, 6],
  ], // a degenerate line
  [
    [1, 0, 1],
    [4, -2, 2],
    [2, -3, 0.5, 7.25],
  ],
  [
    [0.1, 0.2, 0.3],
    [1.5, -2, 7],
    [3, 1, 4, 1],
  ],
  [
    [1, 0, 1],
    [4, -2, 2],
    [0, 0, 0, 0],
  ],
  [
    [1, 0, 1],
    [4, -2, 2],
    [0, 0, 0, 3],
  ],
];

/** Every input shape that mathjs accepts for a point. */
const SHAPES: Record<string, (m: Lib, p: number[]) => unknown> = {
  array: (_m, p) => p,
  'row array': (_m, p) => [p],
  'column array': (_m, p) => p.map((x) => [x]),
  matrix: (m, p) => m.matrix(p),
  'row matrix': (m, p) => m.matrix([p]),
  'column matrix': (m, p) => m.matrix(p.map((x) => [x])),
  'sparse column': (m, p) => m.sparse(p.map((x) => [x])),
  BigNumber: (m, p) => big(m, p),
  'BigNumber matrix': (m, p) => m.matrix(big(m, p)),
  Fraction: (m, p) => p.map((x) => m.fraction(Number.isFinite(x) ? x : 1)),
  'Fraction matrix': (m, p) => m.matrix(p.map((x) => m.fraction(Number.isFinite(x) ? x : 1))),
  bigint: (_m, p) => p.map((x) => BigInt(Number.isFinite(x) ? Math.round(x) : 1)),
  Complex: (m, p) => p.map((x) => m.complex(x, 0)),
};

function intersectCases(lines: readonly Line[], tag: string): Case[] {
  const cases: Case[] = [];
  const add = (label: string, args: Args): number => cases.push({ fn: 'intersect', label, args });
  for (const line of lines) {
    const text = JSON.stringify(line);
    for (const [shape, wrap] of Object.entries(SHAPES)) {
      add(`${tag} ${shape} ${text}`, (m) => line.map((p) => wrap(m, p)));
    }
    const last = line.length - 1;
    add(`${tag} matrix, array, matrix... ${text}`, (m) =>
      line.map((p, i) => (i % 2 === 0 ? m.matrix(p) : p))
    );
    add(`${tag} arrays then one matrix ${text}`, (m) =>
      line.map((p, i) => (i === last ? m.matrix(p) : p))
    );
    add(`${tag} row, column, flat ${text}`, () =>
      line.map((p, i) => (i === 0 ? [p] : i === 1 ? p.map((x) => [x]) : p))
    );
    add(`${tag} column matrix, row array, row matrix ${text}`, (m) =>
      line.map((p, i) =>
        i === 0 ? m.matrix(p.map((x) => [x])) : i === 1 ? [p] : i === 2 ? m.matrix([p]) : p
      )
    );
    add(`${tag} first point BigNumber ${text}`, (m) =>
      line.map((p, i) => (i === 0 ? big(m, p) : p))
    );
    add(`${tag} BigNumber and number per coordinate ${text}`, (m) =>
      line.map((p, i) => p.map((x, j) => ((i + j) % 2 === 0 ? m.bignumber(x) : x)))
    );
  }
  return cases;
}

function intersectErrors(): Case[] {
  const wrong: [string, Args][] = [
    ['no argument', () => []],
    ['one argument', () => [[1, 2]]],
    [
      'two arguments',
      () => [
        [2, 0, 1],
        [1, 1, 1, 6],
      ],
    ],
    [
      'five arguments',
      () => [
        [2, 0, 1],
        [1, 1, 6],
        [2, 0, 1],
        [1, 1, 6],
        [0, 8, 1],
      ],
    ],
    ['three numbers', () => [2, 3, 6]],
    ['an array and two numbers', () => [[2, 8, 9], 3, 6]],
    ['four strings', () => ['a', 'b', 'c', 'd']],
    ['three objects', () => [{ a: 1 }, { b: 1 }, { c: 1 }]],
    ['null three times', () => [null, null, null]],
    ['a matrix and numbers', (m) => [m.matrix([1, 2]), 2, 3, 4]],
    [
      '2d: string in the first',
      () => [
        ['a', 1],
        [1, 2],
        [3, 4],
        [5, 6],
      ],
    ],
    [
      '2d: string in the second',
      () => [
        [0, 1],
        ['a', 2],
        [3, 4],
        [5, 6],
      ],
    ],
    [
      '2d: string in the third',
      () => [
        [0, 1],
        [1, 2],
        [3, 'x'],
        [5, 6],
      ],
    ],
    [
      '2d: string in the fourth',
      () => [
        [0, 1],
        [1, 2],
        [3, 4],
        [5, 'y'],
      ],
    ],
    [
      '3d: string in the first',
      () => [
        ['a', 1, 1],
        [1, 2, 1],
        [3, 4, 1],
        [5, 6, 1],
      ],
    ],
    [
      '3d: string in the second',
      () => [
        [0, 1, 1],
        ['a', 2, 1],
        [3, 4, 1],
        [5, 6, 1],
      ],
    ],
    [
      '3d: string in the third',
      () => [
        [0, 1, 1],
        [1, 2, 1],
        [3, 'x', 1],
        [5, 6, 1],
      ],
    ],
    [
      '3d: string in the fourth',
      () => [
        [0, 1, 1],
        [1, 2, 1],
        [3, 4, 1],
        [5, 'y', 1],
      ],
    ],
    [
      '2d first, 3d second',
      () => [
        [0, 1],
        [1, 2, 3],
        [3, 4],
        [5, 6],
      ],
    ],
    [
      '3d first, 2d second',
      () => [
        [0, 1, 2],
        [1, 2],
        [3, 4, 5],
        [5, 6, 7],
      ],
    ],
    [
      '4d points',
      () => [
        [0, 1, 2, 3],
        [1, 2, 3, 4],
        [3, 4, 5, 6],
        [5, 6, 7, 8],
      ],
    ],
    ['1d points', () => [[0], [1], [3], [5]]],
    ['1 x 1 rows', () => [[[1]], [[2]], [[3]], [[4]]]],
    ['empty arrays', () => [[], [], [], []]],
    [
      'plane: 2d first point',
      () => [
        [1, 0],
        [4, -2, 2],
        [1, 1, 1, 6],
      ],
    ],
    [
      'plane: 2d second point',
      () => [
        [1, 0, 1],
        [4, -2],
        [1, 1, 1, 6],
      ],
    ],
    [
      'plane: three coefficients',
      () => [
        [2, 0, 1],
        [1, 1, 1],
        [5, 1, 10],
      ],
    ],
    [
      'plane: string in the first point',
      () => [
        [1, 0, 'a'],
        [4, -2, 2],
        [1, 1, 1, 6],
      ],
    ],
    [
      'plane: string in the coefficients',
      () => [
        [1, 0, 1],
        [4, -2, 2],
        [1, 1, 'q', 6],
      ],
    ],
    ['plane: empty arrays', () => [[], [], []]],
    [
      'numeric strings',
      () => [
        ['0', '0'],
        ['10', '10'],
        ['10', '0'],
        ['0', '10'],
      ],
    ],
    [
      'Unit coordinates',
      (m) =>
        [
          [0, 0],
          [10, 10],
          [10, 0],
          [0, 10],
        ].map((p) => p.map((x) => m.unit(`${x} m`))),
    ],
    // mathjs `isNumeric` maps over an array, and the array of booleans is truthy: the points
    // pass the validation and the first scalar product rejects them.
    [
      '2 x 2 matrices',
      (m) =>
        [1, 2, 3, 4].map(() =>
          m.matrix([
            [1, 2],
            [3, 4],
          ])
        ),
    ],
    [
      '2 x 2 arrays',
      () =>
        [1, 2, 3, 4].map(() => [
          [1, 2],
          [3, 4],
        ]),
    ],
    [
      'booleans',
      () => [
        [true, false],
        [10, 7],
        [10, 0],
        [0, 10],
      ],
    ],
    [
      'plane: booleans',
      () => [
        [true, false, true],
        [4, -2, 2],
        [1, 1, 1, 6],
      ],
    ],
  ];
  return wrong.map(([label, args]) => ({ fn: 'intersect', label, args }));
}

/** Arguments of a wrong type at each position: the `actual:` label of the typed error. */
function wrongArgumentLabels(): Case[] {
  const values: [string, unknown][] = [
    ['an identifier string', 'abc'],
    ['an identifier with a digit', 'a1'],
    ['a string that starts with a digit', '1a'],
    ['an empty string', ''],
    ['a string with a space', ' x'],
    ['a non-ASCII letter', 'é'],
    ['null', null],
    ['undefined', undefined],
    ['true', true],
    ['false', false],
    ['NaN', NaN],
    ['Infinity', Infinity],
    ['-Infinity', -Infinity],
    ['an integer', 1],
    ['a decimal', 0.5],
    ['a bigint', 7n],
    ['a function', () => 1],
  ];
  const cases: Case[] = [];
  for (const [label, v] of values) {
    cases.push(
      { fn: 'distance', label: `${label} alone`, args: () => [v] },
      { fn: 'distance', label: `${label} first`, args: () => [v, [1, 2]] },
      { fn: 'distance', label: `${label} second`, args: () => [[1, 2], v] },
      { fn: 'distance', label: `${label} third`, args: () => [[1, 2], [3, 4], v] },
      { fn: 'intersect', label: `${label} first`, args: () => [v, [1, 2], [3, 4], [5, 6]] },
      { fn: 'intersect', label: `${label} fourth`, args: () => [[0, 0], [1, 2], [3, 4], v] },
      { fn: 'intersect', label: `${label} as the plane`, args: () => [[0, 0, 0], [1, 2, 3], v] },
      // as a coordinate
      {
        fn: 'distance',
        label: `${label} as a coordinate`,
        args: () => [
          [v, 0],
          [1, 2],
        ],
      },
      {
        fn: 'distance',
        label: `${label} as an object value`,
        args: () => [
          { pointOneX: v, pointOneY: 0 },
          { pointTwoX: 1, pointTwoY: 2 },
        ],
      },
      {
        fn: 'intersect',
        label: `${label} as a 2d coordinate`,
        args: () => [
          [v, 0],
          [1, 2],
          [3, 4],
          [5, 6],
        ],
      },
      {
        fn: 'intersect',
        label: `${label} as a 3d coordinate`,
        args: () => [
          [0, 0, 1],
          [1, 2, v],
          [3, 4, 0],
          [5, 6, 1],
        ],
      },
      {
        fn: 'intersect',
        label: `${label} as a plane coefficient`,
        args: () => [
          [0, 0, 1],
          [1, 2, 3],
          [3, 4, 0, v],
        ],
      }
    );
  }
  return cases;
}

const EXPRESSIONS: string[] = [
  'distance([3, 5], [10, 1])',
  'distance([1, 2, 3], [-2, -3, -4])',
  'distance([1, 2], [4, 6])',
  'distance([[0,2],[-2,0],[0,2]])',
  'distance([[1,2,4],[1,2,6],[8,1,3]])',
  'distance({pointOneX: 0, pointOneY: 0}, {pointTwoX: 10, pointTwoY: 10})',
  'distance({pointOneX: 4, pointOneY: 5, pointOneZ: 8}, {pointTwoX: 2, pointTwoY: 7, pointTwoZ: 10})',
  'distance([0.23, -0.1240], [-0.232, 13.292], [-0.34, 0.346])',
  'distance({pointX: 1, pointY: 4}, {lineOnePtX: 6, lineOnePtY: 3}, {lineTwoPtX: 2, lineTwoPtY: 8})',
  'distance([0.1123, -0.242], [0.1316, -0.2421, 0.122135])',
  'distance({pointX: 10, pointY: 10}, {xCoeffLine: 8, yCoeffLine: 1, constant: 3})',
  'distance([2, 3, 1], [1, 1, 2, 5, 0, 1])',
  'distance({pointX: 2, pointY: 3, pointZ: 1}, {x0: 1, y0: 1, z0: 2, a: 5, b: 0, c: 1})',
  'distance([10, 2, -5, 13, -6, 12, 0, 16, 8], [1, 11, 4, 4, 3, 3, -9, 7, 17])',
  'distance(1, 2)',
  'distance(bignumber(1), 2)',
  'distance([1, 2])',
  'intersect([0, 0], [10, 10], [10, 0], [0, 10])',
  'intersect([0, 0, 0], [10, 10, 0], [10, 0, 0], [0, 10, 0])',
  'intersect([1, 0, 1],  [4, -2, 2], [1, 1, 1, 6])',
  'intersect([0, 0], [1, 1], [0, 1], [1, 2])',
  'intersect([1, 2], [3, 4])',
];
const expressionCases = (): Case[] =>
  EXPRESSIONS.map((expression) => ({
    fn: 'evaluate',
    label: expression,
    args: () => [expression],
  }));

describe('#1792 oracle sweep: distance equals mathjs 15.3.0', () => {
  it('between two points, in every input shape', () => {
    expectParity(distancePointPoint());
  });
  it('between a point and a line, in every input shape', () => {
    expectParity(distancePointLine());
  });
  it('pairwise over a list of points', () => {
    expectParity(distancePairwise());
  });
  it('throws the mathjs error for a wrong arity or a wrong shape', () => {
    expectParity(distanceErrors());
  });
});

describe('#1792 oracle sweep: intersect equals mathjs 15.3.0', () => {
  it('of two 2D lines: crossing, parallel, coincident, degenerate', () => {
    expectParity(intersectCases(LINES_2D, '2d'));
  });
  it('of two 3D lines: crossing, parallel, coincident, skew', () => {
    expectParity(intersectCases(LINES_3D, '3d'));
  });
  it('of a line and a plane, including the parallel line', () => {
    expectParity(intersectCases(LINE_PLANES, 'plane'));
  });
  it('throws the mathjs error for a wrong arity or a wrong shape', () => {
    expectParity(intersectErrors());
  });
});

describe('#1792 oracle sweep: the surface around the two functions', () => {
  it('labels the actual type of a wrong argument as mathjs does', () => {
    expectParity(wrongArgumentLabels());
  });

  it('through the expression parser', () => {
    expectParity(expressionCases());
  });

  const CONFIGS: object[] = [
    { relTol: 0.5 },
    { relTol: 0.5, absTol: 0.4 },
    { absTol: 0.05 },
    { relTol: 1e-3 },
    { number: 'BigNumber' },
    { number: 'BigNumber', precision: 32 },
    { number: 'Fraction' },
    { number: 'bigint' },
    { matrix: 'Array' },
    { predictable: true },
  ];
  const configCases = (): Case[] => {
    const calls: [string, Args][] = [
      // determinants and distances near each tolerance
      [
        '2d det 0.3',
        () => [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1.3],
        ],
      ],
      [
        '2d det 4e-4',
        () => [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1.0004],
        ],
      ],
      [
        '2d det 0.03',
        () => [
          [0, 0],
          [1, 0],
          [0, 0.04],
          [1, 0.01],
        ],
      ],
      [
        '3d gap 4e-4',
        () => [
          [0, 0, 0],
          [1, 1, 1],
          [1, 0, 0],
          [0, 1, 1.0004],
        ],
      ],
      [
        '3d gap 0.3',
        () => [
          [0, 0, 0],
          [1, 1, 1],
          [1, 0, 0],
          [0, 1, 1.3],
        ],
      ],
      [
        '2d matrices',
        (m) =>
          [
            [0, 0],
            [10, 10],
            [10, 0],
            [0, 10],
          ].map((p) => m.matrix(p)),
      ],
      [
        '2d BigNumber det 0.3',
        (m) =>
          [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1.3],
          ].map((p) => big(m, p)),
      ],
      [
        '3d BigNumber gap 4e-4',
        (m) =>
          [
            [0, 0, 0],
            [1, 1, 1],
            [1, 0, 0],
            [0, 1, 1.0004],
          ].map((p) => big(m, p)),
      ],
      [
        'plane',
        () => [
          [1, 0, 1],
          [4, -2, 2],
          [1, 1, 1, 6],
        ],
      ],
    ];
    const cases: Case[] = calls.map(([label, args]) => ({ fn: 'intersect', label, args }));
    cases.push(
      {
        fn: 'distance',
        label: 'numbers',
        args: () => [
          [1, 2],
          [3, 5],
        ],
      },
      { fn: 'distance', label: 'BigNumbers', args: (m) => [big(m, [1, 2]), big(m, [3, 5])] },
      {
        fn: 'distance',
        label: 'two points line',
        args: () => [
          [1, 4],
          [6, 3],
          [2, 8],
        ],
      },
      ...expressionCases()
    );
    return cases;
  };

  it('under each config passed to create', () => {
    for (const config of CONFIGS) {
      expectParity(configCases(), createOracle(config), createCompat(config));
    }
  });

  it('under each config set later with math.config', () => {
    for (const config of CONFIGS) {
      const o = createOracle();
      const c = createCompat();
      o.config(config);
      c.config(config);
      expectParity(configCases(), o, c);
    }
  });

  it('through math.create(config) of an instance, as the upstream BigNumber tests do', () => {
    const config = { number: 'BigNumber', precision: 32 };
    expectParity(configCases(), asLib(oracle.create(config)), asLib(compat.create(config)));
  });

  it('as the named exports of the package', () => {
    const every = [
      ...distancePointPoint(),
      ...distancePointLine(),
      ...distancePairwise(),
      ...distanceErrors(),
      ...intersectCases(LINES_2D, '2d'),
      ...intersectCases(LINES_3D, '3d'),
      ...intersectCases(LINE_PLANES, 'plane'),
      ...intersectErrors(),
      ...wrongArgumentLabels(),
    ];
    // The argument builders still take their matrices and scalars from the instances.
    const named = (lib: Lib, source: Lib): Lib =>
      asLib(
        new Proxy(lib, {
          get: (target, key) =>
            key === 'distance' || key === 'intersect'
              ? Reflect.get(source, key)
              : Reflect.get(target, key),
        })
      );
    expectParity(
      every.filter((_, i) => i % 7 === 0),
      named(oracle, asLib(mathjsNamed)),
      named(compat, asLib(compatNamed))
    );
  });

  it('through a chain', () => {
    const run = (m: Lib): unknown =>
      (m.chain([0, 0]) as { distance(p: number[]): { done(): unknown } }).distance([3, 4]).done();
    expect(run(compat)).toBe(run(oracle));
  });

  it('with the typed surface of mathjs: name and signatures', () => {
    for (const fn of ['distance', 'intersect']) {
      const surface = (m: Lib): unknown => ({
        name: m[fn].name,
        signatures: Object.keys(Reflect.get(m[fn], 'signatures') as object),
        typed: (m.typed as unknown as { isTypedFunction(f: unknown): boolean }).isTypedFunction(
          m[fn]
        ),
      });
      expect(surface(compat)).toEqual(surface(oracle));
      expect(surface(asLib(compatNamed))).toEqual(surface(asLib(mathjsNamed)));
    }
  });

  it('made at least 5,000 oracle comparisons in this file', () => {
    expect(comparisons).toBeGreaterThan(5000);
  });
});

/**
 * Cases where `intersect` differed from mathjs because a compat SCALAR function that it
 * calls differed from mathjs. mathjs builds `intersect` from the functions of its instance,
 * and so does compat, so the divergence was the scalar function's, shown by `cause`.
 * #1787 gave the scalar functions the dispatch of mathjs: the scalar call and `intersect`
 * both equal the oracle now.
 */
const SCALAR_DISPATCH: { label: string; args: Args; cause: [string, Args] }[] = [
  {
    label: 'Fraction and BigNumber coordinates (mathjs refuses the implicit conversion)',
    args: (m) => [
      [m.fraction(1, 2), m.bignumber(1)],
      [m.bignumber(3), m.fraction(7, 3)],
      [1, 0],
      [0, 1],
    ],
    cause: ['subtract', (m) => [m.fraction(1, 2), m.bignumber(3)]],
  },
  {
    label: 'plane with Fraction and BigNumber coordinates',
    args: (m) => [
      [m.fraction(1), 0, m.bignumber(1)],
      [4, -2, 2],
      [1, 1, 1, 6],
    ],
    cause: ['subtract', (m) => [m.fraction(5), m.bignumber(1)]],
  },
  {
    label: 'Fraction and number coordinates',
    args: (m) => [
      [m.fraction(1, 2), 1],
      [3, m.fraction(7, 3)],
      [1, 0],
      [0, 1.5],
    ],
    cause: ['addScalar', (m) => [m.fraction(1, 2), 1.5]],
  },
  {
    label: 'Fraction and bigint coordinates',
    args: (m) => [
      [1n, m.fraction(1, 3)],
      [10n, 7n],
      [10n, 0n],
      [0n, 10n],
    ],
    cause: ['subtract', (m) => [m.fraction(1, 3), 7n]],
  },
];

describe('#1792 scalar dispatch that #1787 aligned with mathjs', () => {
  for (const { label, args, cause } of SCALAR_DISPATCH) {
    it(`${label}: the scalar function and intersect equal the oracle`, () => {
      const [causeFn, causeArgs] = cause;
      expect(outcome(compat, causeFn, causeArgs)).toBe(outcome(oracle, causeFn, causeArgs));
      expect(outcome(compat, 'intersect', args)).toBe(outcome(oracle, 'intersect', args));
    });
  }
});

/**
 * Cases where `intersect` still differs from mathjs because a compat SCALAR function that it
 * calls differs from mathjs. Each entry must keep failing in both places: when the scalar
 * function is fixed, the entry fails this test and is removed.
 *
 * Since #1787 the one entry left throws the mathjs `DimensionError`, with the mathjs name
 * and message, in both places; it differs only in the class: the MathTS error framework's
 * `DimensionError` is its own constructor, where mathjs reports `RangeError` (the shape of
 * the error classes, #1773).
 */
const INHERITED: { label: string; args: Args; cause: [string, Args] }[] = [
  {
    label: 'a matrix as a coordinate',
    args: (m) => [
      [m.matrix([1]), 0],
      [10, 7],
      [10, 0],
      [0, 10],
    ],
    cause: [
      'subtract',
      (m) => [
        [m.matrix([1]), 0],
        [10, 7],
      ],
    ],
  },
];

describe('#1792 divergences inherited from compat scalar functions', () => {
  for (const { label, args, cause } of INHERITED) {
    it(`${label}: the scalar function differs, and so does intersect`, () => {
      const [causeFn, causeArgs] = cause;
      expect(outcome(compat, causeFn, causeArgs)).not.toBe(outcome(oracle, causeFn, causeArgs));
      expect(outcome(compat, 'intersect', args)).not.toBe(outcome(oracle, 'intersect', args));
    });
  }
});

/**
 * The assertions of the ten mathjs 15.3.0 unit tests that the issue lists as failing
 * (`test/unit-tests/function/geometry/{distance,intersect}.test.js`), transcribed. The
 * same function runs on the oracle, which proves the transcription.
 */
function upstreamAssertions(math: Lib): void {
  const matrix = (data: unknown): unknown => math.matrix(data);
  const fraction = (n: number, d: number): unknown => math.fraction(n, d);

  // distance: should calculate distance between two 3d points
  assert.strictEqual(math.distance([4, 5, 8], [2, 7, 9]), 3);
  assert.strictEqual(math.distance(matrix([0, 0, 0]), matrix([10, 10, 0])), 14.142135623730951);
  assert.strictEqual(
    math.distance(matrix([0.31, 0.2, -0.21]), [0.4234, -0.212, -0.2342]),
    0.42800607472324503
  );
  assert.strictEqual(
    math.distance([67435, 654667, 3545567], [53467, 34567, 654356]),
    2956995.1236931384
  );
  assert.strictEqual(
    math.distance([-21, -230, -2141], matrix([-1234, -3122, -1242])),
    3262.396971553278
  );
  assert.strictEqual(
    math.distance(
      { pointOneX: 4, pointOneY: 5, pointOneZ: 8 },
      { pointTwoX: 2, pointTwoY: 7, pointTwoZ: 9 }
    ),
    3
  );

  // distance: should calculate distance for all non-zero values
  assert.strictEqual(math.distance([1, 1], [10, 10]), 12.727922061357855);
  assert.strictEqual(math.distance([-1, -1], [10, 10]), 15.556349186104045);
  assert.strictEqual(math.distance(matrix([-1, 8]), [5, 10]), 6.324555320336759);
  assert.strictEqual(math.distance([-100, 60], [0, 500]), 451.22056690713913);
  assert.strictEqual(math.distance([-100.78, 60.04], [0.3, 500.09]), 451.5098768576386);
  assert.strictEqual(math.distance([74, -34, -0.5], matrix([34, 100, -4.33])), 139.89520685141431);
  assert.deepStrictEqual(math.distance([1, -1, -1], [2, 2, 0.1, 1, 2, 2]), 1.3437096247164249);

  // distance: should calculate pairwise distance between more than two 3D points accurately
  assert.deepStrictEqual(
    math.distance([
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]),
    [1, 1, 1, 1.4142135623730951, 1.4142135623730951, 1.4142135623730951]
  );
  assert.deepStrictEqual(
    math.distance([
      [1, 2, 4],
      [1, 2, 6],
      [8, 1, 3],
    ]),
    [2, 7.14142842854285, 7.681145747868608]
  );
  assert.deepStrictEqual(
    math.distance([
      [-41, 52, 24],
      [61, -28, 60],
      [-38, 11, 53],
    ]),
    [134.5362404707371, 50.309044912421065, 106.63489110042735]
  );
  assert.deepStrictEqual(
    math.distance([
      [3.1, 5.2, 4.5],
      [4.1, 0.2, 6.4],
      [-5.8, -4.1, 3021],
    ]),
    [5.441507144165116, 3016.5274654807968, 3014.6193225679426]
  );

  // intersect: should calculate the intersection point of two 2D lines
  assert.deepStrictEqual(math.intersect([0, 0], [10, 10], [10, 0], [0, 10]), [5, 5]);
  assert.deepStrictEqual(
    math.intersect(matrix([0, 0]), [10, 10], matrix([10, 0]), matrix([0, 10])),
    matrix([5, 5])
  );
  assert.deepStrictEqual(
    math.intersect(matrix([0, 0]), matrix([10, 10]), matrix([10, 0]), matrix([0, 10])),
    matrix([5, 5])
  );
  assert.deepStrictEqual(
    math.intersect([300, 90], [400, 97], [300, 130], [400, 125]),
    [633.3333333333334, 113.33333333333334]
  );

  // intersect: should calculate the intersection point of two 3D lines
  assert.deepStrictEqual(math.intersect([0, 0, 0], [10, 10, 0], [10, 0, 0], [0, 10, 0]), [5, 5, 0]);
  assert.deepStrictEqual(
    math.intersect(matrix([0, 0, 0]), [10, 10, 0], [10, 0, 0], matrix([0, 10, 0])),
    matrix([5, 5, 0])
  );
  assert.deepStrictEqual(
    math.intersect(matrix([0, 0, 0]), matrix([10, 10, 0]), matrix([10, 0, 0]), matrix([0, 10, 0])),
    matrix([5, 5, 0])
  );

  // intersect: should calculate the intersection point of a line and a plane
  assert.deepStrictEqual(math.intersect([1, 0, 1], [4, -2, 2], [1, 1, 1, 6]), [7, -4, 3]);
  assert.deepStrictEqual(
    math.intersect(matrix([1, 0, 1]), [4, -2, 2], matrix([1, 1, 1, 6])),
    matrix([7, -4, 3])
  );
  assert.deepStrictEqual(
    math.intersect(matrix([1, 0, 1]), matrix([4, -2, 2]), matrix([1, 1, 1, 6])),
    matrix([7, -4, 3])
  );

  // intersect: ... a line and a plane with plane coefficients other than (1, 1, 1)
  assert.deepStrictEqual(math.intersect([0, 30, 0], [0, 21, 0], [0, 9, 0, 0]), [0, 0, 0]);
  assert.deepStrictEqual(
    math.intersect(matrix([0, 30, 0]), [0, 21, 0], matrix([0, 9, 0, 0])),
    matrix([0, 0, 0])
  );
  assert.deepStrictEqual(
    math.intersect(matrix([0, 30, 0]), matrix([0, 21, 0]), matrix([0, 9, 0, 0])),
    matrix([0, 0, 0])
  );

  // intersect: should throw an error for incompatible parameter types
  assert.throws(
    () => math.intersect(2, 3, 6),
    /TypeError: Unexpected type of argument in function intersect/
  );
  assert.throws(
    () => math.intersect([2, 0, 1], [1, 1, 1], [5, 1, 10]),
    /TypeError: Array with 4 numbers expected as third argument/
  );
  assert.throws(
    () => math.intersect([], [], [], []),
    /TypeError: Arrays with two or three dimensional points expected/
  );
  assert.throws(
    () => math.intersect([2, 8, 9], 3, 6),
    /TypeError: Unexpected type of argument in function intersect/
  );
  assert.throws(
    () => math.intersect('a', 'b', 'c', 'd'),
    /TypeError: Unexpected type of argument in function intersect/
  );

  // intersect: should accept column and row vectors
  assert.deepStrictEqual(
    math.intersect(matrix([[0], [0]]), [[10, 10]], matrix([[10, 0]]), matrix([[0], [10]])),
    matrix([5, 5])
  );
  assert.deepStrictEqual(
    math.intersect(matrix([0, 0]), matrix([[10, 10]]), matrix([[10], [0]]), matrix([0, 10])),
    matrix([5, 5])
  );
  assert.deepStrictEqual(
    math.intersect(matrix([[0], [0], [0]]), [[10, 10, 0]], [10, 0, 0], matrix([0, 10, 0])),
    matrix([5, 5, 0])
  );
  assert.deepStrictEqual(
    math.intersect(matrix([[1, 0, 1]]), [4, -2, 2], matrix([[1], [1], [1], [6]])),
    matrix([7, -4, 3])
  );
  assert.deepStrictEqual(
    math.intersect(matrix([[1], [0], [1]]), matrix([4, -2, 2]), matrix([[1, 1, 1, 6]])),
    matrix([7, -4, 3])
  );

  // intersect: should calculate the intersection point if coordinates are fractions
  assert.deepStrictEqual(
    math.intersect(
      [fraction(1, 1), fraction(0, 1), fraction(1, 1)],
      [fraction(4, 1), fraction(-2, 1), fraction(2, 1)],
      [fraction(1, 1), fraction(1, 1), fraction(1, 1), fraction(6, 1)]
    ),
    [fraction(7, 1), fraction(-4, 1), fraction(3, 1)]
  );
  assert.deepStrictEqual(
    math.intersect(
      matrix([fraction(1, 1), fraction(0, 1), fraction(1, 1)]),
      [fraction(4, 1), fraction(-2, 1), fraction(2, 1)],
      matrix([fraction(1, 1), fraction(1, 1), fraction(1, 1), fraction(6, 1)])
    ),
    matrix([fraction(7, 1), fraction(-4, 1), fraction(3, 1)])
  );
}

describe('#1792 the ten mathjs 15.3.0 unit tests of the issue', () => {
  it('hold on mathjs itself (the transcription is right)', () => {
    expect(() => upstreamAssertions(oracle)).not.toThrow();
  });
  it('hold on the compat instance', () => {
    upstreamAssertions(compat);
  });
});

describe('#1792 helpers', () => {
  it('isMathjsIdentifierValue applies the mathjs identifier pattern to the string form', () => {
    expect(
      ['abc', 'a1', 'é', null, undefined, true, NaN, Infinity].map(isMathjsIdentifierValue)
    ).toEqual([true, true, true, true, true, true, true, true]);
    expect(
      ['1a', '', ' x', 1, 0.5, 7n, -Infinity, {}, [1], Symbol('s'), () => 1].map(
        isMathjsIdentifierValue
      )
    ).toEqual([false, false, false, false, false, false, false, false, false, false, false]);
    // A value whose string conversion throws is no identifier.
    expect(isMathjsIdentifierValue(Object.create(null))).toBe(false);
  });

  it('the typed-error boundary leaves other errors as they are', () => {
    const range = new RangeError('x');
    expect(distanceError([], range)).toBe(range);
    const other = new TypeError('Key names do not match');
    expect(distanceError([], other)).toBe(other);
    const plain = new TypeError(
      'Unexpected type of argument in function distance (expected: Array, actual: number, index: 0)'
    );
    // The label is already the mathjs label; the boundary adds the typed-function data.
    const same = distanceError([1], plain) as TypeError;
    expect(same.message).toBe(plain.message);
    expect(Reflect.get(same, 'data')).toMatchObject({ category: 'wrongType', actual: ['number'] });
    expect(distanceError([1], 'not an error')).toBe('not an error');
  });

  it('the typed-error boundary relabels and keeps the typed-error data', () => {
    const err = new TypeError(
      'Unexpected type of argument in function distance (expected: Array, actual: string, index: 0)'
    );
    Reflect.set(err, 'data', {
      category: 'wrongType',
      fn: 'distance',
      index: 0,
      actual: ['string'],
      expected: ['Array'],
    });
    const out = distanceError(['abc'], err) as TypeError;
    expect(out).not.toBe(err);
    expect(out.message).toBe(
      'Unexpected type of argument in function distance (expected: Array, actual: identifier | string, index: 0)'
    );
    expect(Reflect.get(out, 'data')).toEqual({
      category: 'wrongType',
      fn: 'distance',
      index: 0,
      actual: ['identifier', 'string'],
      expected: ['Array'],
    });
    // A nested function reports no value: only `undefined` and `null` are certain identifiers.
    const nested = (actual: string): string =>
      (
        distanceError(
          [],
          new TypeError(
            `Unexpected type of argument in function subtractScalar (expected: number, actual: ${actual}, index: 1)`
          )
        ) as TypeError
      ).message;
    expect(nested('undefined')).toContain('actual: identifier | undefined,');
    expect(nested('null')).toContain('actual: identifier | null,');
    expect(nested('string')).toContain('actual: string,');
  });

  it('createCompatGeometry reads relTol and its functions at call time', () => {
    const config: { relTol?: number } = {};
    const calls: string[] = [];
    const geometry = createCompatGeometry({
      config,
      scope: (name) => {
        calls.push(name);
        return compat[name];
      },
    });
    const run = geometry.intersect as unknown as Fn;
    expect(calls).toEqual([]);
    // det = 5e-7: above the default relTol, below 1e-3
    const args = [
      [0, 0],
      [1, 0],
      [0, 1e-3],
      [1, 1e-3 + 5e-7],
    ];
    expect(run(...args)).not.toBeNull();
    expect(calls).toContain('multiplyScalar');
    config.relTol = 1e-3;
    expect(run(...args)).toBeNull();
  });
});
