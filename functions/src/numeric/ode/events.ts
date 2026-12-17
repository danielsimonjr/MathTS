import { hermiteCubic } from './hermite-cubic.js';
import { _fArr } from './stiff.js';
import type { ForcingFunction, ODEOptions, SolveODESolution } from './solveODE.js';

type ODEEvents = NonNullable<ODEOptions['events']>;

/** Internal normalised event: `terminal` as a crossing count (0 = never), `direction` as −1/0/+1. */
interface NormalizedEvent {
  g: (t: number, y: number[]) => number;
  terminal: number;
  direction: number;
}

// ---------------------------------------------------------------------------------------------
// Event detection (scipy solve_ivp-style) — pure numeric helpers, plain-number state only.
// ---------------------------------------------------------------------------------------------

/** Normalise `terminal` (true → 1, positive int → that count, else 0 = non-terminal). */
function _terminalCount(t: boolean | number | undefined): number {
  if (t === true) return 1;
  if (typeof t === 'number' && t > 0) return Math.floor(t);
  return 0;
}

/** Normalise `direction` to −1, 0, or +1. */
function _directionSign(d: number | undefined): number {
  return typeof d === 'number' && d !== 0 ? Math.sign(d) : 0;
}

/** Normalise the `events` option (function/attributes or object form, single or array). */
function _normalizeEvents(events: ODEEvents): NormalizedEvent[] {
  const list = Array.isArray(events) ? events : [events];
  return list.map((spec) => {
    if (typeof spec === 'function') {
      return {
        g: spec,
        terminal: _terminalCount(spec.terminal),
        direction: _directionSign(spec.direction),
      };
    }
    if (typeof spec?.event !== 'function') {
      throw new TypeError(
        'solveODE: each "events" entry must be a function or an object with an "event" function'
      );
    }
    return {
      g: spec.event,
      terminal: _terminalCount(spec.terminal),
      direction: _directionSign(spec.direction),
    };
  });
}

/**
 * Locate the zero of `gEval` in `[ta, tb]` by bisection, given endpoint values `ga`, `gb` that
 * straddle zero (or `gb === 0`). Works for forward (`ta < tb`) or backward (`ta > tb`) steps.
 */
function _bisectEventRoot(
  gEval: (t: number) => number,
  ta: number,
  tb: number,
  ga: number,
  gb: number
): number {
  if (gb === 0) return tb;
  if (ga === 0) return ta;
  let a = ta;
  let b = tb;
  let gaCur = ga;
  for (let iter = 0; iter < 100; iter++) {
    const m = 0.5 * (a + b);
    const gm = gEval(m);
    if (gm === 0 || Math.abs(b - a) <= 1e-15 * Math.max(1, Math.abs(m))) return m;
    if (gaCur < 0 === gm < 0) {
      a = m;
      gaCur = gm;
    } else {
      b = m;
    }
  }
  return 0.5 * (a + b);
}

/** A located event crossing within one accepted step. */
interface EventHit {
  eventIndex: number;
  tStar: number;
  yStar: number[];
}

/**
 * Scan the accepted-step trajectory for zero crossings of each event function, honouring
 * `direction`. Crossings are located by cubic-Hermite interpolation + bisection. `terminal` events
 * stop the scan at their required crossing count; the earliest such terminal crossing across all
 * events is returned as `trunc` (with the step index it falls in) so the caller can truncate the
 * returned solution there.
 *
 * @param dir +1 for forward integration (`tf ≥ t0`), −1 for backward — used to order within-step
 *            crossings in integration order.
 */
