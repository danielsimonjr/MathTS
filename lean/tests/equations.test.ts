import { describe, it, expect } from 'vitest';
import { axiomaticTheory, findEquationalProof, proofObject } from '@danielsimonjr/mathts-functions';
import { toLeanEquationalProof } from '../src/write/equations.js';

const group = axiomaticTheory('GroupTheory');
const example = findEquationalProof('mul(e,mul(a,e)) == a', group);

describe('first-order equational proofs', () => {
  it('keeps only the hypotheses used in a multi-step proof', () => {
    const { solution, hypotheses, statement } = toLeanEquationalProof(example, group);
    expect(hypotheses.map((h) => h.name).sort()).toEqual(['leftIdentity', 'rightIdentity']);
    expect(statement).toContain('G → G → G');
    expect(solution).toContain('congrArg');
    expect(solution).toContain('_ = ');
  });
  it('abstracts only the second matching occurrence', () => {
    const proof = findEquationalProof('mul(mul(a,e),mul(a,e)) == mul(mul(a,e),a)', group);
    const { solution } = toLeanEquationalProof(proof, group);
    expect(solution).toContain('fun z : G => (x0 (x0 x1 x2) z)');
  });
  it('instantiates a variable missing on the starting side of a backward step', () => {
    const proof = findEquationalProof('e == mul(a,inv(a))', group);
    expect(toLeanEquationalProof(proof, group).solution).toContain('Eq.symm');
    expect(() =>
      toLeanEquationalProof({ ...proof, steps: [{ ...proof.steps[0], substitution: {} }] }, group)
    ).toThrow();
  });
  it('locates a trivial instance inside an unchanged term', () => {
    const theory = axiomaticTheory('AbelianGroupTheory');
    const p = findEquationalProof('inv(mul(a,a)) == inv(mul(a,a))', theory);
    expect(toLeanEquationalProof(p, theory).solution).toBe('rfl');
    const term = 'inv(mul(a,a))';
    const step = {
      index: 1,
      from: term,
      to: term,
      axiom: 'commutativity',
      direction: 'forward' as const,
      substitution: { a: 'a', b: 'a' },
    };
    expect(toLeanEquationalProof({ ...p, steps: [step] }, theory).solution).toContain('congrArg');
    expect(() =>
      toLeanEquationalProof(
        { ...p, steps: [{ ...step, substitution: { a: 'b', b: 'b' } }] },
        theory
      )
    ).toThrow();
  });
  it('rejects a substituted step even if the overall theorem is true', () => {
    const bad = {
      ...example,
      steps: [{ ...example.steps[0], substitution: { a: 'wrong' } }, ...example.steps.slice(1)],
    };
    expect(proofObject(bad).verify()).toBe(false);
    expect(() => toLeanEquationalProof(bad, group)).toThrow();
    expect(() =>
      toLeanEquationalProof({ ...example, steps: example.steps.slice(1) }, group)
    ).toThrow();
    expect(() => toLeanEquationalProof({ ...example, steps: [] }, group)).toThrow();
  });
  it('checks the recorded axiom name and the supplied theory', () => {
    const bad = {
      ...example,
      steps: [{ ...example.steps[0], axiom: 'leftIdentity' }, ...example.steps.slice(1)],
    };
    expect(() => toLeanEquationalProof(bad, group)).toThrow();
    expect(() => toLeanEquationalProof(example, axiomaticTheory('MonoidTheory'))).toThrow();
    expect(() =>
      toLeanEquationalProof({ ...example, axioms: example.axioms.slice().reverse() }, group)
    ).toThrow();
  });
  it('keeps source identifiers out of Lean and rejects malformed trees', () => {
    const proof = findEquationalProof('mul(e,theorem)==theorem', group);
    const exported = toLeanEquationalProof(proof, group);
    expect(exported.statement).not.toContain('theorem');
    expect(exported.symbols.some((s) => s.name === 'theorem')).toBe(true);
    for (const term of [
      'a;b',
      'mul(a)',
      'mul(a, b) extra',
      'a\n#eval 1',
      'inv('.repeat(65) + 'a' + ')'.repeat(65),
    ])
      expect(() =>
        toLeanEquationalProof({ ...example, theorem: term + ' == ' + term, steps: [] }, group)
      ).toThrow();
  });
});
