import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { format } from 'prettier';
import { Fraction } from '@danielsimonjr/mathts-core';
import { reviewTypes } from './type-map.mjs';
import { extract } from './extract.mjs';
// Import only a checked-in, reviewed module. Never execute dynamically generated code.
import * as data from '../../tests/fixtures/mapped.ts';

const read = (name) =>
  readFileSync(new URL('../../tests/fixtures/' + name, import.meta.url), 'utf8');
const json = read('lean-types.json');
const fixture = JSON.parse(json);
const provenance = {
  repository: 'https://github.com/danielsimonjr/MathTS',
  commit: 'working tree',
  license: 'MIT',
};
const selected = ['envelope', 'words', 'signed', 'restricted', 'impossible', 'zero', 'nested'].map(
  (name) => 'TypeFixture.' + name
);
const generated = reviewTypes(json, selected, provenance);
assert.equal(
  await format(generated, {
    parser: 'typescript',
    singleQuote: true,
    trailingComma: 'es5',
    printWidth: 100,
  }),
  read('mapped.ts')
);
assert.ok(Object.keys(data).every((key) => /^is(Args|Data|Result)\d+$/.test(key)));

const packet = {
  count: 0n,
  delta: -3n,
  scale: new Fraction(1n, 2n),
  name: 'Σ🦆',
  symbol: '🦆',
  active: false,
};
assert.ok(data.isData0(packet));
for (const bad of [
  { count: -1n },
  { delta: 0 },
  { scale: { numerator: 1n, denominator: 2n } },
  { symbol: '' },
  { symbol: 'ab' },
  { name: '\ud800' },
  { name: 'a'.repeat(65537) },
  { active: 1 },
]) {
  assert.ok(!data.isData0({ ...packet, ...bad }));
}
assert.ok(!data.isData0(Object.create(packet)));
assert.ok(
  !data.isData0({
    ...packet,
    get count() {
      throw new Error('unexpected accessor');
    },
  })
);
const event = { tag: 'packet', args: [packet] };
assert.ok(data.isData1(event));
assert.ok(data.isData1({ tag: 'empty', args: [] }));
assert.ok(!data.isData1({ tag: 'empty', args: [1] }));
assert.ok(!data.isData1({ tag: 'other', args: [] }));
assert.ok(data.isData1({ tag: 'update', args: [16n, 511n] }));
for (const args of [
  [17n, 511n],
  [16n, 512n],
  [0n, -1n],
  [-1n, 0n],
])
  assert.ok(!data.isData1({ tag: 'update', args }));
assert.ok(data.isResult0([[[[event, (1n << 64n) - 1n]]]]));
assert.ok(!data.isResult0([[[[event, 1n << 64n]]]]));
assert.ok(!data.isResult0([new Array(2)]));
assert.ok(!data.isResult0([Array(4096).fill([])]));
for (const x of [[], [[]], [[true]], [[false]]]) assert.ok(data.isResult6(x));
for (const x of [null, [undefined], [false], [[], []], [[1]]]) assert.ok(!data.isResult6(x));

for (const [check, signed] of [
  [data.isResult1, false],
  [data.isResult2, true],
]) {
  for (const [i, w] of [8n, 16n, 32n, 64n].entries()) {
    const hi = 1n << (signed ? w - 1n : w);
    const lo = signed ? -hi : 0n;
    for (const n of [lo - 1n, lo, hi - 1n, hi, 0]) {
      const parts = [0n, 0n, 0n, 0n];
      parts[i] = n;
      const [a, b, c, d] = parts;
      assert.equal(check([a, [b, [c, d]]]), typeof n === 'bigint' && lo <= n && n < hi);
    }
  }
}
assert.ok(data.isArgs3([7n]) && !data.isArgs3([-1n]) && !data.isArgs3([8n]));
assert.ok(data.isResult3(false) && data.isResult4(true));
assert.ok(!data.isArgs4([0n]) && !data.isArgs4([-1n]));
assert.ok(data.isResult5(0n) && !data.isResult5(1n));
for (const [name, reason] of [
  ['dependent', /literal/],
  ['Loop', /recursive/],
  ['Event.update', /signature/],
  ['missing', /missing/],
]) {
  assert.throws(() => reviewTypes(json, ['TypeFixture.' + name], provenance), reason);
}
function reject(name, change, expected) {
  const input = JSON.parse(json);
  change(input.declarations.find((d) => d.name === 'TypeFixture.' + name));
  assert.throws(() => reviewTypes(JSON.stringify(input), selected, provenance), expected);
}
reject(
  'Packet.mk',
  (d) => {
    d.type.name = 'x; injected()';
  },
  /unsafe field/
);
reject(
  'Packet',
  (d) => {
    d.fields.reverse();
  },
  /structure fields/
);
reject(
  'Event',
  (d) => {
    d.constructors.push(d.constructors[0]);
  },
  /duplicate constructor/
);
reject(
  'Event.packet',
  (d) => {
    d.type.body.name = 'TypeFixture.Packet';
  },
  /constructor result/
);
reject(
  'envelope',
  (d) => {
    d.type.name = 'Custom';
  },
  /unknown type Custom/
);
reject(
  'restricted',
  (d) => {
    d.type.domain.args[1].body.args[1].name = 'custom';
  },
  /strict upper bound/
);
reject(
  'restricted',
  (d) => {
    d.type.hypothesis = true;
  },
  /guarded/
);
reject(
  'zero',
  (d) => {
    d.type.args[0].args[2].name = 'untrusted';
  },
  /Nat instance/
);
reject(
  'zero',
  (d) => {
    const e = d.type.args[0];
    e.args[1].value = e.args[2].args[0].value = '257';
    e.argumentTypes[2] = e.args[2].resultType = 'OfNat Nat 257';
  },
  /256 bits/
);
assert.ok(
  !reviewTypes(json, selected, { ...provenance, commit: 'a\nalert(1)\u2028*/' }).includes(
    '\nalert('
  )
);
assert.throws(() => reviewTypes(json, Array(65).fill(selected[0]), provenance), /selection/);

if (process.argv.includes('--live')) {
  const fresh = extract({
    module: 'TypeFixture',
    decl: fixture.declarations.map((d) => d.name).join(','),
  });
  assert.deepEqual(JSON.parse(JSON.stringify(fresh)), fixture);
  console.log('Matched the compiled Lean 4.37.1 type fixture.');
}
console.log('Checked seven signatures, two named types and rejection cases.');
