/**
 * Isolated Node gate for #735: create(all).add(a, b) vs mathjs, two numbers per call.
 * Limit, round counts and process counts: tools/test/wall-clock-gates.json ("compat-add").
 * stdout: one JSON line, see reportGate. The runner starts this script in several fresh
 * processes and decides on the median of their ratios (#2757): the noise between processes
 * is larger than the noise between the rounds of one process.
 */
import { create, all } from '../../dist/index.js';
import { create as mjCreate, all as mjAll } from 'mathjs';
import {
  loadGateConfig,
  reportGate,
  wallClockAbGate,
} from '../../../tools/test/wall-clock-perf-gate.mjs';

const gate = loadGateConfig('compat-add');
const mt = create(all);
const mj = mjCreate(mjAll);
// 5_000 adds finish inside the performance.now() quantum. A million calls
// puts each sample in the millisecond range.
const n = 1_000_000;

// Varying finite operands, the same for both arms: constant arguments let the JIT fold
// work that a real call does. The length is a power of two, so `i & MASK` indexes it.
const SIZE = 4096;
const MASK = SIZE - 1;
const xs = new Float64Array(SIZE);
const ys = new Float64Array(SIZE);
for (let i = 0; i < SIZE; i++) {
  xs[i] = ((i * 0.37) % 17) - 8;
  ys[i] = ((i * 1.13) % 23) - 11;
}

// Every result is consumed: summed, returned and stored in `sink`, so no call is dead code.
let sink = 0;
const sums = { baseline: NaN, candidate: NaN };

// Each arm has its own loop. One loop shared by both arms (`loop(body)`) has one `body()`
// call site that sees two callees, and its ratio then measures V8's compile state of that
// site rather than add (#2757). The two loops are written out the same way on purpose.
function mathjsLoop() {
  let acc = 0;
  for (let i = 0; i < n; i++) acc += mj.add(xs[i & MASK], ys[i & MASK]);
  return acc;
}
function compatLoop() {
  let acc = 0;
  for (let i = 0; i < n; i++) acc += mt.add(xs[i & MASK], ys[i & MASK]);
  return acc;
}

const baseline = () => {
  sums.baseline = mathjsLoop();
  sink += sums.baseline;
};
const candidate = () => {
  sums.candidate = compatLoop();
  sink += sums.candidate;
};

const parity = mt.add(1, 2);
if (parity !== mj.add(1, 2)) throw new Error(`compat-add parity: add(1, 2) is ${parity}`);

const result = wallClockAbGate(baseline, candidate, {
  ...gate,
  skipSymmetricWarmup: true,
  fullWarmupPairs: 4,
});

// The A/A control runs the baseline as both arms, so only the baseline sum is set then.
if (!result.aa && sums.candidate !== sums.baseline) {
  throw new Error(`compat-add sums differ: compat ${sums.candidate}, mathjs ${sums.baseline}`);
}

reportGate(gate, result, { parity, checksum: sums.baseline, sink: Number.isFinite(sink) });
