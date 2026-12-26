/** Check the sandbox output before reporting the Mathlib tree sizes. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLeanExtraction } from '../../src/read/schema.ts';

const raw = readFileSync(0);
const data = parseLeanExtraction(raw.toString('utf8'));
assert.equal(data.leanVersion, '4.37.1');
assert.deepEqual(
  data.declarations.map((d) => [d.module, d.name, d.kind, d.status]),
  [
    ['Probe', 'ReaderProbe.twice', 'def', 'unchecked'],
    ['Probe', 'ReaderProbe.twice_def', 'theorem', 'unchecked'],
  ]
);
assert.ok(data.declarations[0].equations?.length);
const bytes = (value) => Buffer.byteLength(JSON.stringify(value));
console.log(
  JSON.stringify({
    output_bytes: raw.length,
    declarations: data.declarations.map((d) => ({
      name: d.name,
      type_bytes: bytes(d.type),
      equations_bytes: d.equations === null ? 0 : bytes(d.equations),
    })),
  })
);
