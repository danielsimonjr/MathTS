/**
 * Industrial statistical quality control: process capability indices (`capability`),
 * Western Electric and Nelson control chart rules (`controlrules`), and Measurement
 * System Analysis Gage R&R (`gagerr`), matching MATLAB Statistics Toolbox conventions.
 */
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { fSF } from '../distribution-functions/cdf-quantile.js';
import { _normalCdfStd } from '../families/scalars.js';
import {
  assertFiniteMatrix2D,
  assertDoeFiniteNumber,
  assertFiniteVector,
} from '../experimental-design/helpers.js';

/** Hartley-Tippett unbiasing constant `d2(n)` for subgroup ranges `n = 2..20`. */
const D2_TABLE: Readonly<Record<number, number>> = {
  2: 1.1283791670955126,
  3: 1.6925687506432689,
  4: 2.058750746,
  5: 2.325928947,
  6: 2.534412721,
  7: 2.704356751,
  8: 2.847200612,
  9: 2.970026324,
  10: 3.077505462,
  11: 3.172873,
  12: 3.258455,
  13: 3.33598,
  14: 3.406763,
  15: 3.471827,
  16: 3.531983,
  17: 3.587884,
  18: 3.640064,
  19: 3.688963,
  20: 3.73495,
};

/** Unbiasing constant `c4(n) = sqrt(2/(n-1)) * Gamma(n/2) / Gamma((n-1)/2)` for sample std. */
function c4Constant(n: number): number {
  if (n <= 1) return 1;
  return Math.sqrt(2 / (n - 1)) * Math.exp(_lgamma(n / 2) - _lgamma((n - 1) / 2));
}

function getD2(n: number): number {
  if (n in D2_TABLE) return D2_TABLE[n];
  // Asymptotic approximation for large subgroup sizes n > 20 (Tippett / Patnaik).
  return (
    2 * Math.sqrt(2 * Math.log(n)) -
    (Math.log(Math.log(n)) + Math.log(4 * Math.PI)) / (2 * Math.sqrt(2 * Math.log(n)))
  );
}

// =============================================================================
// capability
// =============================================================================

/** Options for {@link capability}. */
export interface CapabilityOptions {
  /** Nominal target value for Taguchi index `Cpm` (defaults to `(LSL + USL) / 2`). */
  target?: number;
  /**
   * Explicit within-subgroup standard deviation for `Cp` / `Cpk` (when omitted, equals overall
   * `sigma` for 1-D data or pooled within-subgroup `sigmaWithin` for 2-D subgroup matrices).
   */
  withinStd?: number;
}

/** Process capability and performance indices returned by {@link capability}. */
export interface CapabilityResult {
  /** Sample mean `mu`. */
  mu: number;
  /** Overall sample standard deviation `sigma` (`ddof = 1`). */
  sigma: number;
  /** Within-subgroup standard deviation used for `Cp` / `Cpk`. */
  sigmaWithin: number;
  /** Estimated total out-of-specification probability `Pl + Pu` under `N(mu, sigma^2)`. */
  P: number;
  /** Estimated lower-tail out-of-specification probability `P(X < LSL)`. */
  Pl: number;
  /** Estimated upper-tail out-of-specification probability `P(X > USL)`. */
  Pu: number;
  /** Potential capability index `(USL - LSL) / (6 * sigmaWithin)` (`NaN` if one-sided). */
  Cp: number;
  /** Lower capability index `(mu - LSL) / (3 * sigmaWithin)` (`NaN` if no LSL). */
  Cpl: number;
  /** Upper capability index `(USL - mu) / (3 * sigmaWithin)` (`NaN` if no USL). */
  Cpu: number;
  /** Process capability index `min(Cpl, Cpu)` (or the active one-sided index). */
  Cpk: number;
  /** Overall process performance index `(USL - LSL) / (6 * sigma)`. */
  Pp: number;
  /** Lower process performance index `(mu - LSL) / (3 * sigma)`. */
  Ppl: number;
  /** Upper process performance index `(USL - mu) / (3 * sigma)`. */
  Ppu: number;
  /** Overall process performance index `min(Ppl, Ppu)`. */
  Ppk: number;
  /** Taguchi capability index `(USL - LSL) / (6 * sqrt(sigma^2 + (mu - target)^2))`. */
  Cpm: number;
}

