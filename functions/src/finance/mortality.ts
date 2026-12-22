/**
 * Actuarial mortality data and life-table survival functions matching Wolfram Language
 * `MortalityData` with deterministic offline actuarial models (US Heligman-Pollard
 * period life tables for Male/Female/Total and analytical Gompertz-Makeham law).
 *
 * @packageDocumentation
 */

import {
  assertFinanceNumber,
  gaussLegendreIntegrate,
  anyFinanceNaN,
  normalizeZero,
} from './validation.js';

/** Built-in actuarial mortality table / model identifiers. */
export type MortalityTableName = 'UnitedStates' | 'US-SSA-Period' | 'GompertzMakeham';

/** Demographic gender selector for tabular mortality tables. */
export type MortalityGender = 'Male' | 'Female' | 'Any' | 'Total';

/** Parameters for the analytical Gompertz-Makeham mortality law `mu(x) = A + B * c^x`. */
export interface GompertzMakehamParams {
  /** Age-independent Makeham hazard component `A >= 0` (default `0.00022`). */
  readonly A?: number;
  /** Gompertz baseline scale `B > 0` (default `2.7e-6`). */
  readonly B?: number;
  /** Gompertz aging base `c > 1` (default `1.124`). */
  readonly c?: number;
}

/** Demographic query specification accepted by `MortalityData`. */
export interface MortalityQuery {
  /** Attained age in years (`>= 0`; tabular tables cover ages `0..119`). */
  readonly age: number;
  /** Gender / sex category for tabular mortality models (default `'Total'`). */
  readonly gender?: MortalityGender;
  /** Mortality model or table identifier (default `'UnitedStates'`). */
  readonly table?: MortalityTableName;
  /** Optional target age `y >= age` for multi-year probabilities (`DeathProbabilityBefore` / `SurvivalProbabilityPast`). */
  readonly targetAge?: number;
  /** Optional parameter override when `table === 'GompertzMakeham'`. */
  readonly params?: GompertzMakehamParams;
}

/** Scalar numeric property names supported by `MortalityData`. */
export type MortalityScalarProperty =
  | 'DeathProbability'
  | 'DeathProbabilityBefore'
  | 'SurvivalProbability'
  | 'SurvivalProbabilityPast'
  | 'DeathRate'
  | 'MortalityForce'
  | 'RemainingLifeExpectancy'
  | 'LifeExpectancy'
  | 'Survivors'
  | 'Deaths';

/** Functional curve property names supported by `MortalityData`. */
export type MortalityFunctionProperty = 'SurvivalFunction' | 'CDF' | 'PDF';

/** All queryable property names supported by `MortalityData`. */
export type MortalityProperty = MortalityScalarProperty | MortalityFunctionProperty | 'All';

/** Complete actuarial metrics record returned by `MortalityData(query, 'All')`. */
export interface MortalityRecord {
  /** Queried age in years. */
  readonly age: number;
  /** Table or model name used. */
  readonly table: MortalityTableName;
  /** Gender category used (`'Total'` for parametric Gompertz-Makeham). */
  readonly gender: MortalityGender;
  /** One-year (or `targetAge - age`-year) probability of death `q_x` (or `_{t}q_x`). */
  readonly deathProbability: number;
  /** One-year (or `targetAge - age`-year) probability of survival `p_x` (or `_{t}p_x`). */
  readonly survivalProbability: number;
  /** Central death rate `m_x = d_x / L_x` (or instantaneous hazard for Gompertz-Makeham). */
  readonly deathRate: number;
  /** Force of mortality `mu_x`. */
  readonly mortalityForce: number;
  /** Remaining life expectancy `e_x` in years. */
  readonly remainingLifeExpectancy: number;
  /** Total expected age at death `age + e_x` in years. */
  readonly lifeExpectancy: number;
  /** Life-table survivors `l_x` out of radix `l_0 = 100,000`. */
  readonly survivors: number;
  /** Expected deaths `d_x = l_x - l_{x+1}` in `[age, age + 1)` out of radix `100,000`. */
  readonly deaths: number;
}

const RADIX = 100_000;
const MAX_TABLE_AGE = 119;

const AVAILABLE_TABLES: readonly MortalityTableName[] = Object.freeze([
  'UnitedStates',
  'US-SSA-Period',
  'GompertzMakeham',
]);

const AVAILABLE_PROPERTIES: readonly MortalityProperty[] = Object.freeze([
  'DeathProbability',
  'DeathProbabilityBefore',
  'SurvivalProbability',
  'SurvivalProbabilityPast',
  'DeathRate',
  'MortalityForce',
  'RemainingLifeExpectancy',
  'LifeExpectancy',
  'Survivors',
  'Deaths',
  'SurvivalFunction',
  'CDF',
  'PDF',
  'All',
]);

