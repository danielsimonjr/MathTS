/**
 * Turing machine simulator and structured equational proof objects for `#1664` (`FN-COMB-1-p2`):
 *
 * - `TuringMachine` (`turingMachine`) — exact Wolfram `(s, k)` rule-number decoding
 *   (including `(2, 2)` rule 2506 and Wolfram's `(2, 3)` universal rule 596440) plus
 *   explicit transition-table execution on infinite or periodic tapes.
 * - `ProofObject` (`proofObject`) — structured equational proof constructor, chain
 *   verifier, and Wolfram property query interface interoperable with `#1663`
 *   `findEquationalProof`.
 *
 * @packageDocumentation
 */

/** Single transition rule entry for {@link turingMachine}. */
export interface CombP2TuringTransition {
  /** Current machine state (`number` or `string`). */
  readonly state: number | string;
  /** Tape symbol read at head position. */
  readonly read: number;
  /** Next machine state (or `0` / `'HALT'` to halt). */
  readonly nextState: number | string;
  /** Tape symbol written before moving. */
  readonly write: number;
  /** Head displacement: `-1` (left), `0` (stay), or `+1` (right). */
  readonly move: -1 | 0 | 1;
}

/** Rule specification accepted by {@link turingMachine}. */
export type CombP2TuringRuleSpec =
  | number
  | bigint
  | {
      /** Wolfram integer rule number for an `(states, colors)` Turing machine. */
      readonly rule: number | bigint;
      /** Number of non-halting states `s >= 1` (default `2`). */
      readonly states?: number;
      /** Number of tape colors `k >= 2` (default `2`). */
      readonly colors?: number;
    }
  | readonly CombP2TuringTransition[];

/** Initial configuration accepted by {@link turingMachine}. */
export type CombP2TuringInit =
  | readonly [number | string, readonly number[], number?]
  | {
      /** Initial state (default `1`). */
      readonly state?: number | string;
      /** Initial tape contents (default `[0]`). */
      readonly tape?: readonly number[];
      /** Initial 0-based head index within `tape` (default `0`). */
      readonly head?: number;
      /** Background symbol filling newly visited tape cells (default `0`). */
      readonly background?: number;
    };

/** Execution options for {@link turingMachine}. */
export interface CombP2TuringOptions {
  /** Tape boundary mode: `'infinite'` (dynamically expands, default) or `'periodic'` (wraps mod `tape.length`). */
  readonly boundary?: 'infinite' | 'periodic';
  /** Halt states that terminate execution early (default `[0, 'HALT']` for explicit tables; none for Wolfram numbered rules). */
  readonly haltStates?: readonly (number | string)[];
}

/** One step snapshot returned by {@link turingMachine}. */
export interface CombP2TuringStep {
  /** Step index (`0` = initial state). */
  readonly step: number;
  /** Machine state at this step. */
  readonly state: number | string;
  /** Current tape contents as a numeric array. */
  readonly tape: number[];
  /** Current 0-based head index within `tape`. */
  readonly head: number;
  /** Logical coordinate offset of `tape[0]` relative to initial cell `0` (`<= 0`). */
  readonly offset: number;
  /** Whether the machine halted at or before this step. */
  readonly halted: boolean;
}

