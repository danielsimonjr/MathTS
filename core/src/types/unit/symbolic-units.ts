/**
 * Unit-carrying symbolic evaluation and dimensional propagation with built-in
 * CODATA 2022 physical constants (Mathcad "units and constants in symbolics").
 *
 * @module @danielsimonjr/mathts-core/types/unit/symbolic-units
 */

import { isUnit } from '../../type-guards/is.js';
import { Unit } from './index.js';
import { DimensionMismatchError, UnitParseError } from './errors.js';
import {
  toSiDimensions,
  toSiDimensionVector,
  type SiDimensionVector,
} from './si-dimension-vector.js';
import type { Dimensions } from './unit-definitions.js';
import { toUnitSystem } from './unit-systems.js';
import { isQuantityVariable, type QuantityVariableValue } from './quantities.js';
import type { UnitInstance } from './unit-types.js';

/** Result of symbolic unit & dimension propagation via {@link symbolicUnits}. */
export interface SymbolicUnitsResult {
  /** Input expression string. */
  readonly expression: string;
  /** Resulting canonical SI `Unit` (valueless when inputs are purely symbolic). */
  readonly unit: UnitInstance;
  /** Formatted SI unit string (empty string when dimensionless). */
  readonly unitString: string;
  /** Seven-component SI dimension exponents. */
  readonly dimensions: Dimensions;
  /** Exact rational SI dimension vector. */
  readonly siDimensions: SiDimensionVector;
  /** Whether the resulting expression is dimensionless. */
  readonly isDimensionless: boolean;
}

/** Options accepted by {@link evaluateWithUnits}. */
export interface EvaluateWithUnitsOptions {
  /** Convert the resulting unit to this display unit string. */
  readonly targetUnit?: string;
  /** Convert the resulting unit into this unit system (`'si'`, `'cgs'`, `'uscs'`, etc.). */
  readonly system?: string;
}

/** Built-in CODATA 2022 physical constants available in symbolic unit expressions. */
const SYMBOLIC_CODATA_SPECS: Readonly<Record<string, readonly [number, string]>> =
  /* #__PURE__ */ Object.freeze({
    c: [299792458, 'm / s'],
    speedOfLight: [299792458, 'm / s'],
    h: [6.62607015e-34, 'J s'],
    planckConstant: [6.62607015e-34, 'J s'],
    hbar: [1.0545718176461565e-34, 'J s'],
    reducedPlanckConstant: [1.0545718176461565e-34, 'J s'],
    G: [6.6743e-11, 'm^3 / (kg s^2)'],
    gravitationConstant: [6.6743e-11, 'm^3 / (kg s^2)'],
    k_B: [1.380649e-23, 'J / K'],
    kB: [1.380649e-23, 'J / K'],
    boltzmann: [1.380649e-23, 'J / K'],
    N_A: [6.02214076e23, 'mol^-1'],
    NA: [6.02214076e23, 'mol^-1'],
    avogadro: [6.02214076e23, 'mol^-1'],
    R_gas: [8.31446261815324, 'J / (mol K)'],
    gasConstant: [8.31446261815324, 'J / (mol K)'],
    elementaryCharge: [1.602176634e-19, 'C'],
    q_e: [1.602176634e-19, 'C'],
    m_e: [9.1093837139e-31, 'kg'],
    electronMass: [9.1093837139e-31, 'kg'],
    m_p: [1.67262192595e-27, 'kg'],
    protonMass: [1.67262192595e-27, 'kg'],
    m_n: [1.67492750056e-27, 'kg'],
    neutronMass: [1.67492750056e-27, 'kg'],
    epsilon_0: [8.8541878188e-12, 'F / m'],
    eps_0: [8.8541878188e-12, 'F / m'],
    electricConstant: [8.8541878188e-12, 'F / m'],
    mu_0: [1.25663706127e-6, 'N / A^2'],
    magneticConstant: [1.25663706127e-6, 'N / A^2'],
    g_0: [9.80665, 'm / s^2'],
    gravity: [9.80665, 'm / s^2'],
    sigma_SB: [5.6703744191844314e-8, 'W / (m^2 K^4)'],
    stefanBoltzmann: [5.6703744191844314e-8, 'W / (m^2 K^4)'],
    a_0: [5.29177210544e-11, 'm'],
    bohrRadius: [5.29177210544e-11, 'm'],
    R_inf: [10973731.568157, 'm^-1'],
    rydberg: [10973731.568157, 'm^-1'],
    faraday: [96485.33212331001, 'C / mol'],
    fineStructure: [7.2973525643e-3, ''],
    alpha: [7.2973525643e-3, ''],
  });