interface ComputedLifeTable {
  readonly q: Float64Array;
  readonly l: Float64Array;
  readonly d: Float64Array;
  readonly L: Float64Array;
  readonly T: Float64Array;
  readonly e: Float64Array;
}

/** Heligman-Pollard 8-parameter actuarial mortality curve calibrated to US period life tables. */
interface HeligmanPollardParams {
  readonly A: number;
  readonly B: number;
  readonly C: number;
  readonly D: number;
  readonly E: number;
  readonly F: number;
  readonly G: number;
  readonly H: number;
}

const US_MALE_HP: HeligmanPollardParams = {
  A: 0.00038,
  B: 0.03,
  C: 0.14,
  D: 0.00145,
  E: 4.0,
  F: 25.0,
  G: 0.000046,
  H: 1.0965,
};

const US_FEMALE_HP: HeligmanPollardParams = {
  A: 0.0003,
  B: 0.03,
  C: 0.14,
  D: 0.0005,
  E: 4.2,
  F: 26.0,
  G: 0.000022,
  H: 1.1015,
};

/** Evaluates one-year mortality probability `q_x` from Heligman-Pollard parameters. */
function evalHeligmanPollardQ(x: number, p: HeligmanPollardParams): number {
  if (x >= MAX_TABLE_AGE) return 1.0;
  const t1 = Math.pow(p.A, Math.pow(x + p.B, p.C));
  const t2 = x === 0 ? 0 : p.D * Math.exp(-p.E * Math.pow(Math.log(x / p.F), 2));
  const t3 = p.G * Math.pow(p.H, x);
  const odds = t1 + t2 + t3;
  return Math.min(0.999999, odds / (1 + odds));
}

/** Builds a complete life table (`l_x, d_x, L_x, T_x, e_x`) from `q_0..q_119`. */
function buildLifeTableFromQ(qArr: Float64Array): ComputedLifeTable {
  const n = qArr.length;
  const l = new Float64Array(n + 1);
  const d = new Float64Array(n);
  const L = new Float64Array(n);
  const T = new Float64Array(n);
  const e = new Float64Array(n);

  l[0] = RADIX;
  for (let x = 0; x < n; x++) {
    d[x] = l[x] * qArr[x];
    l[x + 1] = l[x] - d[x];
    // Standard infant separation factor a_0 = 0.1 (so L_0 = l_0 - 0.9 * d_0), uniform a_x = 0.5 otherwise
    const sep = x === 0 ? 0.9 : 0.5;
    L[x] = l[x] - sep * d[x];
  }

  let cumT = 0;
  for (let x = n - 1; x >= 0; x--) {
    cumT += L[x];
    T[x] = cumT;
    e[x] = l[x] > 0 ? T[x] / l[x] : 0;
  }

  return { q: qArr, l, d, L, T, e };
}

const tableCache = new Map<'Male' | 'Female' | 'Total', ComputedLifeTable>();

function getUsLifeTable(gender: MortalityGender): ComputedLifeTable {
  const key: 'Male' | 'Female' | 'Total' =
    gender === 'Male' ? 'Male' : gender === 'Female' ? 'Female' : 'Total';
  const cached = tableCache.get(key);
  if (cached) return cached;

  const q = new Float64Array(MAX_TABLE_AGE + 1);
  for (let x = 0; x <= MAX_TABLE_AGE; x++) {
    if (key === 'Male') {
      q[x] = evalHeligmanPollardQ(x, US_MALE_HP);
    } else if (key === 'Female') {
      q[x] = evalHeligmanPollardQ(x, US_FEMALE_HP);
    } else {
      const qm = evalHeligmanPollardQ(x, US_MALE_HP);
      const qf = evalHeligmanPollardQ(x, US_FEMALE_HP);
      q[x] = x === MAX_TABLE_AGE ? 1.0 : 0.5 * (qm + qf);
    }
  }
  const built = buildLifeTableFromQ(q);
  tableCache.set(key, built);
  return built;
}

/** Evaluates piecewise-constant-force tabular survival `S(t)` for any real `t >= 0`. */
function tabularSurvival(table: ComputedLifeTable, age: number): number {
  if (Number.isNaN(age)) return NaN;
  if (age <= 0) return 1;
  if (age > MAX_TABLE_AGE) return 0;
  const k = Math.floor(age);
  const frac = age - k;
  const lk = table.l[k];
  if (lk <= 0) return 0;
  if (frac === 0) return lk / RADIX;
  const qk = table.q[k];
  if (qk >= 1) return ((1 - frac) * lk) / RADIX;
  return (lk * Math.pow(1 - qk, frac)) / RADIX;
}