/**
 * Compute process capability (`Cp`, `Cpl`, `Cpu`, `Cpk`, `Cpm`), process performance
 * (`Pp`, `Ppl`, `Ppu`, `Ppk`), and estimated out-of-specification defect probabilities
 * (`P`, `Pl`, `Pu`) (MATLAB `capability`).
 *
 * Accepts either a 1-D vector of observations or a 2-D matrix of equal-size subgroups
 * (`m x k`, where each row is one subgroup). Specification limits `specs = [LSL, USL]`
 * support one-sided bounds via `-Infinity`/`null` for `LSL` or `+Infinity`/`null` for `USL`.
 *
 * @param data - 1-D sample vector (`n >= 2`) or 2-D subgroup matrix (`m x k`)
 * @param specs - Two-element specification limits `[LSL, USL]`
 * @param opts - Optional `{ target, withinStd }`
 * @returns Process capability summary object
 */
export function capability(
  data: readonly number[] | Float64Array | readonly (readonly number[])[],
  specs: readonly [number | null, number | null],
  opts?: CapabilityOptions
): CapabilityResult {
  if (!Array.isArray(specs) || specs.length !== 2) {
    throw new TypeError('capability: specs must be a 2-element array [LSL, USL]');
  }
  const rawL = specs[0];
  const rawU = specs[1];
  const lsl = rawL === null ? -Infinity : rawL;
  const usl = rawU === null ? Infinity : rawU;
  if (typeof lsl !== 'number' || typeof usl !== 'number') {
    throw new TypeError('capability: specs entries must be numbers or null');
  }
  if (Number.isNaN(lsl) || Number.isNaN(usl)) {
    throw new RangeError('capability: specification limits must not be NaN');
  }
  if (lsl >= usl) {
    throw new RangeError(`capability: LSL (${lsl}) must be strictly less than USL (${usl})`);
  }
  const hasL = Number.isFinite(lsl);
  const hasU = Number.isFinite(usl);
  if (!hasL && !hasU) {
    throw new RangeError('capability: at least one specification limit must be finite');
  }

  let flat: number[];
  let sigmaWithin: number;

  if (Array.isArray(data) && data.length > 0 && Array.isArray(data[0])) {
    const mat = assertFiniteMatrix2D('capability', 'data', data, 1, 2);
    const m = mat.length;
    const k = mat[0].length;
    flat = [];
    let ssWithin = 0;
    for (let i = 0; i < m; i++) {
      let rowSum = 0;
      for (let j = 0; j < k; j++) {
        rowSum += mat[i][j];
        flat.push(mat[i][j]);
      }
      const rowMean = rowSum / k;
      for (let j = 0; j < k; j++) {
        const d = mat[i][j] - rowMean;
        ssWithin += d * d;
      }
    }
    const dfWithin = m * (k - 1);
    const sPooled = Math.sqrt(ssWithin / dfWithin);
    sigmaWithin = sPooled / c4Constant(dfWithin + 1);
  } else {
    flat = assertFiniteVector('capability', 'data', data, 2);
    sigmaWithin = NaN;
  }

  const n = flat.length;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += flat[i];
  const mu = sum / n;
  let ss = 0;
  for (let i = 0; i < n; i++) {
    const d = flat[i] - mu;
    ss += d * d;
  }
  const sigma = Math.sqrt(ss / (n - 1));

  if (opts?.withinStd !== undefined) {
    sigmaWithin = assertDoeFiniteNumber('capability', 'withinStd', opts.withinStd);
    if (sigmaWithin <= 0) {
      throw new RangeError('capability: withinStd must be strictly positive');
    }
  } else if (Number.isNaN(sigmaWithin)) {
    sigmaWithin = sigma;
  }

  const Pl = hasL ? (sigma === 0 ? (mu < lsl ? 1 : 0) : _normalCdfStd((lsl - mu) / sigma)) : 0;
  const Pu = hasU ? (sigma === 0 ? (mu > usl ? 1 : 0) : _normalCdfStd((mu - usl) / sigma)) : 0;
  const P = Pl + Pu;

  const Cp = hasL && hasU ? (usl - lsl) / (6 * sigmaWithin) : NaN;
  const Cpl = hasL ? (mu - lsl) / (3 * sigmaWithin) : NaN;
  const Cpu = hasU ? (usl - mu) / (3 * sigmaWithin) : NaN;
  const Cpk = hasL && hasU ? Math.min(Cpl, Cpu) : hasL ? Cpl : Cpu;

  const Pp = hasL && hasU ? (usl - lsl) / (6 * sigma) : NaN;
  const Ppl = hasL ? (mu - lsl) / (3 * sigma) : NaN;
  const Ppu = hasU ? (usl - mu) / (3 * sigma) : NaN;
  const Ppk = hasL && hasU ? Math.min(Ppl, Ppu) : hasL ? Ppl : Ppu;

  let Cpm = NaN;
  if (hasL && hasU) {
    const target =
      opts?.target === undefined
        ? 0.5 * (lsl + usl)
        : assertDoeFiniteNumber('capability', 'target', opts.target);
    const tau = Math.sqrt(sigma * sigma + (mu - target) * (mu - target));
    Cpm = (usl - lsl) / (6 * tau);
  }

  return { mu, sigma, sigmaWithin, P, Pl, Pu, Cp, Cpl, Cpu, Cpk, Pp, Ppl, Ppu, Ppk, Cpm };
}

