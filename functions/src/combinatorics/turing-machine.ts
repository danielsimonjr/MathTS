/**
 * One-dimensional Turing machines (Wolfram `TuringMachine`, #1664).
 *
 * States are numbered from 1 and cell values (colors) from 0, as in Wolfram. Tape positions
 * are 0-based.
 *
 * @packageDocumentation
 */

/** Rule `[[state, color], [new state, new color, head offset]]`. */
export type TuringMachineRule = readonly [
  readonly [state: number, color: number],
  readonly [state: number, color: number, offset: number],
];

/**
 * Numbered rule: `n` for 2 states and 2 colors, `[n, s, k]` for `s` states and `k` colors, or
 * `[n, s, k, offsets]` for another list of head offsets than the default `[-1, 1]`.
 */
export type TuringMachineRuleNumber =
  | number
  | bigint
  | readonly [n: number | bigint, states: number, colors: number]
  | readonly [n: number | bigint, states: number, colors: number, offsets: readonly number[]];

/**
 * Tape: an array is a cyclic tape. An object is an infinite tape that holds `cells` from
 * position 0 on, and `background` everywhere else (a number, or an array that repeats with its
 * first entry at position 0).
 */
export type TuringMachineTape =
  | readonly number[]
  | { readonly cells: readonly number[]; readonly background: number | readonly number[] };

/** Initial configuration of {@link turingMachine}. */
export interface TuringMachineInitial {
  /** Head state (default `1`). */
  readonly state?: number;
  /** Head position relative to the first cell of the tape (default `0`). */
  readonly position?: number;
  /** Initial tape. */
  readonly tape: TuringMachineTape;
}

/** Configuration after some number of steps. */
export interface TuringMachineState {
  /** Head state. */
  readonly state: number;
  /** Index of the head in `tape`. */
  readonly position: number;
  /** Head position minus the initial head position (not reduced on a cyclic tape). */
  readonly displacement: number;
  /** Cell values. All steps of an infinite tape show the same window of visited cells. */
  readonly tape: readonly number[];
}

/** Validate a positive safe integer. */
function assertPositive(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`turingMachine: ${name} must be a positive integer`);
  }
  return value;
}

/** Validate an integer. */
function assertInteger(value: unknown, name: string): number {
  if (typeof value !== 'number') throw new TypeError(`turingMachine: ${name} must be an integer`);
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`turingMachine: ${name} must be an integer (got ${value})`);
  }
  return value;
}

/** Whether `rule` is a numbered rule. */
function isRuleNumber(rule: unknown): rule is TuringMachineRuleNumber {
  if (typeof rule === 'number' || typeof rule === 'bigint') return true;
  return Array.isArray(rule) && (typeof rule[0] === 'number' || typeof rule[0] === 'bigint');
}

/**
 * Explicit rules of a numbered Turing machine, in the numbering of Wolfram's *A New Kind of
 * Science*: the digits of `n` in base `m * s * k` (`m` head offsets), most significant first,
 * belong to `(state, color) = (1, k-1), ..., (1, 0), (2, k-1), ..., (s, 0)`; a digit `d` gives
 * the new state `floor(d / (m k)) + 1`, the new color `floor(d / m) mod k`, and the offset
 * number `d mod m`.
 *
 * @param rule - Numbered rule
 * @returns The `s * k` explicit rules
 * @throws TypeError If `rule` has an invalid type
 * @throws RangeError If `n` is negative or too large, or `s`, `k` or an offset is invalid
 * @example
 * ```typescript
 * // The universal 2-state, 3-color machine
 * turingMachineRules([596440, 2, 3])[0]; // [[1, 2], [1, 1, -1]]
 * ```
 */
export function turingMachineRules(rule: TuringMachineRuleNumber): TuringMachineRule[] {
  if (!isRuleNumber(rule)) throw new TypeError('turingMachine: rule number expected');
  const spec: readonly unknown[] = Array.isArray(rule) ? rule : [rule, 2, 2];
  if (spec.length < 3 || spec.length > 4) {
    throw new TypeError('turingMachine: numbered rule must be [n, states, colors, offsets?]');
  }
  const raw = spec[0] as number | bigint;
  if (typeof raw === 'number' && !Number.isSafeInteger(raw)) {
    throw new RangeError('turingMachine: rule number must be a safe integer or a bigint');
  }
  const s = assertPositive(spec[1], 'number of states');
  const k = assertPositive(spec[2], 'number of colors');
  const offsets = spec[3] ?? [-1, 1];
  if (!Array.isArray(offsets)) throw new TypeError('turingMachine: offsets must be an array');
  if (offsets.length === 0) throw new RangeError('turingMachine: offsets must not be empty');
  const moves = offsets.map((o: unknown) => assertInteger(o, 'head offset'));
  const m = moves.length;
  const base = BigInt(m) * BigInt(s) * BigInt(k);
  let rest = BigInt(raw);
  if (rest < 0n || rest >= base ** BigInt(s * k)) {
    throw new RangeError(`turingMachine: rule number must be in [0, ${base}^${s * k} - 1]`);
  }
  const rules: TuringMachineRule[] = [];
  for (let i = s * k - 1; i >= 0; i--) {
    const d = Number(rest % base);
    rest /= base;
    const from = [Math.floor(i / k) + 1, k - 1 - (i % k)] as const;
    const to = [
      Math.floor(d / (m * k)) + 1,
      Math.floor(d / m) % k,
      moves[d % m] as number,
    ] as const;
    rules.push([from, to]);
  }
  return rules.reverse();
}