/** Decode a Wolfram `(s, k)` Turing machine rule number into a transition map `state:color -> transition`. */
function p2DecodeWolframTuringRule(
  rule: number | bigint,
  states: number,
  colors: number
): Map<string, CombP2TuringTransition> {
  if (!Number.isSafeInteger(states) || states < 1 || states > 64) {
    throw new RangeError(`turingMachine: states must be an integer in [1, 64] (got ${states})`);
  }
  if (!Number.isSafeInteger(colors) || colors < 2 || colors > 64) {
    throw new RangeError(`turingMachine: colors must be an integer in [2, 64] (got ${colors})`);
  }
  let ruleBig: bigint;
  if (typeof rule === 'bigint') {
    ruleBig = rule;
  } else if (typeof rule === 'number') {
    if (!Number.isSafeInteger(rule)) {
      throw new RangeError(
        `turingMachine: rule number must be a safe integer or bigint (got ${rule})`
      );
    }
    ruleBig = BigInt(rule);
  } else {
    throw new TypeError(
      'turingMachine: rule must be a number, bigint, rule object, or transition table'
    );
  }

  const base = BigInt(2 * states * colors);
  const totalSlots = states * colors;
  const maxRule = base ** BigInt(totalSlots) - 1n;
  if (ruleBig < 0n || ruleBig > maxRule) {
    throw new RangeError(
      `turingMachine: rule ${ruleBig} out of range [0, ${maxRule}] for (${states}, ${colors}) machine`
    );
  }

  // Wolfram digit ordering: slot idx = (s - state) * k + color (idx = 0 is least-significant digit).
  // Code in [0, 2*s*k - 1]: code = 2*k*(nextState - 1) + 2*write + (move === +1 ? 1 : 0).
  const table = new Map<string, CombP2TuringTransition>();
  let rem = ruleBig;
  for (let idx = 0; idx < totalSlots; idx++) {
    const code = Number(rem % base);
    rem /= base;
    const state = states - Math.floor(idx / colors);
    const read = idx % colors;
    const move: -1 | 1 = (code & 1) === 1 ? 1 : -1;
    const rest = code >> 1;
    const write = rest % colors;
    const nextState = Math.floor(rest / colors) + 1;
    table.set(`${state}:${read}`, { state, read, nextState, write, move });
  }
  return table;
}

/**
 * Simulate a deterministic Turing machine for `steps` steps, matching Wolfram
 * `TuringMachine[rule, init?, t?]`.
 *
 * Supports:
 * - Wolfram `(s, k)` integer/bigint rule numbers (e.g. `(2, 2)` rule `2506`, or
 *   `{ rule: 596440, states: 2, colors: 3 }` for Wolfram's universal 2-state 3-color machine).
 * - Explicit transition tables `Array<{ state, read, nextState, write, move }>` with
 *   optional halting states (`0` / `'HALT'`).
 *
 * @param ruleSpec - Wolfram rule number, `{ rule, states?, colors? }`, or explicit transition table.
 * @param init - Optional initial configuration `[state, tape, head?]` or `{ state?, tape?, head?, background? }`.
 * @param steps - Number of steps to evolve (non-negative integer `<= 100000`, default `1`).
 * @param options - Optional `{ boundary?: 'infinite' | 'periodic', haltStates? }`.
 * @returns Array of step snapshots `[{ step, state, tape, head, offset, halted }, ...]` from `0` to `steps` (or halt).
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if rule number, step count, or head position is out of range.
 */