// =============================================================================
// controlrules (Western Electric & Nelson control chart rules)
// =============================================================================

/** Supported control chart rule identifier (Western Electric `we1..we4`, Nelson `n1..n8`). */
export type ControlRuleName =
  'we1' | 'we2' | 'we3' | 'we4' | 'n1' | 'n2' | 'n3' | 'n4' | 'n5' | 'n6' | 'n7' | 'n8';

/** Rule specification accepted by {@link controlrules}: individual rule, shorthand `'we'` / `'nelson'`, or list. */
export type ControlRuleSpec =
  ControlRuleName | 'we' | 'nelson' | readonly (ControlRuleName | 'we' | 'nelson')[];

/** Result of {@link controlrules}. */
export interface ControlRulesResult {
  /** Boolean matrix (`n x numRules`); `violations[i][r]` is `true` if point `i` violates `rules[r]`. */
  violations: boolean[][];
  /** Boolean vector (`n`); `anyViolation[i]` is `true` if point `i` violates at least one rule. */
  anyViolation: boolean[];
  /** Expanded canonical list of evaluated rule names. */
  rules: ControlRuleName[];
  /** Map from each rule name to the 0-based observation indices where that rule triggered. */
  violatedIndices: Record<string, number[]>;
}

const VALID_RULE_MAP = new Map<string, ControlRuleName>([
  ['we1', 'we1'],
  ['we2', 'we2'],
  ['we3', 'we3'],
  ['we4', 'we4'],
  ['n1', 'n1'],
  ['n2', 'n2'],
  ['n3', 'n3'],
  ['n4', 'n4'],
  ['n5', 'n5'],
  ['n6', 'n6'],
  ['n7', 'n7'],
  ['n8', 'n8'],
]);

function expandRuleSpec(spec: ControlRuleSpec): ControlRuleName[] {
  const raw = typeof spec === 'string' ? [spec] : Array.isArray(spec) ? [...spec] : null;
  if (raw === null || raw.length === 0) {
    throw new TypeError(
      'controlrules: rules must be a rule name string or non-empty array of rule names'
    );
  }
  const out: ControlRuleName[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') {
      throw new TypeError('controlrules: each rule identifier must be a string');
    }
    const lower = item.toLowerCase();
    if (lower === 'we') {
      out.push('we1', 'we2', 'we3', 'we4');
    } else if (lower === 'nelson') {
      out.push('n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8');
    } else {
      const matched = VALID_RULE_MAP.get(lower);
      if (matched !== undefined) {
        out.push(matched);
      } else {
        throw new RangeError(
          `controlrules: unknown rule '${item}' (expected we1..we4, n1..n8, 'we', or 'nelson')`
        );
      }
    }
  }
  return out;
}

/**
 * Evaluate Western Electric (`we1`..`we4`) and Nelson (`n1`..`n8`) Statistical Process Control
 * (SPC) chart violation rules (MATLAB `controlrules`).
 *
 * Rules implemented:
 * - `we1` / `n1`: 1 point beyond `3σ` from centerline
 * - `we2` / `n5`: 2 of 3 consecutive points beyond `2σ` on the same side of centerline
 * - `we3` / `n6`: 4 of 5 consecutive points beyond `1σ` on the same side of centerline
 * - `we4`: 8 consecutive points on the same side of centerline
 * - `n2`: 9 consecutive points on the same side of centerline
 * - `n3`: 6 consecutive points strictly increasing or strictly decreasing
 * - `n4`: 14 consecutive points alternating up and down
 * - `n7`: 15 consecutive points within `1σ` of centerline (stratification)
 * - `n8`: 8 consecutive points beyond `1σ` on either side of centerline (mixture)
 *
 * @param rules - Rule name(s) or `'we'` / `'nelson'` shorthand
 * @param x - Charted series of length `n`
 * @param cl - Centerline (scalar or length-`n` vector)
 * @param se - Standard error (positive scalar or length-`n` vector)
 * @returns `{ violations, anyViolation, rules, violatedIndices }`
 */