function _detectEvents(
  f: ForcingFunction,
  tArr: number[],
  yArr: number[][],
  evs: NormalizedEvent[],
  dir: number
): {
  tEvents: number[][];
  yEvents: number[][];
  trunc: { tStar: number; yStar: number[]; stepIndex: number } | null;
} {
  const nEv = evs.length;
  const tEvents: number[][] = evs.map(() => []);
  const yEvents: number[][][] = evs.map(() => []) as unknown as number[][][];
  const remaining = evs.map((e) => e.terminal); // crossings left before a terminal event fires
  let trunc: { tStar: number; yStar: number[]; stepIndex: number } | null = null;

  let gPrev = evs.map((e) => e.g(tArr[0], yArr[0]));

  for (let i = 0; i < tArr.length - 1 && trunc === null; i++) {
    const ta = tArr[i];
    const tb = tArr[i + 1];
    const ya = yArr[i];
    const yb = yArr[i + 1];
    const gCurr = evs.map((e) => e.g(tb, yb));

    // Endpoint derivatives for the Hermite interpolant — computed at most once per step, lazily.
    let fa: number[] | null = null;
    let fb: number[] | null = null;

    const hits: EventHit[] = [];
    for (let e = 0; e < nEv; e++) {
      const ga = gPrev[e];
      const gb = gCurr[e];
      const up = ga < 0 && gb >= 0; // −→+ crossing (strict on ga avoids recounting a shared endpoint)
      const down = ga > 0 && gb <= 0; // +→− crossing
      if (!up && !down) continue;
      const d = evs[e].direction;
      if (d > 0 && !up) continue;
      if (d < 0 && !down) continue;

      let tStar: number;
      let yStar: number[];
      if (gb === 0) {
        tStar = tb;
        yStar = yb.slice();
      } else {
        if (fa === null) {
          fa = _fArr(f, ta, ya);
          fb = _fArr(f, tb, yb);
        }
        const interp = (t: number): number[] => hermiteCubic(ta, tb, ya, yb, fa!, fb!, t);
        tStar = _bisectEventRoot((t) => evs[e].g(t, interp(t)), ta, tb, ga, gb);
        yStar = interp(tStar);
      }
      hits.push({ eventIndex: e, tStar, yStar });
    }

    // Order crossings within the step in integration order, then commit them.
    hits.sort((p, q) => (dir >= 0 ? p.tStar - q.tStar : q.tStar - p.tStar));
    for (const hit of hits) {
      tEvents[hit.eventIndex].push(hit.tStar);
      yEvents[hit.eventIndex].push(hit.yStar);
      if (remaining[hit.eventIndex] > 0) {
        remaining[hit.eventIndex] -= 1;
        if (remaining[hit.eventIndex] === 0) {
          trunc = { tStar: hit.tStar, yStar: hit.yStar, stepIndex: i };
          break;
        }
      }
    }
    gPrev = gCurr;
  }

  return { tEvents, yEvents: yEvents as unknown as number[][], trunc };
}

/**
 * Apply event detection to a computed numeric solution: attach `tEvents`/`yEvents` and, if a
 * terminal event fired, truncate the trajectory at the crossing. Throws if the state is not plain
 * numeric (events need `g(t, y)` numeric arithmetic). The state inside `solveODE` is always a
 * `number[]` per step (a scalar ODE's state is the wrapped `[v]`).
 */
function _applyEvents(
  f: ForcingFunction,
  sol: { t: unknown[]; y: unknown[] },
  events: ODEEvents,
  dir: number
): SolveODESolution {
  const numeric =
    sol.y.every((s) => Array.isArray(s) && (s as unknown[]).every((v) => typeof v === 'number')) &&
    sol.t.every((v) => typeof v === 'number');
  if (!numeric) {
    throw new Error('solveODE: the "events" option requires plain-number state and time');
  }
  const tArr = sol.t as number[];
  const yArr = sol.y as number[][];
  const evs = _normalizeEvents(events);
  const { tEvents, yEvents, trunc } = _detectEvents(f, tArr, yArr, evs, dir);

  if (trunc) {
    const keep = trunc.stepIndex + 1; // accepted points up to and including the step's start
    return {
      t: [...tArr.slice(0, keep), trunc.tStar],
      y: [...yArr.slice(0, keep), trunc.yStar],
      tEvents,
      yEvents,
    };
  }
  return { t: tArr, y: yArr, tEvents, yEvents };
}

export { _applyEvents, _normalizeEvents };