type EvalVal = UnitInstance | number;

function isZeroDim(u: UnitInstance): boolean {
  for (let i = 0; i < u.dimensions.length; i++) {
    if (Math.abs(u.dimensions[i] ?? 0) > 1e-12) return false;
  }
  return true;
}

function isAngleOrDimensionless(u: UnitInstance): boolean {
  if (isZeroDim(u)) return true;
  return u.equalBase(Unit.parse('rad'));
}

function toNumberValue(v: EvalVal, caller: string): number {
  if (typeof v === 'number') return v;
  if (isZeroDim(v)) {
    const n = v.toNumeric();
    return typeof n === 'number' ? n : Number(n);
  }
  throw new DimensionMismatchError(
    `${caller}: expected dimensionless argument, received "${v.formatUnits()}"`
  );
}

function toRadiansValue(v: EvalVal, caller: string): number {
  if (typeof v === 'number') return v;
  if (!isAngleOrDimensionless(v)) {
    throw new DimensionMismatchError(
      `${caller}: expected dimensionless or angle argument, received "${v.formatUnits()}"`
    );
  }
  const n = isZeroDim(v) ? v.toNumeric() : v.toNumeric('rad');
  return typeof n === 'number' ? n : Number(n);
}

function addVals(a: EvalVal, b: EvalVal, subtract: boolean): EvalVal {
  if (typeof a === 'number' && typeof b === 'number') {
    return subtract ? a - b : a + b;
  }
  if (isUnit(a) && isUnit(b)) {
    if (!a.equalBase(b)) {
      throw new DimensionMismatchError(
        `Cannot ${subtract ? 'subtract' : 'add'} incompatible units "${a.formatUnits() || 'dimensionless'}" and "${b.formatUnits() || 'dimensionless'}"`
      );
    }
    const rhs = subtract ? (b.multiply(-1) as UnitInstance) : b;
    return a.add(rhs);
  }
  const u = isUnit(a) ? a : (b as UnitInstance);
  const num = typeof a === 'number' ? a : (b as number);
  if (isZeroDim(u)) {
    const uNum = toNumberValue(u, subtract ? 'subtract' : 'add');
    return isUnit(a) ? (subtract ? uNum - num : uNum + num) : subtract ? num - uNum : num + uNum;
  }
  throw new DimensionMismatchError(
    `Cannot ${subtract ? 'subtract' : 'add'} bare number and dimensional unit "${u.formatUnits()}"`
  );
}

function mulVals(a: EvalVal, b: EvalVal): EvalVal {
  if (typeof a === 'number' && typeof b === 'number') return a * b;
  if (isUnit(a)) {
    const prod = a.multiply(b);
    return isUnit(prod) ? prod : Number(prod);
  }
  const prod = (b as UnitInstance).multiply(a);
  return isUnit(prod) ? prod : Number(prod);
}

function divVals(a: EvalVal, b: EvalVal): EvalVal {
  if (typeof a === 'number' && typeof b === 'number') return a / b;
  if (isUnit(a)) {
    const q = a.divide(b);
    return isUnit(q) ? q : Number(q);
  }
  const q = (b as UnitInstance).divideInto(a);
  return isUnit(q) ? q : Number(q);
}

function powVals(a: EvalVal, b: EvalVal): EvalVal {
  const exp = toNumberValue(b, 'pow');
  if (typeof a === 'number') return a ** exp;
  const p = a.pow(exp);
  return isUnit(p) ? p : Number(p);
}

