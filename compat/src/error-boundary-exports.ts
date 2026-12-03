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
import { deepMap } from '@danielsimonjr/mathts-core/internal';
import { withCompatComplexResults } from './complex-results.js';
import { withMathjsErrors } from './error-mapping.js';
import { toMathjsTypedError } from './mathjs-typed-errors.js';
import { isMatrixLikeValue, keepSurface, withFractionRejection } from './mathjs-parity-g02.js';

const columnBoundary: typeof mathFunctions.column = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.column
);
const factorialBoundary: typeof mathFunctions.factorial = /* #__PURE__ */ (() => {
  const scalar = withFractionRejection(mathFunctions.factorial, 1);
  const applyFactorial = (...args: unknown[]): unknown => {
    const input = args[0];
    if (args.length === 1 && (Array.isArray(input) || isMatrixLikeValue(input))) {
      return deepMap(input, (entry: unknown) => applyFactorial(entry));
    }
    try {
      return scalar(...args);
    } catch (error) {
      throw toMathjsTypedError(error, mathFunctions.factorial, args, () => undefined);
    }
  };
  return withMathjsErrors(
    keepSurface(mathFunctions.factorial, applyFactorial) as typeof mathFunctions.factorial
  );
})();
const gammaBoundary: typeof mathFunctions.gamma = /* #__PURE__ */ withMathjsErrors(
  /* #__PURE__ */ withCompatComplexResults(mathFunctions.gamma)
);
const invBoundary: typeof mathFunctions.inv = /* #__PURE__ */ withMathjsErrors(mathFunctions.inv);
const lsolveBoundary: typeof mathFunctions.lsolve = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.lsolve
);
const lsolveAllBoundary: typeof mathFunctions.lsolveAll = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.lsolveAll
);
const lupBoundary: typeof mathFunctions.lup = /* #__PURE__ */ withMathjsErrors(mathFunctions.lup);
const lusolveBoundary: typeof mathFunctions.lusolve = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.lusolve
);
const multinomialBoundary: typeof mathFunctions.multinomial = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.multinomial
);
const pinvBoundary: typeof mathFunctions.pinv = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.pinv
);
const rowBoundary: typeof mathFunctions.row = /* #__PURE__ */ withMathjsErrors(mathFunctions.row);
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

const subsetBoundary: typeof mathFunctions.subset = /* #__PURE__ */ withMathjsErrors(
  mathFunctions.subset
);

export {
  columnBoundary as column,
  factorialBoundary as factorial,
  gammaBoundary as gamma,
  invBoundary as inv,
  lsolveBoundary as lsolve,
  lsolveAllBoundary as lsolveAll,
  lupBoundary as lup,
  lusolveBoundary as lusolve,
  multinomialBoundary as multinomial,
  pinvBoundary as pinv,
  rowBoundary as row,
  sluBoundary as slu,
  sqrtmBoundary as sqrtm,
  subsetBoundary as subset,
  usolveBoundary as usolve,
  usolveAllBoundary as usolveAll,
};