export function turingMachine(
  ruleSpec: CombP2TuringRuleSpec,
  init: CombP2TuringInit = { state: 1, tape: [0], head: 0 },
  steps = 1,
  options: CombP2TuringOptions = {}
): CombP2TuringStep[] {
  if (typeof steps !== 'number') {
    throw new TypeError('turingMachine: steps must be a number');
  }
  if (!Number.isSafeInteger(steps) || steps < 0 || steps > 100_000) {
    throw new RangeError(`turingMachine: steps must be an integer in [0, 100000] (got ${steps})`);
  }

  let table: Map<string, CombP2TuringTransition>;
  let isExplicitTable = false;

  if (typeof ruleSpec === 'number' || typeof ruleSpec === 'bigint') {
    table = p2DecodeWolframTuringRule(ruleSpec, 2, 2);
  } else if (Array.isArray(ruleSpec)) {
    isExplicitTable = true;
    table = new Map<string, CombP2TuringTransition>();
    for (let i = 0; i < ruleSpec.length; i++) {
      const tr = ruleSpec[i];
      if (typeof tr !== 'object' || tr === null) {
        throw new TypeError(`turingMachine: transition[${i}] must be an object`);
      }
      if (tr.move !== -1 && tr.move !== 0 && tr.move !== 1) {
        throw new RangeError(`turingMachine: transition[${i}].move must be -1, 0, or 1`);
      }
      if (!Number.isSafeInteger(tr.read) || !Number.isSafeInteger(tr.write)) {
        throw new RangeError(`turingMachine: transition[${i}] read/write symbols must be integers`);
      }
      table.set(`${String(tr.state)}:${tr.read}`, tr);
    }
  } else if (typeof ruleSpec === 'object' && ruleSpec !== null && 'rule' in ruleSpec) {
    const states = ruleSpec.states ?? 2;
    const colors = ruleSpec.colors ?? 2;
    table = p2DecodeWolframTuringRule(ruleSpec.rule, states, colors);
  } else {
    throw new TypeError(
      'turingMachine: ruleSpec must be a rule number, { rule, states?, colors? }, or transition array'
    );
  }

  let state: number | string = 1;
  let tape: number[] = [0];
  let head = 0;
  let background = 0;

  const isInitTuple = (
    v: CombP2TuringInit
  ): v is readonly [number | string, readonly number[], number?] => Array.isArray(v);

  if (isInitTuple(init)) {
    if (init.length < 2 || init.length > 3) {
      throw new RangeError('turingMachine: tuple init must be [state, tape, head?]');
    }
    state = init[0];
    if (!Array.isArray(init[1]) || init[1].length === 0) {
      throw new RangeError('turingMachine: init tape must be a non-empty array of integers');
    }
    tape = init[1].map((v, idx) => {
      if (typeof v !== 'number' || !Number.isSafeInteger(v)) {
        throw new RangeError(`turingMachine: init tape[${idx}] must be an integer`);
      }
      return v;
    });
    head = init[2] ?? 0;
  } else if (typeof init === 'object' && init !== null) {
    state = init.state ?? 1;
    const rawTape = init.tape ?? [0];
    if (!Array.isArray(rawTape) || rawTape.length === 0) {
      throw new RangeError('turingMachine: init.tape must be a non-empty array');
    }
    tape = rawTape.map((v, idx) => {
      if (typeof v !== 'number' || !Number.isSafeInteger(v)) {
        throw new RangeError(`turingMachine: init.tape[${idx}] must be an integer`);
      }
      return v;
    });
    head = init.head ?? 0;
    background = init.background ?? 0;
    if (!Number.isSafeInteger(background)) {
      throw new RangeError('turingMachine: background symbol must be an integer');
    }
  } else {
    throw new TypeError(
      'turingMachine: init must be a [state, tape, head?] tuple or config object'
    );
  }

  if (typeof head !== 'number' || !Number.isSafeInteger(head) || head < 0 || head >= tape.length) {
    throw new RangeError(`turingMachine: head (${head}) out of bounds [0, ${tape.length - 1}]`);
  }

  const boundary = options.boundary ?? 'infinite';
  if (boundary !== 'infinite' && boundary !== 'periodic') {
    throw new RangeError(`turingMachine: boundary must be 'infinite' or 'periodic'`);
  }
  const haltSet = new Set<number | string>(
    options.haltStates ?? (isExplicitTable ? [0, 'HALT'] : [])
  );

  let offset = 0;
  let halted = haltSet.has(state);
  const history: CombP2TuringStep[] = [
    { step: 0, state, tape: tape.slice(), head, offset, halted },
  ];

  for (let t = 1; t <= steps; t++) {
    if (halted) break;
    const symbol = tape[head];
    const tr = table.get(`${String(state)}:${symbol}`);
    if (tr === undefined) {
      halted = true;
      history.push({ step: t, state, tape: tape.slice(), head, offset, halted: true });
      break;
    }
    tape[head] = tr.write;
    state = tr.nextState;
    head += tr.move;

    if (boundary === 'periodic') {
      head = ((head % tape.length) + tape.length) % tape.length;
    } else {
      if (head < 0) {
        tape.unshift(background);
        head = 0;
        offset -= 1;
      } else if (head >= tape.length) {
        tape.push(background);
      }
    }

    halted = haltSet.has(state);
    history.push({ step: t, state, tape: tape.slice(), head, offset, halted });
  }

  return history;
}

// =============================================================================
// ProofObject (Row 26 of #1664 — interoperable with #1663 `findEquationalProof`)
// =============================================================================

/** One equational rewrite step compatible with `#1663` `EquationalProofStep`. */
export interface CombP2ProofStep {
  /** 1-based step index. */
  readonly index: number;
  /** Expression before applying the rule/axiom. */
  readonly from: string;
  /** Expression after applying the rule/axiom. */
  readonly to: string;
  /** Axiom or inference rule name applied at this step. */
  readonly axiom: string;
  /** Optional rewrite direction (`'forward'` or `'backward'`). */
  readonly direction?: 'forward' | 'backward';
  /** Optional variable substitution map instantiated at this step. */
  readonly substitution?: Readonly<Record<string, string>>;
}

