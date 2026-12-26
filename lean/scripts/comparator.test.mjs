import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { accepted } from './comparator.mjs';

const recorded = readFileSync(new URL('./accepted.json', import.meta.url), 'utf8');
test('uses the sandboxed Lake report and exact theorem names', () => {
  assert.equal(accepted(recorded, ['cert0']), true);
  assert.equal(accepted(recorded, ['cert0', 'cert1']), false);
  assert.equal(accepted(recorded, []), false);
  assert.equal(accepted(recorded + '\n#exit', ['cert0']), false);
});
test('fails closed on missing checks, forged log messages, extra axioms and a skipped kernel', () => {
  for (const corrupt of [
    (r) => delete r.report.compare_statements,
    (r) => {
      r.report.build_solution.output.proc.stdout = recorded;
      r.judgement = 'failure';
    },
    (r) => {
      r.sandboxed = false;
    },
    (r) => r.report.config.permitted_axioms.push('myAxiom'),
    (r) => {
      r.report.kernel_reports['Lean default'].judgement = 'skipped';
    },
    (r) => {
      r.report.check_axioms.judgement = 'failure';
    },
  ]) {
    const r = JSON.parse(recorded);
    corrupt(r);
    assert.equal(accepted(JSON.stringify(r), ['cert0']), false);
  }
});
