import { toLeanTerm } from './export.js';
import { checkJointWitness } from './witness.js';

/** Preview. Both sides must be MathTS arithmetic trees, never Lean source. */
export interface LeanIdentity {
  left: unknown;
  right: unknown;
  witness?: Record<string, string>;
}

/** A generated theorem is a proposal only. */
export interface LeanIdentitySource {
  name: string;
  statement: string;
  source: string;
  hypotheses: string[];
  variables: ReadonlyArray<{ name: string; lean: string }>;
}

/**
 * Preview. Generate a guarded equality over Rat from integer-literal arithmetic.
 * One binder allocation covers both sides. Require a simultaneous domain witness.
 */
export function toLeanIdentity(claim: LeanIdentity, index = 0): LeanIdentitySource {
  if (!Number.isInteger(index) || index < 0 || index >= 64)
    throw new RangeError('Invalid certificate index');
  const { left, right, witness = {} } = claim;
  if (
    !witness ||
    typeof witness !== 'object' ||
    Array.isArray(witness) ||
    Object.keys(witness).length > 64
  )
    throw new TypeError('Invalid identity witness');
  const difference = { type: 'OperatorNode', fn: 'subtract', op: '-', args: [left, right] };
  const { term, variables, nonzero } = toLeanTerm(difference, { type: 'Rat', decimals: 'reject' });
  if (term.length > 32768 || variables.length > 64 || nonzero.length > 64)
    throw new RangeError('Identity size limit');
  if (
    Object.keys(witness).some((key) => !variables.some((v) => v.name === key)) ||
    !checkJointWitness([left, right], witness)
  )
    throw new TypeError('Unresolved nonzero hypotheses or invalid witness');
  const name = 'cert' + index;
  const binders = variables.map((v) => '(' + v.lean + ' : Rat)');
  const hypotheses = nonzero.map((x) => x + ' ≠ (0 : Rat)');
  const guards = hypotheses.map((x, i) => '(h' + i + ' : ' + x + ')');
  const statement = [...binders, ...guards, ':', term, '= (0 : Rat)'].join(' ');
  if (statement.length > 65536) throw new RangeError('Identity size limit');
  const source =
    'set_option maxHeartbeats 400000 in\ntheorem ' + name + ' ' + statement + ' := by grind\n';
  return { name, statement, source, hypotheses, variables };
}
