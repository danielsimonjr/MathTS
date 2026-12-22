import { mathTyped } from '@danielsimonjr/mathts-core';
import * as roots from '../polynomial/real-roots.js';
import { residue, padeApproximant } from '../numeric.js';
import { polyval, degree, discriminant, resultant } from '../algebra.js';

/** Evaluate Sturm and Descartes rules with vector coefficients in their original storage. */
export const sturmSequenceExpression = /* @__PURE__ */ mathTyped('sturmSequence', {
  any: roots.sturmSequence,
});
/** Count distinct real roots between two endpoints. */
export const sturmRootCountExpression = /* @__PURE__ */ mathTyped('sturmRootCount', {
  'any, number, number': roots.sturmRootCount,
});
/** Count coefficient sign changes using the supplied vector. */
export const descartesSignChangesExpression = /* @__PURE__ */ mathTyped('descartesSignChanges', {
  any: roots.descartesSignChanges,
});

/** Isolate roots with optional bounds and refinement parameters. */
export const isolateRealRootsExpression = /* @__PURE__ */ mathTyped('isolateRealRoots', {
  any: roots.isolateRealRoots,
  'any, Object': roots.isolateRealRoots,
});

/** Approximate the roots with an optional numerical tolerance. */
export const realRootsExpression = /* @__PURE__ */ mathTyped('realRoots', {
  any: roots.realRoots,
  'any, number': roots.realRoots,
});

/** Evaluate numeric coefficient vectors and their scalar invariants in matrix expressions. */
export const polyvalExpression = /* @__PURE__ */ mathTyped('polyval', {
  'any, any': polyval,
  'any, any, Object': polyval,
});
export const degreeExpression = /* @__PURE__ */ mathTyped('degree', { any: degree });
export const discriminantExpression = /* @__PURE__ */ mathTyped('discriminant', {
  any: discriminant,
});
export const resultantExpression = /* @__PURE__ */ mathTyped('resultant', {
  'any, any': resultant,
});

/** Evaluate rational polynomial expansions, retaining named coefficient arrays. */
export const residueExpression = /* @__PURE__ */ mathTyped('residue', { 'any, any': residue });
export const padeApproximantExpression = /* @__PURE__ */ mathTyped('padeApproximant', {
  'any, number, number': padeApproximant,
});