function parseAndEvalUnits(
  expr: string,
  bindings: Readonly<Record<string, EvalVal>>,
  symbolicOnly: boolean
): EvalVal {
  const src = expr.trim();
  if (src.length === 0) {
    throw new UnitParseError('Expression must not be empty');
  }
  let pos = 0;

  const skipWs = (): void => {
    while (pos < src.length && /\s/.test(src[pos]!)) pos++;
  };

  const applyUnaryFunc = (name: string, arg: EvalVal): EvalVal => {
    if (name === 'sqrt') return powVals(arg, 0.5);
    if (name === 'cbrt') return powVals(arg, 1 / 3);
    if (name === 'abs') return isUnit(arg) ? arg.abs() : Math.abs(arg);
    if (name === 'sin') return Math.sin(toRadiansValue(arg, 'sin'));
    if (name === 'cos') return Math.cos(toRadiansValue(arg, 'cos'));
    if (name === 'tan') return Math.tan(toRadiansValue(arg, 'tan'));
    const x = toNumberValue(arg, name);
    if (name === 'exp') return Math.exp(x);
    if (name === 'log' || name === 'ln') return Math.log(x);
    if (name === 'log10') return Math.log10(x);
    if (name === 'log2') return Math.log2(x);
    if (name === 'asin') return Math.asin(x);
    if (name === 'acos') return Math.acos(x);
    if (name === 'atan') return Math.atan(x);
    if (name === 'sinh') return Math.sinh(x);
    if (name === 'cosh') return Math.cosh(x);
    if (name === 'tanh') return Math.tanh(x);
    throw new RangeError(`Unsupported function "${name}" in unit expression`);
  };

  const parseAdd = (): EvalVal => {
    let left = parseMul();
    for (;;) {
      skipWs();
      const ch = src[pos];
      if (ch === '+') {
        pos++;
        left = addVals(left, parseMul(), false);
      } else if (ch === '-') {
        pos++;
        left = addVals(left, parseMul(), true);
      } else {
        break;
      }
    }
    return left;
  };

  const parseMul = (): EvalVal => {
    let left = parsePow();
    for (;;) {
      skipWs();
      const ch = src[pos];
      if (ch === '*') {
        pos++;
        left = mulVals(left, parsePow());
      } else if (ch === '/') {
        pos++;
        left = divVals(left, parsePow());
      } else {
        break;
      }
    }
    return left;
  };

  const parsePow = (): EvalVal => {
    const base = parseUnary();
    skipWs();
    if (src[pos] === '^') {
      pos++;
      return powVals(base, parsePow());
    }
    return base;
  };

  const parseUnary = (): EvalVal => {
    skipWs();
    if (src[pos] === '+') {
      pos++;
      return parseUnary();
    }
    if (src[pos] === '-') {
      pos++;
      const v = parseUnary();
      return isUnit(v) ? mulVals(-1, v) : -v;
    }
    if (src[pos] === '(') {
      pos++;
      const inner = parseAdd();
      skipWs();
      if (src[pos] !== ')') {
        throw new UnitParseError('Missing closing parenthesis in unit expression');
      }
      pos++;
      return inner;
    }
    // Number literal, optionally immediately followed by a unit token (e.g. `5 m`, `200 cm`)
    const numMatch = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(pos));
    if (numMatch) {
      pos += numMatch[0].length;
      const n = Number(numMatch[0]);
      skipWs();
      const unitMatch = /^[A-Za-z_µ°ΩÅ][A-Za-z0-9_°]*/.exec(src.slice(pos));
      if (
        unitMatch &&
        !Object.hasOwn(bindings, unitMatch[0]) &&
        Unit._findUnit(unitMatch[0]) !== null
      ) {
        pos += unitMatch[0].length;
        skipWs();
        if (src[pos] === '^') {
          pos++;
          const exp = parsePow();
          return mulVals(n, powVals(new Unit(1, unitMatch[0]), exp));
        }
        return new Unit(n, unitMatch[0]);
      }
      return n;
    }
    const idMatch = /^[A-Za-z_µ°ΩÅ][A-Za-z0-9_°]*/.exec(src.slice(pos));
    if (idMatch) {
      pos += idMatch[0].length;
      const ident = idMatch[0];
      skipWs();
      if (src[pos] === '(') {
        pos++;
        const arg = parseAdd();
        skipWs();
        if (src[pos] !== ')') {
          throw new UnitParseError(`Missing closing parenthesis for "${ident}(...)"`);
        }
        pos++;
        return applyUnaryFunc(ident, arg);
      }
      if (Object.hasOwn(bindings, ident)) {
        const bound = bindings[ident]!;
        return isUnit(bound) ? bound.clone() : bound;
      }
      if (ident === 'pi' || ident === 'PI') return Math.PI;
      if (ident === 'e' || ident === 'E') return Math.E;
      if (Object.hasOwn(SYMBOLIC_CODATA_SPECS, ident)) {
        const [val, uStr] = SYMBOLIC_CODATA_SPECS[ident]!;
        if (uStr === '') return symbolicOnly ? 1 : val;
        return new Unit(symbolicOnly ? 1 : val, uStr);
      }
      if (Unit._findUnit(ident) !== null) {
        return new Unit(1, ident);
      }
      throw new RangeError(`Unknown symbol, constant, or unit "${ident}"`);
    }
    throw new UnitParseError(`Unexpected token at "${src.slice(pos)}"`);
  };

  const result = parseAdd();
  skipWs();
  if (pos < src.length) {
    throw new UnitParseError(`Unexpected trailing characters "${src.slice(pos)}"`);
  }
  return result;
}