/** Input descriptor accepted by {@link proofObject}. */
export interface CombP2ProofObjectInput {
  /** Optional discriminant tag (`'ProofObject'`). */
  readonly type?: 'ProofObject';
  /** Theorem statement (e.g. `'mul(e, x) == x'`). */
  readonly theorem: string;
  /** Axioms/hypotheses used in the proof. */
  readonly axioms: readonly string[];
  /** Ordered sequence of rewrite/inference steps (default `[]`). */
  readonly steps?: readonly CombP2ProofStep[];
  /** Formal logic name (default `'EquationalLogic'`, matching Wolfram `ProofObject`). */
  readonly logic?: string;
  /** Whether the proof succeeded (defaults to chain verification result). */
  readonly proved?: boolean;
  /** Optional step count override (defaults to `steps.length`). */
  readonly stepCount?: number;
  /** Optional number of search states explored. */
  readonly statesExplored?: number;
}

/** Structured proof object returned by {@link proofObject} (compatible with `#1663` `EquationalProofResult`). */
export interface CombP2ProofObject {
  /** Discriminant tag identifying a proof object. */
  readonly type: 'ProofObject';
  /** Formal logic system name (e.g. `'EquationalLogic'`). */
  readonly logic: string;
  /** Whether the proof is valid and complete. */
  readonly proved: boolean;
  /** Theorem statement (`lhs == rhs`). */
  readonly theorem: string;
  /** Axioms supplied to the proof. */
  readonly axioms: readonly string[];
  /** Ordered verified rewrite steps. */
  readonly steps: readonly CombP2ProofStep[];
  /** Total number of proof steps (`steps.length`). */
  readonly stepCount: number;
  /** Total search states explored (`0` for manually constructed proofs). */
  readonly statesExplored: number;
  /** Whether the step chain passes structural continuity verification. */
  readonly verified: boolean;
}

/** Property query keys accepted by {@link proofObject} as a 2nd argument. */
export type CombP2ProofProperty =
  | 'Theorem'
  | 'Axioms'
  | 'Steps'
  | 'StepCount'
  | 'Proved'
  | 'Logic'
  | 'ProofDataset'
  | 'ProofGraph'
  | 'Summary'
  | 'Verify'
  | 'Properties';

const P2_PROOF_PROPERTIES: readonly CombP2ProofProperty[] = [
  'Theorem',
  'Axioms',
  'Steps',
  'StepCount',
  'Proved',
  'Logic',
  'ProofDataset',
  'ProofGraph',
  'Summary',
  'Verify',
  'Properties',
];

/** Verify equational step chain continuity against `lhs == rhs` theorem. */
function p2VerifyProofChain(theorem: string, steps: readonly CombP2ProofStep[]): boolean {
  const parts = theorem.split('==').map((s) => s.trim());
  const hasEq = parts.length === 2 && parts[0].length > 0 && parts[1].length > 0;
  if (steps.length === 0) {
    return hasEq && parts[0] === parts[1];
  }
  for (let i = 0; i < steps.length - 1; i++) {
    if (steps[i].to.trim() !== steps[i + 1].from.trim()) return false;
  }
  if (hasEq) {
    return steps[0].from.trim() === parts[0] && steps[steps.length - 1].to.trim() === parts[1];
  }
  return true;
}

/**
 * Construct, validate, or query a structured equational proof object, matching Wolfram
 * `ProofObject` and interoperating seamlessly with `#1663`'s `findEquationalProof`.
 *
 * - 1-arg `proofObject(spec)`: normalizes and returns an immutable {@link CombP2ProofObject}
 *   with structural step-chain verification (`verified`).
 * - 2-arg `proofObject(po, property)`: queries a Wolfram-style proof property
 *   (`'Theorem'`, `'Axioms'`, `'Steps'`, `'StepCount'`, `'Proved'`, `'Logic'`,
 *   `'ProofDataset'`, `'ProofGraph'`, `'Summary'`, `'Verify'`, `'Properties'`).
 *
 * @param input - Proof descriptor or existing `ProofObject` (including `#1663` `EquationalProofResult`).
 * @param property - Optional property key to extract from the proof object.
 * @returns A {@link CombP2ProofObject} (1-arg) or the requested property value (2-arg).
 * @throws TypeError if `input` is not a valid proof descriptor object.
 * @throws RangeError if `property` is not a recognized proof property key.
 */
