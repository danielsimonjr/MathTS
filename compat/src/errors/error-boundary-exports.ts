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
import * as internalFactories from '@danielsimonjr/mathts-functions/internal/factories';
import type { CompatMatrixSlice } from '../types/collection-types.js';
import type { CompatSlu } from '../linear-algebra/named.js';
import { sharedKernelFunction } from '../dispatch/shared-kernel.js';
import { deepMap } from '@danielsimonjr/mathts-core/internal';
import { createCompatGamma } from '../statistics/gamma.js';
import { instanceSymbols } from '../instance/instance-symbols.js';
import { setFunctionMetadata } from '../function-metadata.js';
import { runWithMathjsErrors, withMathjsErrors, withNamedTypedErrors } from './error-mapping.js';
import { keepSurface } from '../parity/parity-g02.js';
import {
  validateScalarSubset,
  getSubsetWithMathjsSignatures,
} from '../matrix/compat-subset-signatures.js';
import { createDefaultCompatRegistry } from '../dispatch/compat-dispatch-registry.js';

function typedBoundary<F extends (...args: never[]) => unknown>(fn: F): F {
  return setFunctionMetadata(withMathjsErrors(fn), 'length', 2);
}

const columnBoundary: CompatMatrixSlice<typeof mathFunctions.column> =
  /* #__PURE__ */ typedBoundary(
    /* #__PURE__ */ withNamedTypedErrors(mathFunctions.column, sharedKernelFunction)
  ) as CompatMatrixSlice<typeof mathFunctions.column>;
const factorialBoundary: typeof mathFunctions.factorial = /* #__PURE__ */ (() => {
  const typed = createDefaultCompatRegistry() as ReturnType<
    typeof internalFactories.factory_compatBridge.createCompatTyped
  >;
  const { signatures } = mathFunctions.factorial;
  const scalar = (key: string) => (input: unknown) =>
    runWithMathjsErrors(() => signatures[key](input));
  const collection = (input: unknown): unknown =>
    deepMap(input, (entry: unknown) => factorial(entry));
  const factorial = typedBoundary(
    typed('factorial', {
      number: scalar('number'),
      BigNumber: scalar('BigNumber'),
      'Array | Matrix': collection,
    })
  );
  return factorial as typeof mathFunctions.factorial;
})();
const gammaBoundary: typeof mathFunctions.gamma = /* #__PURE__ */ typedBoundary(
  /* #__PURE__ */ createCompatGamma(instanceSymbols.BigNumber)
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
const rowBoundary: CompatMatrixSlice<typeof mathFunctions.row> = /* #__PURE__ */ typedBoundary(
  /* #__PURE__ */ withNamedTypedErrors(mathFunctions.row, sharedKernelFunction)
) as CompatMatrixSlice<typeof mathFunctions.row>;
const sluBoundary = /* #__PURE__ */ typedBoundary(mathFunctions.slu) as CompatSlu;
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
    validateScalarSubset(args);
    return subset(...args);
  };
  return typedBoundary(
    keepSurface(getSubsetWithMathjsSignatures(), invoke) as typeof mathFunctions.subset
  );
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
