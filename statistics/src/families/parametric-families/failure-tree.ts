import { type Distribution, type f64 } from '../types.js';
import { defineContinuousFamily, numericMode, openUniform } from './family-helper.js';

/**
 * A gate of a fault tree over named basic events: an event name, or a gate over sub-trees. The gate
 * fails when all (`and`), any (`or`) or at least `atLeast` (`of`) of its inputs have failed.
 */
export type FailureGate =
  | string
  | { and: readonly FailureGate[] }
  | { or: readonly FailureGate[] }
  | { atLeast: number; of: readonly FailureGate[] };

/** The structure function of a system: `true` when the system has failed. */
export type FailurePredicate = (failed: Record<string, boolean>) => boolean;

/** Largest number of events for a structure given as a function (it needs `2^n` calls). */
const MAX_PREDICATE_EVENTS = 20;

/** Node of a binary decision diagram: `lo` for "event has not failed", `hi` for "failed". */
interface DiagramNode {
  event: number;
  lo: number;
  hi: number;
}

/** Reduced ordered binary decision diagrams; node 0 is `false`, node 1 is `true`. */
class DecisionDiagram {
  readonly nodes: DiagramNode[] = [
    { event: Infinity, lo: 0, hi: 0 },
    { event: Infinity, lo: 1, hi: 1 },
  ];
  private readonly unique = new Map<string, number>();
  private readonly choices = new Map<string, number>();

  /** The node that tests `event`, shared and reduced. */
  node(event: number, lo: number, hi: number): number {
    if (lo === hi) return lo;
    const key = `${event},${lo},${hi}`;
    let id = this.unique.get(key);
    if (id === undefined) {
      id = this.nodes.push({ event, lo, hi }) - 1;
      this.unique.set(key, id);
    }
    return id;
  }

  /** `if f then g else h`. */
  choose(f: number, g: number, h: number): number {
    if (f === 1) return g;
    if (f === 0) return h;
    if (g === h) return g;
    const key = `${f},${g},${h}`;
    const known = this.choices.get(key);
    if (known !== undefined) return known;
    const { nodes } = this;
    const event = Math.min(nodes[f].event, nodes[g].event, nodes[h].event);
    const part = (id: number, side: 'lo' | 'hi'): number =>
      nodes[id].event === event ? nodes[id][side] : id;
    const lo = this.choose(part(f, 'lo'), part(g, 'lo'), part(h, 'lo'));
    const hi = this.choose(part(f, 'hi'), part(g, 'hi'), part(h, 'hi'));
    const result = this.node(event, lo, hi);
    this.choices.set(key, result);
    return result;
  }
}

/** Compile a gate into the diagram. */
function compileGate(
  diagram: DecisionDiagram,
  gate: FailureGate,
  index: ReadonlyMap<string, number>,
  fn: string
): number {
  if (typeof gate === 'string') {
    const event = index.get(gate);
    if (event === undefined) throw new RangeError(`${fn}: event '${gate}' has no distribution`);
    return diagram.node(event, 0, 1);
  }
  if (typeof gate !== 'object' || gate === null) {
    throw new TypeError(`${fn}: a gate must be an event name, { and }, { or } or { atLeast, of }`);
  }
  const inputs = 'and' in gate ? gate.and : 'or' in gate ? gate.or : 'of' in gate ? gate.of : [];
  if (!Array.isArray(inputs) || inputs.length === 0) {
    throw new TypeError(`${fn}: a gate must have a non-empty array of inputs`);
  }
  const parts = inputs.map((g: FailureGate) => compileGate(diagram, g, index, fn));
  const needed = 'and' in gate ? parts.length : 'atLeast' in gate ? gate.atLeast : 1;
  if (!Number.isInteger(needed) || needed < 1 || needed > parts.length) {
    throw new RangeError(`${fn}: atLeast must be an integer from 1 to ${parts.length}`);
  }
  // counts[k]: at least k of the inputs seen so far have failed.
  const counts = new Array<number>(needed + 1).fill(0);
  counts[0] = 1;
  for (const part of parts) {
    for (let k = needed; k >= 1; k--) counts[k] = diagram.choose(part, counts[k - 1], counts[k]);
  }
  return counts[needed];
}

/** Compile a structure function by its truth table. */
function compilePredicate(
  diagram: DecisionDiagram,
  predicate: FailurePredicate,
  names: readonly string[],
  fn: string
): number {
  if (names.length > MAX_PREDICATE_EVENTS) {
    throw new RangeError(
      `${fn}: a structure function can have at most ${MAX_PREDICATE_EVENTS} events; use gates`
    );
  }
  const failed: Record<string, boolean> = {};
  const build = (event: number): number => {
    if (event === names.length) {
      const value: unknown = predicate({ ...failed });
      if (typeof value !== 'boolean') {
        throw new TypeError(`${fn}: the structure function must return a boolean`);
      }
      return value ? 1 : 0;
    }
    failed[names[event]] = false;
    const lo = build(event + 1);
    failed[names[event]] = true;
    const hi = build(event + 1);
    // A failure must not repair the system: "lo and not hi" has to be impossible.
    if (diagram.choose(lo, diagram.choose(hi, 0, 1), 0) !== 0) {
      throw new RangeError(`${fn}: a failure of '${names[event]}' must not repair the system`);
    }
    return diagram.node(event, lo, hi);
  };
  return build(0);
}