/** Evaluates Gompertz-Makeham survival `S(x) = exp(-A*x - (B/ln(c))*(c^x - 1))`. */
function gmSurvival(x: number, A: number, B: number, c: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x <= 0) return 1;
  const lnC = Math.log(c);
  const cumHazard = A * x + (B / lnC) * Math.expm1(x * lnC);
  return Math.exp(-cumHazard);
}

/** Evaluates Gompertz-Makeham conditional survival `_{t}p_x = S(x + t) / S(x)` without underflow. */
function gmCondSurvival(x: number, t: number, A: number, B: number, c: number): number {
  if (t <= 0) return 1;
  const lnC = Math.log(c);
  const cumHazard = A * t + (B / lnC) * Math.pow(c, x) * Math.expm1(t * lnC);
  return Math.exp(-cumHazard);
}

/** Resolves and validates Gompertz-Makeham parameters. */
function resolveGmParams(params?: GompertzMakehamParams): {
  readonly A: number;
  readonly B: number;
  readonly c: number;
} {
  const A = params?.A ?? 0.00022;
  const B = params?.B ?? 2.7e-6;
  const c = params?.c ?? 1.124;
  assertFinanceNumber(A, 'params.A', 'MortalityData');
  assertFinanceNumber(B, 'params.B', 'MortalityData');
  assertFinanceNumber(c, 'params.c', 'MortalityData');
  if (!Number.isFinite(A) || A < 0) {
    throw new RangeError('MortalityData: GompertzMakeham parameter A must be finite and >= 0');
  }
  if (!Number.isFinite(B) || B <= 0) {
    throw new RangeError('MortalityData: GompertzMakeham parameter B must be finite and > 0');
  }
  if (!Number.isFinite(c) || c <= 1) {
    throw new RangeError('MortalityData: GompertzMakeham parameter c must be finite and > 1');
  }
  return { A, B, c };
}

/**
 * Computes complete life expectancy `e_x = integral_0^Inf _{t}p_x dt` for Gompertz-Makeham
 * via Gauss-Legendre quadrature over `[0, tMax]` where `_{tMax}p_x < 1e-16`.
 */
function gmLifeExpectancy(x: number, A: number, B: number, c: number): number {
  const lnC = Math.log(c);
  // Find upper truncation horizon where cumHazard >= 40 (exp(-40) < 4.3e-18)
  const bCx = B * Math.pow(c, x);
  const tUpper = Math.max(
    1,
    Math.min(500, Math.log1p((40 * lnC) / Math.max(bCx, 1e-30)) / lnC + 5)
  );
  return gaussLegendreIntegrate((t) => gmCondSurvival(x, t, A, B, c), 0, tUpper, 32);
}

/**
 * Offline deterministic actuarial mortality tables and survival functions matching
 * Wolfram Language `MortalityData`.
 *
 * Supports:
 * - Metadata inspection:
 *   - `MortalityData('Tables')` or `MortalityData('Countries')`: available models/tables.
 *   - `MortalityData('Properties')`: queryable actuarial properties.
 * - Demographic queries `MortalityData({ age, gender?, table?, targetAge?, params? }, property?)`:
 *   - `'UnitedStates'` / `'US-SSA-Period'`: US period life tables (`'Male'`, `'Female'`, `'Total'`/`'Any'`,
 *     ages `0..119`, radix `l_0 = 100,000`).
 *   - `'GompertzMakeham'`: exact analytical Makeham mortality law `mu(x) = A + B * c^x`
 *     with customizable `{ A, B, c }`.
 *   - Scalar properties: `'DeathProbability'`, `'DeathProbabilityBefore'`, `'SurvivalProbability'`,
 *     `'SurvivalProbabilityPast'`, `'DeathRate'`, `'MortalityForce'`, `'RemainingLifeExpectancy'`,
 *     `'LifeExpectancy'`, `'Survivors'`, `'Deaths'`.
 *   - Curve properties: `'SurvivalFunction'`, `'CDF'`, `'PDF'` (return `(t: number) => number`).
 *   - `'All'` (default when `property` is omitted): returns a complete `MortalityRecord`.
 *
 * @param query - Metadata keyword (`'Tables'`, `'Countries'`, `'Properties'`) or `MortalityQuery` object
 * @param property - Optional property name (default `'All'` for demographic queries)
 * @returns Metadata array, scalar value, curve function, or `MortalityRecord`
 * @throws `TypeError` when `query` or its fields have invalid types
 * @throws `RangeError` when age, gender, table, or property name is out of domain
 *
 * @example
 * ```ts
 * MortalityData({ age: 65, gender: 'Female' }, 'RemainingLifeExpectancy')
 * MortalityData({ age: 40, table: 'GompertzMakeham' }, 'MortalityForce')
 * ```
 */
