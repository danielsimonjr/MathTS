import assert from 'node:assert/strict';
import { axiomaticTheory, findEquationalProof, proofObject } from '@danielsimonjr/mathts-functions';
import { toLeanEquationalProof } from '../src/write/equations.ts';
import { replay } from './replay.mjs';

const items = [];
function add(theory, proof) {
  assert.ok(proofObject(proof).verify());
  const exported = toLeanEquationalProof(proof, theory);
  items.push({ ...exported, name: 'cert' + items.length });
  return exported;
}
for (const name of [
  'SemigroupTheory',
  'MonoidTheory',
  'GroupTheory',
  'AbelianGroupTheory',
  'RingTheory',
  'CommutativeRingTheory',
  'BooleanAlgebra',
  'RobbinsAxioms',
  'LatticeTheory',
  'QuasigroupTheory',
  'LoopTheory',
  'PeanoArithmetic',
]) {
  const theory = axiomaticTheory(name);
  const ax = theory.axioms[0];
  // Rewrite inside a shared context, leaving the first occurrence untouched.
  const context = (x) =>
    Object.keys(theory.operators).find((k) => theory.operators[k] === 2) +
    '(' +
    ax.lhs +
    ', ' +
    x +
    ')';
  const p = findEquationalProof(context(ax.lhs) + ' == ' + context(ax.rhs), theory);
  assert.ok(p.proved, name);
  add(theory, p);
}
const group = axiomaticTheory('GroupTheory');
const groupProof = findEquationalProof('mul(e,mul(a,e)) == a', group);
add(group, groupProof);
const backward = findEquationalProof('e == mul(a, inv(a))', group);
add(group, backward);
const abelian = axiomaticTheory('AbelianGroupTheory');
const trivial = findEquationalProof('inv(mul(a,a)) == inv(mul(a,a))', abelian);
add(abelian, trivial);
add(abelian, {
  ...trivial,
  steps: [
    {
      index: 1,
      from: 'inv(mul(a,a))',
      to: 'inv(mul(a,a))',
      direction: 'forward',
      axiom: 'commutativity',
      substitution: { a: 'a', b: 'a' },
    },
  ],
});
const emit = (item) => item.solution;
assert.equal(replay(items, emit), 'proved');

// Reverse the first rewrite, without changing the true theorem or its hypotheses.
const bad = {
  ...groupProof,
  steps: groupProof.steps.map((s, i) => (i ? s : { ...s, direction: 'backward' })),
};
assert.equal(proofObject(bad).verify(), false);
assert.throws(() => toLeanEquationalProof(bad, group));
const original = toLeanEquationalProof(groupProof, group);
const reversed = original.solution.replace(/\(h0 x\d+\)/, '(Eq.symm $&)');
assert.notEqual(reversed, original.solution);
assert.equal(
  replay([{ name: 'cert0', statement: original.statement, solution: reversed }], emit),
  'not proved'
);
console.log('Lean accepted ' + items.length + ' equational proofs and rejected a reversed step.');
