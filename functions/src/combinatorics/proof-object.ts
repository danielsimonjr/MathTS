/**
 * Proof objects of equational proofs (Wolfram `ProofObject`, #1664).
 *
 * `findEquationalProof` returns the data of a proof. {@link proofObject} wraps such data, from
 * the prover or written by hand, and adds the derived properties and an independent check.
 *
 * @packageDocumentation
 */

import {
  applyFoSubst,
  foTermEqual,
  formatFoTerm,
  parseFoTerm,
  splitEquation,
  type EquationalProofResult,
  type EquationalProofStep,
  type FoTerm,
} from './discrete-algorithms.js';

/** Proof as a path of terms: node `i` rewrites to node `i + 1`. */
export interface ProofGraph {
  /** Terms, from the left-hand side to the right-hand side of the theorem. */
  readonly nodes: readonly string[];
  /** One edge for each step, with the applied axiom as its label. */
  readonly edges: readonly { readonly from: number; readonly to: number; readonly axiom: string }[];
}

/** Equational proof with its properties; make one with {@link proofObject}. */
export interface ProofObjectView {
  /** Discriminant tag. */
  readonly type: 'ProofObject';
  /** Theorem `lhs == rhs`. */
  readonly theorem: string;
  /** Axioms `lhs == rhs`. */
  readonly axioms: readonly string[];
  /** Rewrite steps. */
  readonly steps: readonly EquationalProofStep[];
  /** Number of steps (Wolfram `"ProofLength"`). */
  readonly proofLength: number;
  /** Whether the source states that the proof is complete. */
  readonly proved: boolean;
  /** Proof as a graph (Wolfram `"ProofGraph"`). */
  readonly proofGraph: ProofGraph;
  /**
   * Check the proof without the prover: the steps lead from one side of the theorem to the
   * other, and each step replaces one subterm by an instance of an axiom. A trivial theorem
   * `t == t` needs no step.
   */
  verify(): boolean;
  /** Numbered text of the proof. */
  toString(): string;
}

/** Validate one step record. */
function assertStep(step: unknown, i: number): EquationalProofStep {
  const s = step as Partial<EquationalProofStep> | null;
  if (
    typeof s !== 'object' ||
    s === null ||
    typeof s.from !== 'string' ||
    typeof s.to !== 'string' ||
    typeof s.axiom !== 'string' ||
    (s.direction !== 'forward' && s.direction !== 'backward') ||
    typeof s.substitution !== 'object' ||
    s.substitution === null
  ) {
    throw new TypeError(
      `proofObject: steps[${i}] must have from, to, axiom, direction and substitution`
    );
  }
  return s as EquationalProofStep;
}

/** Whether `to` is `from` with exactly one subterm equal to `left` replaced by `right`. */
function rewritesOnce(from: FoTerm, to: FoTerm, left: FoTerm, right: FoTerm): boolean {
  if (foTermEqual(from, left) && foTermEqual(to, right)) return true;
  if (from.kind !== 'app' || to.kind !== 'app') return false;
  if (from.name !== to.name || from.args.length !== to.args.length) return false;
  const changed: number[] = [];
  for (let i = 0; i < from.args.length; i++) {
    if (!foTermEqual(from.args[i] as FoTerm, to.args[i] as FoTerm)) changed.push(i);
  }
  if (changed.length === 1) {
    const i = changed[0] as number;
    return rewritesOnce(from.args[i] as FoTerm, to.args[i] as FoTerm, left, right);
  }
  // No change at all: the rule instance must be trivial and occur somewhere below.
  return (
    changed.length === 0 &&
    foTermEqual(left, right) &&
    from.args.some((a) => rewritesOnce(a, a, left, right))
  );
}

/** Check one step against the axioms; variables are the keys of its substitution. */
function stepHolds(
  step: EquationalProofStep,
  axioms: readonly { readonly lhs: string; readonly rhs: string }[]
): boolean {
  const none: ReadonlySet<string> = new Set();
  const from = parseFoTerm(step.from, none, true);
  const to = parseFoTerm(step.to, none, true);
  const substitution = new Map(
    Object.entries(step.substitution).map(([k, v]) => [k, parseFoTerm(v, none, true)] as const)
  );
  const instance = (side: string): FoTerm | null => {
    const names = new Set(side.match(/[A-Za-z0-9_]+/g) ?? []);
    for (const k of substitution.keys()) names.delete(k);
    return applyFoSubst(parseFoTerm(side, names, false), substitution);
  };
  return axioms.some(({ lhs, rhs }) => {
    const left = instance(step.direction === 'forward' ? lhs : rhs);
    const right = instance(step.direction === 'forward' ? rhs : lhs);
    return left !== null && right !== null && rewritesOnce(from, to, left, right);
  });
}

/**
 * Wrap an equational proof with its properties and a proof checker (Wolfram `ProofObject`).
 *
 * @param proof - Result of `findEquationalProof`, or a record with the same `theorem`,
 *   `axioms` and `steps`. In a hand-written step, `substitution` must name each variable of
 *   the axiom; every other identifier is a constant.
 * @returns {@link ProofObjectView}
 * @throws TypeError If `proof` or one of its steps is malformed
 * @throws SyntaxError If the theorem or an axiom is not an equation `lhs == rhs`
 * @example
 * ```typescript
 * const p = proofObject(findEquationalProof('mul(e, mul(a, e)) == a', axiomaticTheory('GroupTheory')));
 * p.verify(); // true
 * p.proofLength; // 2
 * ```
 */
export function proofObject(
  proof: Pick<EquationalProofResult, 'theorem' | 'axioms' | 'steps'> &
    Partial<Pick<EquationalProofResult, 'proved'>>
): ProofObjectView {
  if (typeof proof !== 'object' || proof === null) {
    throw new TypeError('proofObject: proof must be an object');
  }
  if (!Array.isArray(proof.axioms) || !Array.isArray(proof.steps)) {
    throw new TypeError('proofObject: proof.axioms and proof.steps must be arrays');
  }
  const { lhs, rhs } = splitEquation(proof.theorem, 'proofObject');
  const none: ReadonlySet<string> = new Set();
  const start = formatFoTerm(parseFoTerm(lhs, none, true));
  const goal = formatFoTerm(parseFoTerm(rhs, none, true));
  const axioms = proof.axioms.map((a: string) => splitEquation(a, 'proofObject'));
  const steps = proof.steps.map((s: unknown, i: number) => assertStep(s, i));
  const theorem = `${start} == ${goal}`;

  const verify = (): boolean => {
    let term = start;
    for (const step of steps) {
      if (formatFoTerm(parseFoTerm(step.from, none, true)) !== term) return false;
      if (!stepHolds(step, axioms)) return false;
      term = formatFoTerm(parseFoTerm(step.to, none, true));
    }
    return term === goal;
  };

  return {
    type: 'ProofObject',
    theorem,
    axioms: axioms.map((a) => `${a.lhs} == ${a.rhs}`),
    steps,
    proofLength: steps.length,
    proved: proof.proved ?? verify(),
    proofGraph: {
      nodes: [start, ...steps.map((s) => s.to)],
      edges: steps.map((s, i) => ({ from: i, to: i + 1, axiom: s.axiom })),
    },
    verify,
    toString: () =>
      [
        `Theorem: ${theorem}`,
        ...steps.map((s, i) => `${i + 1}. ${s.from} = ${s.to}  [${s.axiom}, ${s.direction}]`),
      ].join('\n'),
  };
}
