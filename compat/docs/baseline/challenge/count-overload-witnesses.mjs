#!/usr/bin/env node
/**
 * Re-count typed signature keys vs pinned overload witnesses, and check that
 * the pool tests compare against mathjs 15.3.0 (not only the shim).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '../../../..');
const parity = join(repo, 'compat/tests/parity');

function signatureKeys(lib) {
  const names = [];
  const keys = [];
  for (const [name, value] of Object.entries(lib)) {
    if (typeof value === 'function' && value.signatures && typeof value.signatures === 'object') {
      names.push(name);
      for (const key of Object.keys(value.signatures)) keys.push(`${name}(${key})`);
    }
  }
  return { names, keys };
}

const mathjsKeys = signatureKeys(mathjs);
const namedKeys = signatureKeys(compat);
const defaultKeys = signatureKeys(compat.default);
const created = compat.create(compat.all);
const createKeys = signatureKeys(created);

function keySet(list) {
  return new Set(list.keys);
}

function diff(a, b) {
  return [...a].filter((k) => !b.has(k)).sort();
}

const files = readdirSync(parity).filter((f) => f.endsWith('-overload-witnesses.json'));
let witnessKeys = [];
const byFile = {};
for (const file of files) {
  const data = JSON.parse(readFileSync(join(parity, file), 'utf8'));
  const pool = data.pool ?? data;
  const keys = Object.entries(pool).flatMap(([name, overloads]) =>
    Object.keys(overloads).map((key) => `${name}(${key})`)
  );
  byFile[file] = keys.length;
  witnessKeys.push(...keys);
}

const uniqueWitness = new Set(witnessKeys);
const mathjsSet = keySet(mathjsKeys);
const missingWitness = [...mathjsSet].filter((k) => !uniqueWitness.has(k)).sort();
const extraWitness = [...uniqueWitness].filter((k) => !mathjsSet.has(k)).sort();

const poolSrc = readFileSync(join(parity, 'named-instance-pool.test.ts'), 'utf8');
const comparesMathjs =
  /surfaces = \[mathjs, compat, compat.default]/.test(poolSrc) &&
  /expected = result\(mathjs\)/.test(poolSrc) &&
  /expect\(result\(compat\), label\)\.toBe\(expected\)/.test(poolSrc);

const out = {
  mathjsVersion: mathjs.version ?? mathjs.create(mathjs.all).version,
  typedFunctionCounts: {
    mathjs: mathjsKeys.names.length,
    named: namedKeys.names.length,
    default: defaultKeys.names.length,
    createAll: createKeys.names.length,
  },
  signatureKeyCounts: {
    mathjs: mathjsKeys.keys.length,
    named: namedKeys.keys.length,
    default: defaultKeys.keys.length,
    createAll: createKeys.keys.length,
  },
  keySetDiffs: {
    namedVsMathjs: diff(keySet(namedKeys), mathjsSet).length,
    defaultVsMathjs: diff(keySet(defaultKeys), mathjsSet).length,
    createVsMathjs: diff(keySet(createKeys), mathjsSet).length,
    mathjsVsNamed: diff(mathjsSet, keySet(namedKeys)).length,
  },
  witnesses: {
    jsonFiles: byFile,
    rawKeyOccurrences: witnessKeys.length,
    uniqueKeys: uniqueWitness.size,
    missingVsMathjs: missingWitness.length,
    extraVsMathjs: extraWitness.length,
    missingSample: missingWitness.slice(0, 12),
  },
  comparesAgainstRealMathjs: comparesMathjs,
  mathjsPackage: JSON.parse(readFileSync(join(repo, 'compat/package.json'), 'utf8'))
    .devDependencies.mathjs,
};

console.log(JSON.stringify(out, null, 2));
if (out.signatureKeyCounts.mathjs !== 2048) {
  console.error(`[challenge] mathjs signature key count is ${out.signatureKeyCounts.mathjs}, not 2048`);
  process.exitCode = 1;
}
if (uniqueWitness.size !== 1833) {
  console.error(`[challenge] unique witness keys ${uniqueWitness.size}, baseline claimed 1833`);
  process.exitCode = 1;
}
if (!comparesMathjs) {
  console.error('[challenge] named-instance-pool.test.ts does not pin mathjs as the expected value');
  process.exitCode = 1;
}
