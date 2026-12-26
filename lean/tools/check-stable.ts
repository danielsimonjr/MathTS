/** Compare stable reductions with the logical Float.Model kernels. */
import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import {
  neumaierSum,
  norm2,
  pairwiseSum,
  pairwiseSumChecked,
} from '../../core/src/numeric/stable.js';

const buffer = new DataView(new ArrayBuffer(8));
function word(x: number): bigint {
  buffer.setFloat64(0, x);
  return buffer.getBigUint64(0);
}

function bits(x: number): string {
  return Number.isNaN(x) ? 'NaN' : word(x).toString(16).padStart(16, '0');
}

const requests: string[] = [];
const expected: string[] = [];
function sample(xs: number[], start = 0, end = xs.length, shift = 0) {
  requests.push([start, end, word(shift), ...xs.map(word)].join(' '));
  const checked = pairwiseSumChecked(xs);
  assert.notEqual(checked, undefined);
  expected.push(
    [pairwiseSum(xs), checked!, pairwiseSum(xs, start, end, shift), neumaierSum(xs), norm2(xs)]
      .map(bits)
      .join(' ')
  );
}

let seed = 3037;
function next() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return (seed - 2 ** 31) * 2 ** ((seed % 121) - 60);
}

for (const n of [
  0, 1, 7, 8, 9, 15, 16, 17, 119, 120, 121, 127, 128, 129, 135, 136, 137, 255, 256, 257, 1000,
  10000,
]) {
  const xs = Array.from({ length: n }, next);
  sample(xs, Math.min(2, n), Math.max(Math.min(2, n), n - 1), 0.1);
}
for (const xs of [
  [1e16, 1, -1e16],
  [1e200, 1e200, 1e200, 1e200],
  [1e-200, 1e-200, 1e-200, 1e-200],
  [3, 4],
  [0, -0],
  [-0],
  [-0, Number.MIN_VALUE],
  [Number.MAX_VALUE, Number.MIN_VALUE],
  [Number.MAX_VALUE, Number.MAX_VALUE],
  [Number.MIN_VALUE, Number.MIN_VALUE],
  [NaN],
  [Infinity, NaN],
  [NaN, -Infinity],
  [Infinity, -Infinity],
  [1, -Infinity],
  [1, NaN],
])
  sample(xs);
sample([100, 1, 2, 3, 100], 1, 4);
sample([0, -0, -0], 0, 3, -0);

const x = 8927481135601791 * 2 ** 971;
const y = 1195708571551120 * 2 ** 971;
sample([x, y]);
sample([-y, -x]);
sample([x + 2 ** 971, y]);

// Isolate the JavaScript split at the first signed-shift boundary. Never
// allocate a 2^31-element array or recurse with a negative split.
for (const n of [129, 136, 257, 2 ** 31 - 1, 2 ** 31]) {
  const half = Math.floor(n / 16) * 8;
  assert.equal(BigInt(half), (BigInt(n) / 16n) * 8n);
}

const reply = execFileSync(
  'lean',
  ['-DwarningAsError=true', '--run', 'lean/tools/StableFixtures.lean'],
  {
    input: requests.join('\n') + '\n',
    encoding: 'utf8',
    timeout: 90000,
  }
);
const lines = reply.trim().split('\n');
assert.equal(lines.length, expected.length);
lines.forEach((line, i) =>
  assert.equal(line, expected[i], 'stable reduction case ' + i + ' (seed 3037)')
);
console.log('Matched ' + 5 * lines.length + ' stable reductions against Float.Model (seed 3037).');
