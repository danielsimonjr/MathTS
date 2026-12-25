/**
 * Scratch helper: evaluate example snippets in the doc-test scope.
 * Usage: node .tmp-eval.mjs <snippets.json>
 * snippets.json = [{ id, code }]; a statement ending in `// =>` captures its value.
 * Prints one JSON line per snippet: { id, ok:true, results:[...] } or { id, ok:false, error }.
 */
import { readFileSync } from 'node:fs';
import * as trig from '@danielsimonjr/mathts-trigonometry';
import * as trigInternal from '@danielsimonjr/mathts-trigonometry/internal';
import * as geo from '@danielsimonjr/mathts-geometry';
import * as geoInternal from '@danielsimonjr/mathts-geometry/internal';
import * as arithmetic from '@danielsimonjr/mathts-arithmetic';
import * as functions from '@danielsimonjr/mathts-functions';
import * as core from '@danielsimonjr/mathts-core';
import * as coreInternal from '@danielsimonjr/mathts-core/internal';
import * as coreFactorySubstrate from '@danielsimonjr/mathts-core/factory-substrate';
import * as coreSpecial from '@danielsimonjr/mathts-core/special';
import * as statistics from '@danielsimonjr/mathts-statistics';
import * as mx from '@danielsimonjr/mathts-matrix';
import * as expr from '@danielsimonjr/mathts-expression';
import { BigNumber, Complex, Fraction, mathTyped as typed } from '@danielsimonjr/mathts-core';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';

const trigFactories = Object.fromEntries(
  Object.entries(trigInternal).filter(([name]) => name.startsWith('create'))
);

const scope = {
  ...coreInternal,
  ...coreFactorySubstrate,
  ...coreSpecial,
  ...core,
  ...expr,
  ...functions,
  ...trig,
  ...geo,
  ...statistics,
  ...trigFactories,
  ...arithmetic,
  ...geoInternal,
  ...mx,
  DenseMatrix,
  SparseMatrix,
  BigNumber,
  Complex,
  Fraction,
  typed,
};

function deep(value, depth = 0) {
  if (value === null || value === undefined) return String(value);
  if (typeof value !== 'object') return value;
  if (depth > 3) return String(value);
  if (Array.isArray(value)) return value.map((v) => deep(v, depth + 1));
  if (typeof value.toJSON === 'function') {
    try {
      return deep(value.toJSON(), depth + 1);
    } catch {
      /* fall through */
    }
  }
  const plain = {};
  const keys = typeof value === 'object' ? Object.keys(value) : [];
  for (const k of keys.slice(0, 40)) {
    try {
      plain[k] = deep(value[k], depth + 1);
    } catch {
      plain[k] = String(value[k]);
    }
  }
  return plain;
}

const snippets = JSON.parse(readFileSync(process.argv[2], 'utf8'));
for (const { id, code } of snippets) {
  try {
    const body = [];
    let pending = '';
    for (const raw of code.split('\n')) {
      const text = pending === '' ? raw : `${pending}\n${raw}`;
      if (/^\s*\.[A-Za-z]/.test(raw) && !text.includes('// =>')) {
        pending = text;
        continue;
      }
      const check = /^([\s\S]*?);\s*\/\/\s*=>\s*(.*)$/.exec(text);
      if (check) {
        body.push(`__results.push((${(check[1])}));`);
      } else if (text.trim() !== '') {
        body.push(text);
      }
      pending = '';
    }
    const values = new Function(
      '__scope',
      '__results',
      `with (__scope) {\n${body.join('\n')}\n}\nreturn __results;`
    )(scope, []);
    console.log(JSON.stringify({ id, ok: true, results: values.map((v) => deep(v)) }));
  } catch (err) {
    console.log(
      JSON.stringify({ id, ok: false, error: String(err && err.message ? err.message : err) })
    );
  }
}
