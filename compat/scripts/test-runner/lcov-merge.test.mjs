import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeLcov } from './lcov-merge.mjs';
import { parseLcovLineTotals } from '../../../tools/test/check-coverage-floors.mjs';

const a = [
  'TN:',
  'SF:src/a.ts',
  'FN:1,f',
  'FNDA:0,f',
  'FNF:1',
  'FNH:0',
  'DA:1,0',
  'DA:2,3',
  'DA:3,0',
  'LF:3',
  'LH:1',
  'BRDA:2,0,0,-',
  'BRDA:2,0,1,1',
  'BRF:2',
  'BRH:1',
  'end_of_record',
  'TN:',
  'SF:src/only-a.ts',
  'DA:1,1',
  'LF:1',
  'LH:1',
  'end_of_record',
].join('\n');

const b = [
  'TN:',
  'SF:src/a.ts',
  'FN:1,f',
  'FNDA:2,f',
  'FNF:1',
  'FNH:1',
  'DA:1,1',
  'DA:2,0',
  'DA:3,0',
  'LF:3',
  'LH:1',
  'BRDA:2,0,0,4',
  'BRDA:2,0,1,-',
  'BRF:2',
  'BRH:1',
  'end_of_record',
  'TN:',
  'SF:src/only-b.ts',
  'DA:1,0',
  'DA:2,0',
  'LF:2',
  'LH:0',
  'end_of_record',
].join('\r\n');

test('sums DA hits per file and line, and computes LF and LH again', () => {
  const merged = mergeLcov([a, b]);
  const block = merged.split('end_of_record')[0];
  assert.match(block, /DA:1,1\nDA:2,3\nDA:3,0\nLF:3\nLH:2/);
  assert.deepEqual(parseLcovLineTotals(merged), { lf: 6, lh: 3 });
});

test('sums FNDA and BRDA, and keeps one FN per function', () => {
  const block = mergeLcov([a, b]).split('end_of_record')[0];
  assert.equal(block.match(/^FN:/gm)?.length, 1);
  assert.match(block, /FNDA:2,f\nFNF:1\nFNH:1/);
  assert.match(block, /BRDA:2,0,0,4\nBRDA:2,0,1,1\nBRF:2\nBRH:2/);
});

test('keeps files that only one report has', () => {
  const merged = mergeLcov([a, b]);
  assert.deepEqual(
    [...merged.matchAll(/^SF:(.*)$/gm)].map((m) => m[1]),
    ['src/a.ts', 'src/only-a.ts', 'src/only-b.ts']
  );
});

test('a single report keeps its totals', () => {
  assert.deepEqual(parseLcovLineTotals(mergeLcov([a])), parseLcovLineTotals(a));
});

test('a branch that no batch ran stays "-"', () => {
  const merged = mergeLcov([a, a]);
  assert.match(merged, /BRDA:2,0,0,-/);
});

test('a negative branch count is no hit, and a negative line count is an error', () => {
  const report = (n) => `SF:x\nDA:1,1\nBRDA:1,0,1,${n}\nend_of_record`;
  assert.match(mergeLcov([report(-1), report(0)]), /BRDA:1,0,1,0\nBRF:1\nBRH:0/);
  assert.match(mergeLcov([report(-1), report(2)]), /BRDA:1,0,1,2\nBRF:1\nBRH:1/);
  assert.throws(() => mergeLcov(['SF:x\nDA:1,-1\nend_of_record']), /bad count/);
});

test('rejects an unknown record kind and a bad count', () => {
  assert.throws(() => mergeLcov(['SF:x\nXX:1\nend_of_record']), /unknown record kind/);
  assert.throws(() => mergeLcov(['SF:x\nDA:1,abc\nend_of_record']), /bad count/);
  assert.throws(() => mergeLcov(['DA:1,1']), /outside an SF block/);
});

test('FNF and FNH totals with no FN records (the bun form) are dropped', () => {
  const r1 = 'SF:x\nFNF:4\nFNH:1\nDA:1,1\nLF:1\nLH:1\nend_of_record';
  const r2 = 'SF:x\nFNF:4\nFNH:3\nDA:1,0\nLF:1\nLH:0\nend_of_record';
  const merged = mergeLcov([r1, r2]);
  assert.doesNotMatch(merged, /^FN/m);
  assert.match(merged, /DA:1,1\nLF:1\nLH:1\n/);
});

test('no input gives an empty report', () => {
  assert.equal(mergeLcov([]), '');
});