/**
 * Create the distribution of the time to failure of a system that a fault tree describes: the
 * events are independent, and event `x` happens at a random time with the given distribution.
 *
 * Wolfram: `FailureDistribution[bexpr, {{x1, dist1}, ...}]`. The Boolean expression is a tree of
 * gates, or a function of the failed events that returns `true` when the system has failed (it must
 * be monotone: one more failure cannot repair the system). The probability is exact, by a binary
 * decision diagram, and one event can be an input of several gates.
 *
 * @param structure - Fault tree, or the structure function
 * @param events - Continuous lifetime distribution of each event, by name
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * // Fails when the pump fails, or when both valves fail.
 * const d = failureDist(
 *   { or: ['pump', { and: ['valve1', 'valve2'] }] },
 *   { pump: exponentialDist(1), valve1: exponentialDist(2), valve2: exponentialDist(2) }
 * );
 * d.cdf(0.5); // 0.6358...
 * ```
 */
export function failureDist(
  structure: FailureGate | FailurePredicate,
  events: Readonly<Record<string, Distribution>>
): Distribution {
  const fn = 'failureDist';
  if (typeof events !== 'object' || events === null) {
    throw new TypeError(`${fn}: events must be an object of distributions`);
  }
  const names = Object.keys(events);
  const parts = names.map((name) => {
    const d = events[name];
    if (typeof d?.cdf !== 'function' || typeof d.sf !== 'function') {
      throw new TypeError(`${fn}: event '${name}' must be a distribution object`);
    }
    if (d.kind === 'discrete') {
      throw new TypeError(`${fn}: event '${name}' must have a continuous distribution`);
    }
    return d;
  });
  const diagram = new DecisionDiagram();
  const root =
    typeof structure === 'function'
      ? compilePredicate(diagram, structure, names, fn)
      : compileGate(diagram, structure, new Map(names.map((name, i) => [name, i])), fn);
  if (root < 2) throw new RangeError(`${fn}: the system must depend on at least one event`);

  // Children always have a smaller index than their parent, so index order is bottom-up.
  const live = new Set<number>([root]);
  for (let id = root; id >= 2; id--) {
    if (!live.has(id)) continue;
    live.add(diagram.nodes[id].lo);
    live.add(diagram.nodes[id].hi);
  }
  const order = [...live].filter((id) => id >= 2).sort((a, b) => a - b);
  /** Failure and survival probability of every live node; no term is subtracted. */
  const evaluate = (q: ArrayLike<f64>, p: ArrayLike<f64>): Map<number, [f64, f64]> => {
    const at = new Map<number, [f64, f64]>([
      [0, [0, 1]],
      [1, [1, 0]],
    ]);
    for (const id of order) {
      const { event, lo, hi } = diagram.nodes[id];
      const [failLo, liveLo] = at.get(lo) ?? [0, 1];
      const [failHi, liveHi] = at.get(hi) ?? [1, 0];
      at.set(id, [p[event] * failLo + q[event] * failHi, p[event] * liveLo + q[event] * liveHi]);
    }
    return at;
  };
  const system = (t: f64): [f64, f64] =>
    evaluate(
      parts.map((d) => d.cdf(t)),
      parts.map((d) => d.sf(t))
    ).get(root) ?? [NaN, NaN];
  const density = (t: f64): f64 => {
    const q = parts.map((d) => d.cdf(t));
    const p = parts.map((d) => d.sf(t));
    const at = evaluate(q, p);
    // Sum of (density of the event) x (probability that the event is critical).
    const reach = new Map<number, f64>([[root, 1]]);
    let total = 0;
    for (let i = order.length - 1; i >= 0; i--) {
      const id = order[i];
      const { event, lo, hi } = diagram.nodes[id];
      const r = reach.get(id) ?? 0;
      reach.set(lo, (reach.get(lo) ?? 0) + r * p[event]);
      reach.set(hi, (reach.get(hi) ?? 0) + r * q[event]);
      const [failLo, liveLo] = at.get(lo) ?? [0, 1];
      const [failHi, liveHi] = at.get(hi) ?? [1, 0];
      const critical = failHi < 0.5 ? failHi - failLo : liveLo - liveHi;
      if (critical > 0 && r > 0) total += r * critical * parts[event].pdf(t);
    }
    return total;
  };
  /** Failure time of the system for given failure times of the events. */
  const systemTime = (times: readonly f64[]): f64 => {
    for (const t of [...times].sort((a, b) => a - b)) {
      let id = root;
      while (id >= 2)
        id = times[diagram.nodes[id].event] <= t ? diagram.nodes[id].hi : diagram.nodes[id].lo;
      if (id === 1) return t;
    }
    return Infinity;
  };

  const bounds = parts.map((d) => d.support());
  const support: [f64, f64] = [
    systemTime(bounds.map((b) => b[0])),
    systemTime(bounds.map((b) => b[1])),
  ];
  const middle = systemTime(parts.map((d) => d.quantile(0.5)));
  const spread = Math.max(...parts.map((d) => d.quantile(0.75) - d.quantile(0.25)));
  const logpdf = (t: f64): f64 => Math.log(density(t));
  const spec = {
    support,
    logpdf,
    pdf: density,
    cdf: (t: f64) => system(t)[0],
    sf: (t: f64) => system(t)[1],
    bracket: [Math.max(support[0], middle - spread), Math.min(support[1], middle + spread)],
    draw: (rng: () => number) => systemTime(parts.map((d) => d.quantile(openUniform(rng)))),
  } as const;
  const rough = defineContinuousFamily({ ...spec, ...UNUSED_MOMENTS, mode: 0 });
  const [lo, hi] = [rough.quantile(1e-6), rough.quantile(1 - 1e-6)];
  return defineContinuousFamily({ ...spec, mode: numericMode(logpdf, lo, hi, 512) });
}

/** Placeholder moments of the helper object that only locates the mode. */
const UNUSED_MOMENTS = { mean: 0, variance: 1, skewness: 0, kurtosis: 0 };
