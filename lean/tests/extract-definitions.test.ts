import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLeanExtraction } from '../src/read/schema.js';

const sample = parseLeanExtraction(
  readFileSync(new URL('./fixtures/lean-definitions.json', import.meta.url), 'utf8')
);
describe('compiled Lean definitions', () => {
  it('distinguishes partial recursion and noncomputable definitions', () => {
    const [partial, chosen] = sample.declarations;
    expect(partial.computability).toBe('partial');
    expect(partial.equations).toBeNull();
    expect(partial.equationReason).toBe('partial');
    expect(chosen.computability).toBe('noncomputable');
    expect(chosen.axioms).toContain('Classical.choice');
  });
  it('retains the side condition of an overlapping catch-all equation', () => {
    const eqns = sample.declarations[2].equations;
    expect(eqns).toHaveLength(2);
    const fallback = eqns![1];
    if (fallback.tag !== 'forall' || fallback.body.tag !== 'forall')
      throw Error('expected guarded fallback');
    expect(fallback.body.hypothesis).toBe(true);
  });
  it('preserves a later hypothesis referring to an earlier proof by id', () => {
    const term = sample.declarations[3].type;
    if (term.tag !== 'forall' || term.body.tag !== 'forall' || term.body.body.tag !== 'forall')
      throw Error('expected three binders');
    const h = term.body;
    const domain = term.body.body.domain;
    if (domain.tag !== 'app') throw Error('expected equality');
    expect(domain.name).toBe('Eq');
    expect(domain.args.slice(-2)).toEqual([
      { tag: 'var', id: h.id },
      { tag: 'var', id: h.id },
    ]);
  });
});
