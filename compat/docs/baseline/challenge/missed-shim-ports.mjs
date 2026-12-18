#!/usr/bin/env node
/**
 * List compat source files that still port mathjs algorithms, versus the WP7 table.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '../../../src');

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, acc);
    else if (path.endsWith('.ts')) acc.push(path);
  }
  return acc;
}

const planned = new Set([
  'compat/src/mathjs-linalg/',
  'compat/src/mathjs-statistics.ts',
  'compat/src/mathjs-geometry-parity.ts',
  'compat/src/compat-matrix-model.ts',
  'compat/src/compat-sparse-matrix.ts',
  'compat/src/bignumber.ts',
  'compat/src/compat-bignumber-trig.ts',
  'compat/src/native-decimal-pow.ts',
  'compat/src/native-decimal-trig.ts',
]);

const hits = [];
for (const file of walk(src)) {
  const text = readFileSync(file, 'utf8');
  const rel = relative(join(src, '../..'), file).replaceAll('\\', '/');
  const reasons = [];
  if (/ported statement for statement/i.test(text)) reasons.push('statement-for-statement port');
  if (/Port of `complex\.js`/.test(text)) reasons.push('complex.js pow port');
  if (/The two-way scan preserves the MathJS ordering/.test(text)) reasons.push('partition-select port');
  if (/mathjs 15\.3\.0 `divide` and `pow`/.test(text)) reasons.push('divide/pow port');
  if (rel.includes('mathjs-linalg/typed.ts')) reasons.push('typed-function port');
  if (rel.includes('mathjs-dispatch-order.ts')) reasons.push('dispatch-order port');
  if (rel.includes('mathjs-solveode.ts')) reasons.push('solveODE adapter');
  if (rel.includes('mathjs-unit.ts')) reasons.push('unit table adapter');
  if (rel.includes('mathjs-complex')) reasons.push('complex class adapter');
  if (rel.includes('compat-sparse-construction.ts')) reasons.push('sparse construction');
  if (rel.includes('compat-dense-construction.ts')) reasons.push('dense construction');
  if (rel.endsWith('gamma.ts') && rel.includes('compat/src/gamma.ts')) reasons.push('gamma dispatcher');
  if (!reasons.length) continue;
  const covered = [...planned].some((p) => rel.startsWith(p) || rel === p);
  hits.push({ file: rel, reasons, inWp7Table: covered });
}

hits.sort((a, b) => a.file.localeCompare(b.file));
const missed = hits.filter((h) => !h.inWp7Table);
console.log(
  JSON.stringify(
    {
      portsFound: hits.length,
      inPlan: hits.filter((h) => h.inWp7Table).length,
      missedByWp7: missed,
    },
    null,
    2
  )
);
if (missed.length === 0) process.exitCode = 1;