/** Rule lookup table from any rule form. */
function buildLookup(
  rule: unknown
): (state: number, color: number) => readonly [number, number, number] | undefined {
  const rules = isRuleNumber(rule) ? turingMachineRules(rule) : rule;
  if (!Array.isArray(rules)) {
    throw new TypeError('turingMachine: rule must be a rule number or an array of rules');
  }
  const table = new Map<string, readonly [number, number, number]>();
  for (const entry of rules as readonly unknown[]) {
    if (!Array.isArray(entry) || entry.length !== 2) {
      throw new TypeError('turingMachine: a rule must be [[state, color], [state, color, offset]]');
    }
    const [from, to] = entry as [unknown, unknown];
    if (!Array.isArray(from) || from.length !== 2 || !Array.isArray(to) || to.length !== 3) {
      throw new TypeError('turingMachine: a rule must be [[state, color], [state, color, offset]]');
    }
    const key = `${assertInteger(from[0], 'state')},${assertInteger(from[1], 'color')}`;
    if (table.has(key)) continue; // The first rule that applies wins, as in Wolfram.
    table.set(key, [
      assertInteger(to[0], 'state'),
      assertInteger(to[1], 'color'),
      assertInteger(to[2], 'head offset'),
    ]);
  }
  return (state, color) => table.get(`${state},${color}`);
}

/**
 * Evolution of a one-dimensional Turing machine (Wolfram `TuringMachine`).
 *
 * @param rule - Rule number (see {@link turingMachineRules}) or an array of explicit
 *   {@link TuringMachineRule}s
 * @param init - Initial head and tape
 * @param steps - Number of steps (default `1`)
 * @returns The configurations after `0, 1, ..., steps` steps. If the machine halts, because no
 *   rule matches the state and color under the head, the array ends with the halted one.
 * @throws TypeError If an argument has an invalid type
 * @throws RangeError If a number is out of range or a cyclic tape is empty
 * @example
 * ```typescript
 * const run = turingMachine(2506, { tape: { cells: [], background: 0 } }, 3);
 * run.map((c) => c.state);
 * ```
 */
export function turingMachine(
  rule: TuringMachineRuleNumber | readonly TuringMachineRule[],
  init: TuringMachineInitial,
  steps = 1
): TuringMachineState[] {
  const next = buildLookup(rule);
  if (typeof steps !== 'number' || !Number.isSafeInteger(steps) || steps < 0) {
    throw new RangeError('turingMachine: steps must be a non-negative integer');
  }
  if (typeof init !== 'object' || init === null) {
    throw new TypeError('turingMachine: init must be an object with a tape');
  }
  const tape = init.tape as unknown;
  const cyclic = Array.isArray(tape);
  const cellsRaw = cyclic ? tape : (tape as { cells?: unknown } | null | undefined)?.cells;
  if (!Array.isArray(cellsRaw)) {
    throw new TypeError('turingMachine: tape must be an array or { cells, background }');
  }
  const cells = cellsRaw.map((c: unknown) => assertInteger(c, 'cell value'));
  let background: number[] = [];
  if (cyclic) {
    if (cells.length === 0) throw new RangeError('turingMachine: a cyclic tape needs a cell');
  } else {
    const b = (tape as { background?: unknown }).background;
    background = (Array.isArray(b) ? b : [b]).map((c: unknown) => assertInteger(c, 'background'));
    if (background.length === 0) throw new RangeError('turingMachine: background is empty');
  }

  const wrap = (x: number, n: number): number => ((x % n) + n) % n;
  const start = assertInteger(init.position ?? 0, 'position');
  let state = assertInteger(init.state ?? 1, 'state');
  let head = start;
  let low = Math.min(0, start);
  let high = Math.max(cells.length - 1, start);

  // First run: record the writes, so that the visited window is known before a tape is built.
  const current = new Map<number, number>();
  const place = (x: number): number => (cyclic ? wrap(x, cells.length) : x);
  const initial = (x: number): number =>
    cells[x] ?? (background[wrap(x, background.length)] as number);
  const log = [{ state, head, at: 0, color: 0 }];
  for (let t = 0; t < steps; t++) {
    const at = place(head);
    const move = next(state, current.get(at) ?? initial(at));
    if (move === undefined) break;
    current.set(at, move[1]);
    state = move[0];
    head += move[2];
    low = Math.min(low, head);
    high = Math.max(high, head);
    log.push({ state, head, at, color: move[1] });
  }

  if (cyclic) {
    low = 0;
    high = cells.length - 1;
  }
  let row = Array.from({ length: high - low + 1 }, (_, i) => initial(low + i));
  return log.map((entry, t) => {
    if (t > 0) {
      row = row.slice();
      row[entry.at - low] = entry.color;
    }
    return {
      state: entry.state,
      position: place(entry.head) - low,
      displacement: entry.head - start,
      tape: row,
    };
  });
}