/**
 * Evaluate a mathematical expression with unit-carrying quantities and built-in
 * CODATA 2022 physical constants (`c`, `h`, `hbar`, `G`, `k_B`, `m_e`, `m_p`,
 * `g_0`, `N_A`, `R_gas`, `epsilon_0`, `mu_0`, etc.).
 *
 * @param expr - Expression string (e.g. `'m * c^2'`, `'5 m + 200 cm'`, `'0.5 * m * v^2'`)
 * @param bindings - Optional variable bindings (`Unit`, parseable unit string, or `number`)
 * @param options - Optional `{ targetUnit }` or `{ system }` conversion for the result
 * @returns Resulting `UnitInstance` (or `number` when purely dimensionless)
 * @throws TypeError on non-string expression or invalid binding types
 * @throws DimensionMismatchError on dimensionally inconsistent operations
 */
export function evaluateWithUnits(
  expr: string,
  bindings?: Readonly<Record<string, UnitInstance | number | string>>,
  options?: EvaluateWithUnitsOptions
): UnitInstance | number {
  if (typeof expr !== 'string') {
    throw new TypeError('evaluateWithUnits: expr must be a string');
  }
  const resolved: Record<string, EvalVal> = {};
  if (bindings !== undefined) {
    if (bindings === null || typeof bindings !== 'object' || Array.isArray(bindings)) {
      throw new TypeError('evaluateWithUnits: bindings must be a plain object');
    }
    for (const [k, v] of Object.entries(bindings)) {
      if (typeof v === 'number') {
        resolved[k] = v;
      } else if (isUnit(v)) {
        resolved[k] = v;
      } else if (typeof v === 'string') {
        resolved[k] = Unit.parse(v, { allowNoUnits: true });
      } else {
        throw new TypeError(`evaluateWithUnits: binding "${k}" must be a number, Unit, or string`);
      }
    }
  }
  const out = parseAndEvalUnits(expr, resolved, false);
  if (isUnit(out)) {
    if (options?.targetUnit !== undefined) {
      return out.to(options.targetUnit);
    }
    if (options?.system !== undefined) {
      return toUnitSystem(out, options.system);
    }
  }
  return out;
}

/**
 * Symbolically propagate physical units and SI dimensions through an algebraic
 * expression using `QuantityVariable`s, `Unit`s, unit strings, and built-in
 * CODATA physical constants, verifying dimensional homogeneity throughout.
 *
 * @param expr - Symbolic expression string (e.g. `'0.5 * m * v^2 + m * g_0 * z'`)
 * @param bindings - Variable-to-unit bindings (`QuantityVariable`, `Unit`, or unit string)
 * @returns Frozen {@link SymbolicUnitsResult} with canonical SI unit and dimensions
 * @throws TypeError on invalid arguments
 * @throws DimensionMismatchError if any operation violates dimensional homogeneity
 */
export function symbolicUnits(
  expr: string,
  bindings: Readonly<Record<string, string | UnitInstance | QuantityVariableValue>> = {}
): SymbolicUnitsResult {
  if (typeof expr !== 'string') {
    throw new TypeError('symbolicUnits: expr must be a string');
  }
  if (bindings === null || typeof bindings !== 'object' || Array.isArray(bindings)) {
    throw new TypeError('symbolicUnits: bindings must be a plain object');
  }
  const resolved: Record<string, EvalVal> = {};
  for (const [k, v] of Object.entries(bindings)) {
    if (isQuantityVariable(v)) {
      resolved[k] = v.canonicalUnit ? new Unit(1, v.canonicalUnit) : 1;
    } else if (isUnit(v)) {
      const unitStr = v.formatUnits();
      resolved[k] = unitStr ? new Unit(1, unitStr) : 1;
    } else if (typeof v === 'string') {
      const trimmed = v.trim();
      resolved[k] = trimmed ? new Unit(1, trimmed) : 1;
    } else {
      throw new TypeError(
        `symbolicUnits: binding "${k}" must be a QuantityVariable, Unit, or unit string`
      );
    }
  }
  const out = parseAndEvalUnits(expr, resolved, true);
  if (typeof out === 'number' || isZeroDim(out)) {
    const emptyUnit = new Unit(null);
    return Object.freeze({
      expression: expr,
      unit: emptyUnit,
      unitString: '',
      dimensions: toSiDimensions(emptyUnit.dimensions),
      siDimensions: toSiDimensionVector(emptyUnit.dimensions),
      isDimensionless: true,
    });
  }
  const siUnit = out.toSI();
  siUnit.value = null;
  siUnit.clearExactSI();
  return Object.freeze({
    expression: expr,
    unit: siUnit,
    unitString: siUnit.formatUnits(),
    dimensions: toSiDimensions(siUnit.dimensions),
    siDimensions: toSiDimensionVector(siUnit.dimensions),
    isDimensionless: false,
  });
}