export function controlrules(
  rules: ControlRuleSpec,
  x: readonly number[] | Float64Array,
  cl: number | readonly number[] | Float64Array,
  se: number | readonly number[] | Float64Array
): ControlRulesResult {
  const ruleList = expandRuleSpec(rules);
  const xVec = assertFiniteVector('controlrules', 'x', x, 1);
  const n = xVec.length;

  let clVec: number[];
  if (typeof cl === 'number') {
    const v = assertDoeFiniteNumber('controlrules', 'cl', cl);
    clVec = new Array<number>(n).fill(v);
  } else {
    clVec = assertFiniteVector('controlrules', 'cl', cl, n);
    if (clVec.length !== n) {
      throw new RangeError(`controlrules: cl length (${clVec.length}) must match x length (${n})`);
    }
  }

  let seVec: number[];
  if (typeof se === 'number') {
    const v = assertDoeFiniteNumber('controlrules', 'se', se);
    if (v <= 0) throw new RangeError('controlrules: se must be strictly positive');
    seVec = new Array<number>(n).fill(v);
  } else {
    seVec = assertFiniteVector('controlrules', 'se', se, n);
    if (seVec.length !== n) {
      throw new RangeError(`controlrules: se length (${seVec.length}) must match x length (${n})`);
    }
    for (let i = 0; i < n; i++) {
      if (seVec[i] <= 0) throw new RangeError(`controlrules: se[${i}] must be strictly positive`);
    }
  }

  const z = new Float64Array(n);
  for (let i = 0; i < n; i++) z[i] = (xVec[i] - clVec[i]) / seVec[i];

  const evalSingleRule = (rule: ControlRuleName): boolean[] => {
    const flags = new Array<boolean>(n).fill(false);
    switch (rule) {
      case 'we1':
      case 'n1':
        for (let i = 0; i < n; i++) flags[i] = Math.abs(z[i]) > 3;
        break;
      case 'we2':
      case 'n5':
        // 2 out of 3 consecutive points > 2 sigma on the same side (triggered at current point).
        for (let i = 1; i < n; i++) {
          const start = Math.max(0, i - 2);
          if (z[i] > 2) {
            let cnt = 0;
            for (let k = start; k <= i; k++) if (z[k] > 2) cnt++;
            flags[i] = cnt >= 2;
          } else if (z[i] < -2) {
            let cnt = 0;
            for (let k = start; k <= i; k++) if (z[k] < -2) cnt++;
            flags[i] = cnt >= 2;
          }
        }
        break;
      case 'we3':
      case 'n6':
        // 4 out of 5 consecutive points > 1 sigma on the same side (triggered at current point).
        for (let i = 3; i < n; i++) {
          const start = Math.max(0, i - 4);
          if (z[i] > 1) {
            let cnt = 0;
            for (let k = start; k <= i; k++) if (z[k] > 1) cnt++;
            flags[i] = cnt >= 4;
          } else if (z[i] < -1) {
            let cnt = 0;
            for (let k = start; k <= i; k++) if (z[k] < -1) cnt++;
            flags[i] = cnt >= 4;
          }
        }
        break;
      case 'we4':
      case 'n2': {
        const runLen = rule === 'we4' ? 8 : 9;
        let posRun = 0;
        let negRun = 0;
        for (let i = 0; i < n; i++) {
          if (z[i] > 0) {
            posRun++;
            negRun = 0;
          } else if (z[i] < 0) {
            negRun++;
            posRun = 0;
          } else {
            posRun = 0;
            negRun = 0;
          }
          flags[i] = posRun >= runLen || negRun >= runLen;
        }
        break;
      }
      case 'n3': {
        // 6 consecutive points strictly increasing or strictly decreasing.
        let incRun = 1;
        let decRun = 1;
        for (let i = 1; i < n; i++) {
          if (xVec[i] > xVec[i - 1]) {
            incRun++;
            decRun = 1;
          } else if (xVec[i] < xVec[i - 1]) {
            decRun++;
            incRun = 1;
          } else {
            incRun = 1;
            decRun = 1;
          }
          flags[i] = incRun >= 6 || decRun >= 6;
        }
        break;
      }
      case 'n4': {
        // 14 consecutive points alternating up and down (13 strictly alternating steps).
        let altPoints = 1;
        let prevDir = 0;
        for (let i = 1; i < n; i++) {
          const dir = xVec[i] > xVec[i - 1] ? 1 : xVec[i] < xVec[i - 1] ? -1 : 0;
          if (dir === 0) {
            altPoints = 1;
            prevDir = 0;
          } else if (prevDir === 0) {
            altPoints = 2;
            prevDir = dir;
          } else if (dir === -prevDir) {
            altPoints++;
            prevDir = dir;
          } else {
            altPoints = 2;
            prevDir = dir;
          }
          flags[i] = altPoints >= 14;
        }
        break;
      }
      case 'n7': {
        // 15 consecutive points within 1 sigma of centerline.
        let run = 0;
        for (let i = 0; i < n; i++) {
          if (Math.abs(z[i]) < 1) run++;
          else run = 0;
          flags[i] = run >= 15;
        }
        break;
      }
      case 'n8': {
        // 8 consecutive points beyond 1 sigma on either side of centerline.
        let run = 0;
        for (let i = 0; i < n; i++) {
          if (Math.abs(z[i]) > 1) run++;
          else run = 0;
          flags[i] = run >= 8;
        }
        break;
      }
    }
    return flags;
  };

  const perRule = ruleList.map(evalSingleRule);
  const numRules = ruleList.length;
  const violations: boolean[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: numRules }, (_, r) => perRule[r][i])
  );
  const anyViolation = violations.map((row) => row.some(Boolean));
  const violatedIndices: Record<string, number[]> = {};
  for (let r = 0; r < numRules; r++) {
    const idxs: number[] = [];
    for (let i = 0; i < n; i++) {
      if (perRule[r][i]) idxs.push(i);
    }
    violatedIndices[ruleList[r]] = idxs;
  }

  return { violations, anyViolation, rules: ruleList, violatedIndices };
}

