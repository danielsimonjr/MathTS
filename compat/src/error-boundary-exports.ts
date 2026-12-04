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
import { copyDispatchProperties, setFunctionMetadata } from './function-metadata.js';
import { withMathjsErrors, withNamedTypedErrors } from './error-mapping.js';
import { toMathjsTypedError } from './mathjs-typed-errors.js';
import { isMatrixLikeValue, keepSurface, withFractionRejection } from './mathjs-parity-g02.js';

import { mathjsBigintToNumber } from './mathjs-linalg/typed.js';

function typedBoundary<F extends (...args: never[]) => unknown>(fn: F): F {
  return setFunctionMetadata(withMathjsErrors(fn), 'length', 2);
}

const columnBoundary: typeof mathFunctions.column = /* #__PURE__ */ typedBoundary(
  /* #__PURE__ */ withNamedTypedErrors(mathFunctions.column)
);
const factorialBoundary: typeof mathFunctions.factorial = /* #__PURE__ */ (() => {
  const scalar = withFractionRejection(mathFunctions.factorial, 1);
  const collection = (input: unknown): unknown =>
    deepMap(input, (entry: unknown) => factorial(entry));
  const applyFactorial = (...args: unknown[]): unknown => {
    const input = args[0];
    if (args.length === 1 && (Array.isArray(input) || isMatrixLikeValue(input))) {
      return collection(input);
    }
    try {
      return args.length === 1 && typeof input === 'bigint'
        ? scalar(mathjsBigintToNumber(input))
        : scalar(...args);
    } catch (error) {
      throw toMathjsTypedError(error, mathFunctions.factorial, args, () => undefined);
    }
  };
  const factorial = typedBoundary(applyFactorial);
  const { signatures } = mathFunctions.factorial;
  const wrapSignature = (key: string) => {
    const signature = withMathjsErrors(signatures[key]);
    return (input: unknown) => signature(input);
  };
  const dispatch = mathFunctions.factory_compatBridge.createCompatTyped()('factorial', {
    number: wrapSignature('number'),
    BigNumber: wrapSignature('BigNumber'),
    'Array | Matrix': collection,
  });
  copyDispatchProperties(factorial, dispatch);
  return factorial as typeof mathFunctions.factorial;
})();
const gammaBoundary: typeof mathFunctions.gamma = /* #__PURE__ */ typedBoundary(
  /* #__PURE__ */ withCompatComplexResults(mathFunctions.gamma)
);
const invBoundary: typeof mathFunctions.inv = /* #__PURE__ */ typedBoundary(mathFunctions.inv);
const lsolveBoundary: typeof mathFunctions.lsolve = /* #__PURE__ */ typedBoundary(
  mathFunctions.lsolve
);
const lsolveAllBoundary: typeof mathFunctions.lsolveAll = /* #__PURE__ */ typedBoundary(
  mathFunctions.lsolveAll
);
const lupBoundary: typeof mathFunctions.lup = /* #__PURE__ */ typedBoundary(mathFunctions.lup);
const lusolveBoundary: typeof mathFunctions.lusolve = /* #__PURE__ */ typedBoundary(
  mathFunctions.lusolve
);
const pinvBoundary: typeof mathFunctions.pinv = /* #__PURE__ */ typedBoundary(mathFunctions.pinv);
const rowBoundary: typeof mathFunctions.row = /* #__PURE__ */ typedBoundary(
  /* #__PURE__ */ withNamedTypedErrors(mathFunctions.row)
);
const sluBoundary: typeof mathFunctions.slu = /* #__PURE__ */ typedBoundary(mathFunctions.slu);
const sqrtmBoundary: typeof mathFunctions.sqrtm = /* #__PURE__ */ typedBoundary(
  mathFunctions.sqrtm
);
const usolveBoundary: typeof mathFunctions.usolve = /* #__PURE__ */ typedBoundary(
  mathFunctions.usolve
);
const usolveAllBoundary: typeof mathFunctions.usolveAll = /* #__PURE__ */ typedBoundary(
  mathFunctions.usolveAll
);

const subsetBoundary: typeof mathFunctions.subset = /* #__PURE__ */ (() => {
  const subset = withNamedTypedErrors(mathFunctions.subset) as (...args: unknown[]) => unknown;
  const invoke = (...args: unknown[]): unknown => {
    if (typeof args[0] === 'boolean') args[0] = String(args[0]);
    return subset(...args);
  };
  return typedBoundary(keepSurface(mathFunctions.subset, invoke) as typeof mathFunctions.subset);
})();

export {
  columnBoundary as column,
  factorialBoundary as factorial,
  gammaBoundary as gamma,
  invBoundary as inv,
  lsolveBoundary as lsolve,
  lsolveAllBoundary as lsolveAll,
  lupBoundary as lup,
  lusolveBoundary as lusolve,
  pinvBoundary as pinv,
  rowBoundary as row,
  sluBoundary as slu,
  sqrtmBoundary as sqrtm,
  subsetBoundary as subset,
  usolveBoundary as usolve,
  usolveAllBoundary as usolveAll,
};
