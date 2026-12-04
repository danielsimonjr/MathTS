/** The MathJS-compatible ODE solver and the G05 linear algebra adapters. */
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { instanceSymbols } from './instance-symbols.js';
import { createTyped } from './mathjs-linalg/typed.js';
import { compatLinalg } from './mathjs-linalg/index.js';
import { createMathjsSolveODE } from './mathjs-solveode.js';

type G05Fn = (...args: unknown[]) => unknown;

/** `schur` of the mathjs linear-algebra scope (#1553, #1584, #1791). */
export const compatMathjsSchur: G05Fn = compatLinalg.schur;

/** `sylvester` of the mathjs linear-algebra scope. */
export const compatMathjsSylvester: G05Fn = compatLinalg.sylvester;

/** `lyap` of the mathjs linear-algebra scope. */
export const compatMathjsLyap: G05Fn = compatLinalg.lyap;

export const compatMathjsSolveODE: G05Fn = createMathjsSolveODE({
  ...mathFunctions,
  typed: createTyped(instanceSymbols),
} as Record<string, unknown>);
