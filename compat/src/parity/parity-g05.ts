/** The MathJS-compatible ODE solver and the G05 linear algebra adapters. */
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { instanceSymbols } from '../instance/instance-symbols.js';
import { createTyped } from '../linear-algebra/typed.js';
import { compatLinalg } from '../linear-algebra/index.js';
import { createCompatSolveODE } from '../ode/solveode.js';

type G05Fn = (...args: unknown[]) => unknown;

/** `schur` of the mathjs linear-algebra scope (#1553, #1584, #1791). */
export const CompatSchur: G05Fn = compatLinalg.schur;

/** `sylvester` of the mathjs linear-algebra scope. */
export const CompatSylvester: G05Fn = compatLinalg.sylvester;

/** `lyap` of the mathjs linear-algebra scope. */
export const CompatLyap: G05Fn = compatLinalg.lyap;

/**
 * `solveODE` of mathjs 15.3.0. `multiply` and `divide` come from the mathjs linear-algebra
 * scope: the native ones skip the valueless-unit check of mathjs `addScalar`, so a Unit time
 * span solved instead of throwing (#2669 s5 F1).
 */
export const CompatSolveODE: G05Fn = createCompatSolveODE({
  ...mathFunctions,
  multiply: compatLinalg.multiply,
  divide: compatLinalg.divide,
  typed: createTyped(instanceSymbols),
} as Record<string, unknown>);