// =============================================================================
// gagerr (Measurement System Analysis — ANOVA & Xbar-R Gage R&R)
// =============================================================================

/** Options for {@link gagerr}. */
export interface GageRROptions {
  /**
   * Analysis model (default `'interaction'`):
   * - `'interaction'`: two-way random-effects ANOVA with part × operator interaction
   * - `'linear'`: additive two-way ANOVA without interaction (pools interaction into repeatability)
   */
  model?: 'interaction' | 'linear';
  /** Estimation method: `'anova'` (default, exact MATLAB `gagerr`) or `'xbar-r'` (range method). */
  method?: 'anova' | 'xbar-r';
  /** Study variation multiplier (default `6` for `6σ`; AIAG also uses `5.15`). */
  studyVarMultiplier?: number;
  /** Optional specification tolerance width (`USL - LSL`) for `%Tolerance` calculation. */
  tolerance?: number;
}

/** One row in the Gage R&R ANOVA table. */
export interface GageRRAnovaRow {
  source: 'Part' | 'Operator' | 'Interaction' | 'Repeatability' | 'Total';
  ss: number;
  df: number;
  ms: number;
  fStat: number;
  pValue: number;
}

/** Variance component summary returned by {@link gagerr}. */
export interface GageRRVarianceComponents {
  repeatability: number;
  operator: number;
  interaction: number;
  reproducibility: number;
  gageRR: number;
  partToPart: number;
  total: number;
}

/** Result returned by {@link gagerr}. */
export interface GageRRResult {
  /** Method used (`'anova'` or `'xbar-r'`). */
  method: 'anova' | 'xbar-r';
  /** Model used (`'interaction'` or `'linear'`). */
  model: 'interaction' | 'linear';
  /** Number of distinct parts `a`. */
  numParts: number;
  /** Number of distinct operators `b`. */
  numOperators: number;
  /** Number of replicates `n` per `(part, operator)` cell. */
  numReplicates: number;
  /** Variance components (clamped at `>= 0` per AIAG / MATLAB `gagerr`). */
  varianceComponents: GageRRVarianceComponents;
  /** Percent contribution of each variance component to `total` variance (`0..100`). */
  percentContribution: GageRRVarianceComponents;
  /** Standard deviation (`sqrt(varianceComponent)`) for each source. */
  stdDev: GageRRVarianceComponents;
  /** Study variation (`studyVarMultiplier * stdDev`) for each source. */
  studyVariation: GageRRVarianceComponents;
  /** Percent study variation (`100 * stdDev / stdDev.total`) for each source. */
  percentStudyVar: GageRRVarianceComponents;
  /** Percent of specification tolerance (`100 * studyVariation / tolerance`) when `tolerance` is given. */
  percentTolerance?: GageRRVarianceComponents;
  /** Number of distinct categories (`floor(1.41 * stdPartToPart / stdGageRR)`). */
  ndc: number;
  /** Two-way ANOVA table (populated when `method === 'anova'`). */
  anovaTable?: GageRRAnovaRow[];
}

function isCubeInput(
  val: readonly number[] | Float64Array | readonly (readonly (readonly number[])[])[]
): val is readonly (readonly (readonly number[])[])[] {
  return Array.isArray(val) && val.length > 0 && Array.isArray(val[0]);
}

function isGageRROptions(v: unknown): v is GageRROptions {
  return v !== undefined && v !== null && typeof v === 'object' && !Array.isArray(v);
}

