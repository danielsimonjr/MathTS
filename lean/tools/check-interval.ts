/** Check the rounding hypotheses, exact rational corner bounds and binary64 endpoints. */
import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import {
  CenteredInterval,
  Interval,
} from '../../functions/src/numeric/elementwise-and-fitting/interval.js';

const buffer = new DataView(new ArrayBuffer(8));
function word(x: number): bigint {
  buffer.setFloat64(0, x);
  return buffer.getBigUint64(0);
}
function hex(x: number): string {
  return word(x).toString(16).padStart(16, '0');
}
function bits(x: Interval): string {
  return hex(x.lo) + ' ' + hex(x.hi);
}

const requests: string[] = [];
const expected: string[] = [];
function sample(a: Interval, b: Interval) {
  requests.push([a.lo, a.hi, b.lo, b.hi].map(word).join(' '));
  const { center, radius } = CenteredInterval.fromInterval(a);
  expected.push(
    [
      bits(a.add(b)),
      bits(a.sub(b)),
      bits(a.mul(b)),
      b.contains(0) ? '-' : bits(a.div(b)),
      a.lo < 0 ? '-' : bits(a.sqrt()),
      hex(center),
      hex(radius),
      bits(new CenteredInterval(center, radius).toInterval()),
    ].join(' ')
  );
}

const tiny = Number.MIN_VALUE;
const largest = Number.MAX_VALUE;
const normal = 2 ** -1022;
const edge = [
  0,
  tiny,
  normal - tiny,
  normal,
  normal + tiny,
  0.5,
  1 - Number.EPSILON / 2,
  1,
  1 + Number.EPSILON,
  2,
  1e308,
  largest,
];
const values = edge.flatMap((x) => [x, -x]);
for (const x of values) for (const y of values) sample(new Interval(x, x), new Interval(y, y));

let seed = 3038;
function nextWord() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed;
}
function finite(): number {
  for (;;) {
    buffer.setUint32(0, nextWord());
    buffer.setUint32(4, nextWord());
    const x = buffer.getFloat64(0);
    if (Number.isFinite(x)) return x;
  }
}
function pair(x: number, y: number) {
  return new Interval(Math.min(x, y), Math.max(x, y));
}
for (let i = 0; i < 512; i++) sample(pair(finite(), finite()), pair(finite(), finite()));
for (const a of [
  pair(-largest, largest),
  pair(-tiny, tiny),
  pair(tiny, normal),
  pair(-largest, tiny),
  pair(1, 1 + Number.EPSILON),
]) {
  sample(a, pair(-1, 1));
  sample(a, pair(-largest, -tiny));
}

const reply = execFileSync(
  'lean',
  ['-DwarningAsError=true', '--run', 'lean/tools/IntervalFixtures.lean'],
  { input: requests.join('\n') + '\n', encoding: 'utf8', timeout: 180000 }
);
const lines = reply.trim().split('\n');
assert.equal(lines.length, expected.length);
lines.forEach((line, i) => assert.equal(line, expected[i], 'interval case ' + i + ' (seed 3038)'));
console.log(
  'Matched ' +
    lines.length +
    ' interval pairs and checked local rounding and rational enclosure (seed 3038).'
);
