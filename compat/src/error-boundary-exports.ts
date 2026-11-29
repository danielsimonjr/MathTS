/**
 * The named functions of `@danielsimonjr/mathts-functions` that can reach a
 * native throw site of a `ParseError`, a `NumericError` or a `DomainError`
 * (#1799), re-exported from the compat root through `withMathjsErrors`, so that
 * each throws the error of mathjs 15.3.0: a plain `SyntaxError` or `Error` with
 * the same message.
 *
 * One name per line, in sorted order, as in `function-reexports.ts`: add the
 * wrapper constant and its line in the export list. A name that moves here
 * leaves that file. The instance functions get the same wrapper from
 * `applyMathjsErrorBoundaries` in `create`; the names with a compat adapter of
 * their own (`divide`, `pow`, `eigs`, `expm`, `lyap`, ...) are wrapped where the
 * adapter is defined.
 */
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { withMathjsErrors } from './error-mapping.js';

const derivativeBoundary: typeof mathFunctions.derivative = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.derivative
);
const factorialBoundary: typeof mathFunctions.factorial = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.factorial
);
const gammaBoundary: typeof mathFunctions.gamma = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.gamma
);
const invBoundary: typeof mathFunctions.inv = /* #__PURE__ */ withMathjsErrors(mathFunctions.inv);
const leafCountBoundary: typeof mathFunctions.leafCount = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.leafCount
);
const lsolveBoundary: typeof mathFunctions.lsolve = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.lsolve
);
const lsolveAllBoundary: typeof mathFunctions.lsolveAll = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.lsolveAll
);
const lusolveBoundary: typeof mathFunctions.lusolve = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.lusolve
);
const multinomialBoundary: typeof mathFunctions.multinomial = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.multinomial
);
const pinvBoundary: typeof mathFunctions.pinv = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.pinv
);
const rationalizeBoundary: typeof mathFunctions.rationalize = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.rationalize
);
const resolveBoundary: typeof mathFunctions.resolve = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.resolve
);
const simplifyBoundary: typeof mathFunctions.simplify = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.simplify
);
const simplifyConstantBoundary: typeof mathFunctions.simplifyConstant =
  /* #__PURE__ */ withMathjsErrors(mathFunctions.simplifyConstant);
const simplifyCoreBoundary: typeof mathFunctions.simplifyCore = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.simplifyCore
);
const sluBoundary: typeof mathFunctions.slu = /* #__PURE__ */ withMathjsErrors(mathFunctions.slu);
const sqrtmBoundary: typeof mathFunctions.sqrtm = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.sqrtm
);
const usolveBoundary: typeof mathFunctions.usolve = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.usolve
);
const usolveAllBoundary: typeof mathFunctions.usolveAll = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.usolveAll
);

export {
  derivativeBoundary as derivative,
  factorialBoundary as factorial,
  gammaBoundary as gamma,
  invBoundary as inv,
  leafCountBoundary as leafCount,
  lsolveBoundary as lsolve,
  lsolveAllBoundary as lsolveAll,
  lusolveBoundary as lusolve,
  multinomialBoundary as multinomial,
  pinvBoundary as pinv,
  rationalizeBoundary as rationalize,
  resolveBoundary as resolve,
  simplifyBoundary as simplify,
  simplifyConstantBoundary as simplifyConstant,
  simplifyCoreBoundary as simplifyCore,
  sluBoundary as slu,
  sqrtmBoundary as sqrtm,
  usolveBoundary as usolve,
  usolveAllBoundary as usolveAll,
};
