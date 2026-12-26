import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as api from '@danielsimonjr/mathts-lean';
import { checkLean, extractLean } from '@danielsimonjr/mathts-lean/node';

type Proposal = {
  operation: 'factor' | 'expand';
  input: string;
  result: string;
  name: string;
  source: string;
  statement: string;
  hypotheses: string[];
  variables: ReadonlyArray<{ name: string; lean: string }>;
};
type Report = {
  status: 'proved' | 'not proved' | 'timed out';
  statement: string;
  hypotheses: string[];
};
const verify: (claim: Proposal) => Promise<Report> = checkLean;
assert.equal('checkLean' in api, false);
assert.equal('extractLean' in api, false);
for (const operation of ['factor', 'expand'] as const) {
  const input = operation === 'factor' ? 'x^4 - 1' : '(x+1)^2';
  const claim: Proposal = api.leanCertificate(operation, input);
  assert.equal(claim.operation, operation);
  assert.equal(claim.input, input);
  assert.ok(claim.result.length && claim.name.length && claim.statement.length);
  assert.ok(claim.source.includes(claim.statement));
  assert.deepEqual(claim.hypotheses, []);
  assert.equal(claim.variables[0]?.name, 'x');
  assert.ok(claim.variables[0]?.lean);
  await assert.rejects(verify({ ...claim, result: '0' }), /reconstructed/);
  // Exercise the packaged replay module and toolchain pin without launching Lean.
  await assert.rejects(verify(claim), /LEAN_SYSROOT/);
}

const json = readFileSync('extract.json', 'utf8');
const reader: { names: string[]; toText(name: string): string } = api.readLean(json);
const name = 'LeanTranslation.natSub';
assert.ok(reader.names.includes(name));
assert.ok(reader.toText(name).includes(name));
assert.throws(() => reader.toText('absent'), RangeError);
assert.throws(() => api.readLean(JSON.stringify({ ...JSON.parse(json), schemaVersion: 2 })));
const options = { source: '.', module: 'TranslationFixture', decl: name };
// Verify the declaration as well as the JavaScript boundary.
const needsConsent: typeof options extends Parameters<typeof extractLean>[0] ? false : true = true;
assert.ok(needsConsent);
await assert.rejects(Reflect.apply(extractLean, undefined, [options]), /consent/);
await assert.rejects(extractLean({ ...options, allowExternalCode: true }), /LEAN_SYSROOT/);