/**
 * Perform a balanced two-way Measurement System Analysis (Gage Repeatability & Reproducibility)
 * using either the ANOVA method (default, matching MATLAB `gagerr`) or the Xbar-R range method.
 *
 * Accepts either:
 * 1. `gagerr(y, [part, operator], opts?)` — measurement vector `y` and grouping vectors `[part, operator]`
 * 2. `gagerr(y3d, opts?)` — balanced 3-D array `y3d[part][operator][replicate]`
 *
 * @param yOrCube - 1-D measurement vector or 3-D `[part][operator][rep]` array
 * @param groupsOrOpts - `[partLabels, operatorLabels]` tuple (when `y` is 1-D) or options
 * @param opts - Optional `{ model, method, studyVarMultiplier, tolerance }`
 * @returns Full Gage R&R variance components, study variation, `%StudyVar`, `ndc`, and ANOVA table
 */
export function gagerr(
  y: readonly number[] | Float64Array,
  groups: readonly [readonly (number | string)[], readonly (number | string)[]],
  opts?: GageRROptions
): GageRRResult;
export function gagerr(
  yCube: readonly (readonly (readonly number[])[])[],
  opts?: GageRROptions
): GageRRResult;
export function gagerr(
  yOrCube: readonly number[] | Float64Array | readonly (readonly (readonly number[])[])[],
  groupsOrOpts?:
    readonly [readonly (number | string)[], readonly (number | string)[]] | GageRROptions,
  opts?: GageRROptions
): GageRRResult {
  let cube: number[][][];
  let options: GageRROptions | undefined;

  if (isCubeInput(yOrCube)) {
    // 3-D cube form: y[part][operator][rep].
    options = isGageRROptions(groupsOrOpts) ? groupsOrOpts : opts;
    const rawCube = yOrCube;
    const a = rawCube.length;
    if (a < 2) throw new RangeError('gagerr: need at least 2 parts');
    if (!Array.isArray(rawCube[0]) || rawCube[0].length < 2) {
      throw new RangeError('gagerr: need at least 2 operators');
    }
    const b = rawCube[0].length;
    if (!Array.isArray(rawCube[0][0]) || rawCube[0][0].length < 2) {
      throw new RangeError('gagerr: need at least 2 replicates per (part, operator) cell');
    }
    const r = rawCube[0][0].length;
    cube = Array.from({ length: a }, (_, i) => {
      if (!Array.isArray(rawCube[i]) || rawCube[i].length !== b) {
        throw new RangeError('gagerr: unbalanced operator count across parts');
      }
      return Array.from({ length: b }, (_, j) => {
        const cell = assertFiniteVector('gagerr', `y[${i}][${j}]`, rawCube[i][j], r);
        if (cell.length !== r) {
          throw new RangeError(
            'gagerr: balanced design required (equal replicate counts per cell)'
          );
        }
        return cell;
      });
    });
  } else {
    // Vector + [part, operator] grouping form.
    const yVec = assertFiniteVector('gagerr', 'y', yOrCube, 4);
    const nTotal = yVec.length;
    if (!Array.isArray(groupsOrOpts) || groupsOrOpts.length !== 2) {
      throw new TypeError('gagerr: second argument must be [partLabels, operatorLabels]');
    }
    const [partLabels, opLabels] = groupsOrOpts;
    if (!Array.isArray(partLabels) || !Array.isArray(opLabels)) {
      throw new TypeError('gagerr: part and operator labels must be arrays');
    }
    if (partLabels.length !== nTotal || opLabels.length !== nTotal) {
      throw new RangeError('gagerr: part and operator label lengths must match y length');
    }
    options = opts;

    const partMap = new Map<number | string, number>();
    const opMap = new Map<number | string, number>();
    for (const p of partLabels) if (!partMap.has(p)) partMap.set(p, partMap.size);
    for (const o of opLabels) if (!opMap.has(o)) opMap.set(o, opMap.size);

    const a = partMap.size;
    const b = opMap.size;
    if (a < 2 || b < 2) {
      throw new RangeError('gagerr: need at least 2 distinct parts and 2 distinct operators');
    }
    cube = Array.from({ length: a }, () => Array.from({ length: b }, () => []));
    for (let i = 0; i < nTotal; i++) {
      cube[partMap.get(partLabels[i])!][opMap.get(opLabels[i])!].push(yVec[i]);
    }
    const r = cube[0][0].length;
    if (r < 2) {
      throw new RangeError('gagerr: need at least 2 replicates per (part, operator) cell');
    }
    for (let i = 0; i < a; i++) {
      for (let j = 0; j < b; j++) {
        if (cube[i][j].length !== r) {
          throw new RangeError(
            'gagerr: balanced design required (all cells must have equal replicates)'
          );
        }
      }
    }
  }

  const method = options?.method ?? 'anova';
  if (method !== 'anova' && method !== 'xbar-r') {
    throw new TypeError("gagerr: method must be 'anova' or 'xbar-r'");
  }
  const model = options?.model ?? 'interaction';
  if (model !== 'interaction' && model !== 'linear') {
    throw new TypeError("gagerr: model must be 'interaction' or 'linear'");
  }
  const kMult =
    options?.studyVarMultiplier === undefined
      ? 6
      : assertDoeFiniteNumber('gagerr', 'studyVarMultiplier', options.studyVarMultiplier);
  if (kMult <= 0) throw new RangeError('gagerr: studyVarMultiplier must be positive');

  let tol: number | undefined;
  if (options?.tolerance !== undefined) {
    tol = assertDoeFiniteNumber('gagerr', 'tolerance', options.tolerance);
    if (tol <= 0) throw new RangeError('gagerr: tolerance must be positive');
  }

  const a = cube.length;
  const b = cube[0].length;
  const n = cube[0][0].length;

  // Cell, part, operator, and grand means.
  let grandSum = 0;
  const cellMeans: number[][] = Array.from({ length: a }, () => new Array<number>(b));
  const partMeans = new Array<number>(a).fill(0);
  const opMeans = new Array<number>(b).fill(0);

  for (let i = 0; i < a; i++) {
    for (let j = 0; j < b; j++) {
      let cs = 0;
      for (let k = 0; k < n; k++) cs += cube[i][j][k];
      const cm = cs / n;
      cellMeans[i][j] = cm;
      partMeans[i] += cs;
      opMeans[j] += cs;
      grandSum += cs;
    }
  }
  for (let i = 0; i < a; i++) partMeans[i] /= b * n;
  for (let j = 0; j < b; j++) opMeans[j] /= a * n;
  const grandMean = grandSum / (a * b * n);

  let vc: GageRRVarianceComponents;
  let anovaTable: GageRRAnovaRow[] | undefined;

  if (method === 'anova') {
    let ssPart = 0;
    for (let i = 0; i < a; i++) ssPart += (partMeans[i] - grandMean) ** 2;
    ssPart *= b * n;

    let ssOp = 0;
    for (let j = 0; j < b; j++) ssOp += (opMeans[j] - grandMean) ** 2;
    ssOp *= a * n;

    let ssInt = 0;
    let ssRep = 0;
    for (let i = 0; i < a; i++) {
      for (let j = 0; j < b; j++) {
        const d = cellMeans[i][j] - partMeans[i] - opMeans[j] + grandMean;
        ssInt += d * d;
        for (let k = 0; k < n; k++) {
          const e = cube[i][j][k] - cellMeans[i][j];
          ssRep += e * e;
        }
      }
    }
    ssInt *= n;
    const ssTotal = ssPart + ssOp + ssInt + ssRep;

    const dfPart = a - 1;
    const dfOp = b - 1;
    const dfInt = dfPart * dfOp;
    const dfRepRaw = a * b * (n - 1);
    const dfTotal = a * b * n - 1;

    if (model === 'interaction') {
      const msPart = ssPart / dfPart;
      const msOp = ssOp / dfOp;
      const msInt = ssInt / dfInt;
      const msRep = ssRep / dfRepRaw;

      const fInt = msRep === 0 ? (msInt === 0 ? 0 : Infinity) : msInt / msRep;
      const fPart = msInt === 0 ? (msPart === 0 ? 0 : Infinity) : msPart / msInt;
      const fOp = msInt === 0 ? (msOp === 0 ? 0 : Infinity) : msOp / msInt;

      anovaTable = [
        {
          source: 'Part',
          ss: ssPart,
          df: dfPart,
          ms: msPart,
          fStat: fPart,
          pValue: fSF(fPart, dfPart, dfInt),
        },
        {
          source: 'Operator',
          ss: ssOp,
          df: dfOp,
          ms: msOp,
          fStat: fOp,
          pValue: fSF(fOp, dfOp, dfInt),
        },
        {
          source: 'Interaction',
          ss: ssInt,
          df: dfInt,
          ms: msInt,
          fStat: fInt,
          pValue: fSF(fInt, dfInt, dfRepRaw),
        },
        { source: 'Repeatability', ss: ssRep, df: dfRepRaw, ms: msRep, fStat: NaN, pValue: NaN },
        { source: 'Total', ss: ssTotal, df: dfTotal, ms: NaN, fStat: NaN, pValue: NaN },
      ];

      const varRep = msRep;
      const varInt = Math.max(0, (msInt - msRep) / n);
      const varOp = Math.max(0, (msOp - msInt) / (a * n));
      const varRepro = varOp + varInt;
      const varGageRR = varRep + varRepro;
      const varPart = Math.max(0, (msPart - msInt) / (b * n));
      const varTotal = varGageRR + varPart;
      vc = {
        repeatability: varRep,
        operator: varOp,
        interaction: varInt,
        reproducibility: varRepro,
        gageRR: varGageRR,
        partToPart: varPart,
        total: varTotal,
      };
    } else {
      // Linear (additive) model pools interaction SS and df into repeatability.
      const ssErr = ssRep + ssInt;
      const dfErr = dfRepRaw + dfInt;
      const msPart = ssPart / dfPart;
      const msOp = ssOp / dfOp;
      const msErr = ssErr / dfErr;

      const fPart = msErr === 0 ? (msPart === 0 ? 0 : Infinity) : msPart / msErr;
      const fOp = msErr === 0 ? (msOp === 0 ? 0 : Infinity) : msOp / msErr;

      anovaTable = [
        {
          source: 'Part',
          ss: ssPart,
          df: dfPart,
          ms: msPart,
          fStat: fPart,
          pValue: fSF(fPart, dfPart, dfErr),
        },
        {
          source: 'Operator',
          ss: ssOp,
          df: dfOp,
          ms: msOp,
          fStat: fOp,
          pValue: fSF(fOp, dfOp, dfErr),
        },
        { source: 'Repeatability', ss: ssErr, df: dfErr, ms: msErr, fStat: NaN, pValue: NaN },
        { source: 'Total', ss: ssTotal, df: dfTotal, ms: NaN, fStat: NaN, pValue: NaN },
      ];

      const varRep = msErr;
      const varOp = Math.max(0, (msOp - msErr) / (a * n));
      const varRepro = varOp;
      const varGageRR = varRep + varRepro;
      const varPart = Math.max(0, (msPart - msErr) / (b * n));
      const varTotal = varGageRR + varPart;
      vc = {
        repeatability: varRep,
        operator: varOp,
        interaction: 0,
        reproducibility: varRepro,
        gageRR: varGageRR,
        partToPart: varPart,
        total: varTotal,
      };
    }
  } else {
    // AIAG Xbar-R range method.
    let sumRange = 0;
    for (let i = 0; i < a; i++) {
      for (let j = 0; j < b; j++) {
        let lo = Infinity;
        let hi = -Infinity;
        for (let k = 0; k < n; k++) {
          const v = cube[i][j][k];
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
        sumRange += hi - lo;
      }
    }
    const rBarBar = sumRange / (a * b);
    const ev = rBarBar / getD2(n);
    const xDiff = Math.max(...opMeans) - Math.min(...opMeans);
    const avSq = Math.max(0, (xDiff / getD2(b)) ** 2 - (ev * ev) / (a * n));
    const rPart = Math.max(...partMeans) - Math.min(...partMeans);
    const pv = rPart / getD2(a);

    const varRep = ev * ev;
    const varOp = avSq;
    const varRepro = varOp;
    const varGageRR = varRep + varRepro;
    const varPart = pv * pv;
    const varTotal = varGageRR + varPart;
    vc = {
      repeatability: varRep,
      operator: varOp,
      interaction: 0,
      reproducibility: varRepro,
      gageRR: varGageRR,
      partToPart: varPart,
      total: varTotal,
    };
  }

  const mapVC = (fn: (v: number) => number): GageRRVarianceComponents => ({
    repeatability: fn(vc.repeatability),
    operator: fn(vc.operator),
    interaction: fn(vc.interaction),
    reproducibility: fn(vc.reproducibility),
    gageRR: fn(vc.gageRR),
    partToPart: fn(vc.partToPart),
    total: fn(vc.total),
  });

  const stdDev = mapVC((v) => Math.sqrt(Math.max(0, v)));
  const studyVariation = mapVC((v) => kMult * Math.sqrt(Math.max(0, v)));
  const percentContribution = mapVC((v) => (vc.total > 0 ? (100 * v) / vc.total : 0));
  const percentStudyVar = mapVC((v) =>
    stdDev.total > 0 ? (100 * Math.sqrt(Math.max(0, v))) / stdDev.total : 0
  );
  const percentTolerance =
    tol !== undefined ? mapVC((v) => (100 * kMult * Math.sqrt(Math.max(0, v))) / tol!) : undefined;

  const rawNdc =
    stdDev.gageRR > 0 ? Math.floor((Math.SQRT2 * stdDev.partToPart) / stdDev.gageRR) : Infinity;
  const ndc = Number.isFinite(rawNdc) ? Math.max(1, rawNdc) : Infinity;

  return {
    method,
    model,
    numParts: a,
    numOperators: b,
    numReplicates: n,
    varianceComponents: vc,
    percentContribution,
    stdDev,
    studyVariation,
    percentStudyVar,
    ...(percentTolerance !== undefined ? { percentTolerance } : {}),
    ndc,
    ...(anovaTable !== undefined ? { anovaTable } : {}),
  };
}