export function proofObject(input: CombP2ProofObjectInput): CombP2ProofObject;
export function proofObject(input: CombP2ProofObjectInput, property: CombP2ProofProperty): unknown;
export function proofObject(
  input: CombP2ProofObjectInput,
  property?: CombP2ProofProperty
): CombP2ProofObject | unknown {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new TypeError('proofObject: input must be a ProofObject descriptor');
  }
  if (typeof input.theorem !== 'string' || input.theorem.trim().length === 0) {
    throw new TypeError('proofObject: theorem must be a non-empty string');
  }
  if (!Array.isArray(input.axioms)) {
    throw new TypeError('proofObject: axioms must be an array of strings');
  }
  const axioms = input.axioms.map((ax, i) => {
    if (typeof ax !== 'string') {
      throw new TypeError(`proofObject: axioms[${i}] must be a string`);
    }
    return ax;
  });

  const rawSteps = input.steps ?? [];
  if (!Array.isArray(rawSteps)) {
    throw new TypeError('proofObject: steps must be an array');
  }
  const steps: CombP2ProofStep[] = rawSteps.map((st, idx) => {
    if (typeof st !== 'object' || st === null) {
      throw new TypeError(`proofObject: steps[${idx}] must be an object`);
    }
    if (typeof st.from !== 'string' || typeof st.to !== 'string' || typeof st.axiom !== 'string') {
      throw new TypeError(`proofObject: steps[${idx}] must have string from, to, and axiom fields`);
    }
    return {
      index: st.index ?? idx + 1,
      from: st.from,
      to: st.to,
      axiom: st.axiom,
      ...(st.direction !== undefined ? { direction: st.direction } : {}),
      ...(st.substitution !== undefined ? { substitution: { ...st.substitution } } : {}),
    };
  });

  const verified = p2VerifyProofChain(input.theorem, steps);
  const proved = input.proved ?? verified;
  const logic = input.logic ?? 'EquationalLogic';
  const obj: CombP2ProofObject = {
    type: 'ProofObject',
    logic,
    proved,
    theorem: input.theorem,
    axioms,
    steps,
    stepCount: steps.length,
    statesExplored: input.statesExplored ?? 0,
    verified,
  };

  if (property === undefined) return obj;

  switch (property) {
    case 'Theorem':
      return obj.theorem;
    case 'Axioms':
      return obj.axioms.slice();
    case 'Steps':
      return obj.steps.slice();
    case 'StepCount':
      return obj.stepCount;
    case 'Proved':
      return obj.proved;
    case 'Logic':
      return obj.logic;
    case 'Verify':
      return obj.verified;
    case 'Properties':
      return P2_PROOF_PROPERTIES.slice();
    case 'ProofDataset':
      return obj.steps.map((s) => ({
        Step: s.index,
        Statement: `${s.from} == ${s.to}`,
        Rule: s.axiom,
        Direction: s.direction ?? 'forward',
      }));
    case 'ProofGraph': {
      // Directed proof DAG: axiom nodes 0..a-1, step nodes a..a+s-1, conclusion edge chain.
      const nodes: Array<{
        readonly id: number;
        readonly kind: 'axiom' | 'step';
        readonly label: string;
      }> = [];
      const edges: Array<readonly [number, number]> = [];
      const axiomIndex = new Map<string, number>();
      for (let i = 0; i < obj.axioms.length; i++) {
        axiomIndex.set(obj.axioms[i], i);
        nodes.push({ id: i, kind: 'axiom', label: obj.axioms[i] });
      }
      const base = nodes.length;
      for (let i = 0; i < obj.steps.length; i++) {
        const s = obj.steps[i];
        const nid = base + i;
        nodes.push({ id: nid, kind: 'step', label: `${s.from} -> ${s.to} [${s.axiom}]` });
        if (i > 0) edges.push([nid - 1, nid]);
        const axId = axiomIndex.get(s.axiom);
        if (axId !== undefined) edges.push([axId, nid]);
      }
      return { nodes, edges };
    }
    case 'Summary':
      return `ProofObject[${obj.logic}, proved=${String(obj.proved)}, steps=${obj.stepCount}, verified=${String(obj.verified)}]`;
    default:
      throw new RangeError(`proofObject: unknown property '${String(property)}'`);
  }
}