export function MortalityData(query: 'Tables' | 'Countries'): readonly MortalityTableName[];
export function MortalityData(query: 'Properties'): readonly MortalityProperty[];
export function MortalityData(query: MortalityQuery, property?: 'All'): MortalityRecord;
export function MortalityData(query: MortalityQuery, property: MortalityScalarProperty): number;
export function MortalityData(
  query: MortalityQuery,
  property: MortalityFunctionProperty
): (t: number) => number;
export function MortalityData(
  query: 'Tables' | 'Countries' | 'Properties' | MortalityQuery,
  property: MortalityProperty = 'All'
):
  | readonly MortalityTableName[]
  | readonly MortalityProperty[]
  | MortalityRecord
  | number
  | ((t: number) => number) {
  if (typeof query === 'string') {
    if (query === 'Tables' || query === 'Countries') {
      return AVAILABLE_TABLES;
    }
    if (query === 'Properties') {
      return AVAILABLE_PROPERTIES;
    }
    throw new RangeError(
      `MortalityData: unknown metadata key "${query}" (expected "Tables", "Countries", or "Properties")`
    );
  }

  if (typeof query !== 'object' || query === null) {
    throw new TypeError('MortalityData: expected a query object or metadata keyword');
  }

  const age = assertFinanceNumber(query.age, 'query.age', 'MortalityData');
  const table: MortalityTableName = query.table ?? 'UnitedStates';
  const gender: MortalityGender = query.gender ?? 'Total';
  const targetAge = query.targetAge;

  if (table !== 'UnitedStates' && table !== 'US-SSA-Period' && table !== 'GompertzMakeham') {
    throw new RangeError(`MortalityData: unknown mortality table "${String(table)}"`);
  }
  if (gender !== 'Male' && gender !== 'Female' && gender !== 'Any' && gender !== 'Total') {
    throw new RangeError(`MortalityData: unknown gender "${String(gender)}"`);
  }
  if (targetAge !== undefined) {
    assertFinanceNumber(targetAge, 'query.targetAge', 'MortalityData');
  }

  if (anyFinanceNaN(age, targetAge ?? 0)) {
    if (property === 'SurvivalFunction' || property === 'CDF' || property === 'PDF') {
      return () => NaN;
    }
    if (property === 'All') {
      return {
        age: NaN,
        table,
        gender,
        deathProbability: NaN,
        survivalProbability: NaN,
        deathRate: NaN,
        mortalityForce: NaN,
        remainingLifeExpectancy: NaN,
        lifeExpectancy: NaN,
        survivors: NaN,
        deaths: NaN,
      };
    }
    return NaN;
  }

  if (!Number.isFinite(age) || age < 0) {
    throw new RangeError('MortalityData: age must be a finite number >= 0');
  }
  if (targetAge !== undefined && (!Number.isFinite(targetAge) || targetAge < age)) {
    throw new RangeError('MortalityData: targetAge must be a finite number >= age');
  }

  if (table === 'GompertzMakeham') {
    const { A, B, c } = resolveGmParams(query.params);
    const horizon = targetAge !== undefined ? targetAge - age : 1;
    const pHorizon = gmCondSurvival(age, horizon, A, B, c);
    const qHorizon = 1 - pHorizon;
    const mu = A + B * Math.pow(c, age);
    const sAge = gmSurvival(age, A, B, c);
    const sNext = gmSurvival(age + 1, A, B, c);
    const survivors = RADIX * sAge;
    const deaths = RADIX * (sAge - sNext);
    const remEx = gmLifeExpectancy(age, A, B, c);

    if (property === 'SurvivalFunction') {
      return (t: number) => {
        const tv = assertFinanceNumber(t, 't', 'MortalityData.SurvivalFunction');
        if (Number.isNaN(tv)) return NaN;
        return tv <= 0 ? 1 : gmCondSurvival(age, tv, A, B, c);
      };
    }
    if (property === 'CDF') {
      return (t: number) => {
        const tv = assertFinanceNumber(t, 't', 'MortalityData.CDF');
        if (Number.isNaN(tv)) return NaN;
        return tv <= 0 ? 0 : 1 - gmCondSurvival(age, tv, A, B, c);
      };
    }
    if (property === 'PDF') {
      return (t: number) => {
        const tv = assertFinanceNumber(t, 't', 'MortalityData.PDF');
        if (Number.isNaN(tv)) return NaN;
        if (tv < 0) return 0;
        const haz = A + B * Math.pow(c, age + tv);
        return haz * gmCondSurvival(age, tv, A, B, c);
      };
    }

    const record: MortalityRecord = {
      age,
      table,
      gender: 'Total',
      deathProbability: normalizeZero(qHorizon),
      survivalProbability: normalizeZero(pHorizon),
      deathRate: normalizeZero(mu),
      mortalityForce: normalizeZero(mu),
      remainingLifeExpectancy: normalizeZero(remEx),
      lifeExpectancy: normalizeZero(age + remEx),
      survivors: normalizeZero(survivors),
      deaths: normalizeZero(deaths),
    };
    return selectMortalityProperty(record, property);
  }

  // Tabular US period life table (ages 0..119)
  const idx = Math.round(age);
  if (idx > MAX_TABLE_AGE) {
    throw new RangeError(`MortalityData: age ${age} exceeds table maximum age ${MAX_TABLE_AGE}`);
  }
  const lifeTable = getUsLifeTable(gender);
  const sAtAge = tabularSurvival(lifeTable, age);

  if (property === 'SurvivalFunction') {
    return (t: number) => {
      const tv = assertFinanceNumber(t, 't', 'MortalityData.SurvivalFunction');
      if (Number.isNaN(tv)) return NaN;
      if (tv <= 0) return 1;
      return sAtAge > 0 ? tabularSurvival(lifeTable, age + tv) / sAtAge : 0;
    };
  }
  if (property === 'CDF') {
    return (t: number) => {
      const tv = assertFinanceNumber(t, 't', 'MortalityData.CDF');
      if (Number.isNaN(tv)) return NaN;
      if (tv <= 0) return 0;
      return sAtAge > 0 ? 1 - tabularSurvival(lifeTable, age + tv) / sAtAge : 1;
    };
  }
  if (property === 'PDF') {
    return (t: number) => {
      const tv = assertFinanceNumber(t, 't', 'MortalityData.PDF');
      if (Number.isNaN(tv)) return NaN;
      if (tv < 0 || sAtAge <= 0) return 0;
      const x = age + tv;
      if (x > MAX_TABLE_AGE) return 0;
      const k = Math.floor(x);
      const qk = lifeTable.q[k];
      const condSurv = tabularSurvival(lifeTable, x) / sAtAge;
      const mu = qk >= 1 ? 1 : -Math.log1p(-qk);
      return mu * condSurv;
    };
  }

  let survProb: number;
  let deathProb: number;
  if (targetAge !== undefined) {
    survProb = sAtAge > 0 ? tabularSurvival(lifeTable, targetAge) / sAtAge : 0;
    deathProb = 1 - survProb;
  } else {
    deathProb = lifeTable.q[idx];
    survProb = 1 - deathProb;
  }

  const survivors = lifeTable.l[idx];
  const deaths = lifeTable.d[idx];
  const Lx = lifeTable.L[idx];
  const deathRate = Lx > 0 ? deaths / Lx : 1;
  const qx = lifeTable.q[idx];
  const mortalityForce = qx >= 1 ? Infinity : -Math.log1p(-qx);
  const remEx = lifeTable.e[idx];

  const record: MortalityRecord = {
    age: idx,
    table,
    gender,
    deathProbability: normalizeZero(deathProb),
    survivalProbability: normalizeZero(survProb),
    deathRate: normalizeZero(deathRate),
    mortalityForce: normalizeZero(mortalityForce),
    remainingLifeExpectancy: normalizeZero(remEx),
    lifeExpectancy: normalizeZero(idx + remEx),
    survivors: normalizeZero(survivors),
    deaths: normalizeZero(deaths),
  };
  return selectMortalityProperty(record, property);
}

function selectMortalityProperty(
  record: MortalityRecord,
  property: MortalityProperty
): MortalityRecord | number {
  switch (property) {
    case 'All':
      return record;
    case 'DeathProbability':
    case 'DeathProbabilityBefore':
      return record.deathProbability;
    case 'SurvivalProbability':
    case 'SurvivalProbabilityPast':
      return record.survivalProbability;
    case 'DeathRate':
      return record.deathRate;
    case 'MortalityForce':
      return record.mortalityForce;
    case 'RemainingLifeExpectancy':
      return record.remainingLifeExpectancy;
    case 'LifeExpectancy':
      return record.lifeExpectancy;
    case 'Survivors':
      return record.survivors;
    case 'Deaths':
      return record.deaths;
    default:
      throw new RangeError(`MortalityData: unknown property "${String(property)}"`);
  }
}
