/**
 * Tensor-Native Page-Wise & Batched Linear Algebra Re-Exports (#1703)
 *
 * Registers the {@link Tensor} boxer with `@danielsimonjr/mathts-matrix` on module
 * initialization so passing a `Tensor` to any `page*` or `*Batched` operation returns
 * a `Tensor` instance with preserved real or `complex128` dtype, and re-exports the
 * canonical Group B operations without duplicating any implementation.
 *
 * @packageDocumentation
 */

import { registerPageTensorBoxer } from '@danielsimonjr/mathts-matrix';
import { Tensor } from '../../Tensor.js';

registerPageTensorBoxer({
  createReal: (shape, data) => new Tensor([...shape], data),
  createComplex: (shape, re, im) => {
    const n = re.length;
    const interleaved = new Float64Array(n * 2);
    for (let i = 0; i < n; i++) {
      interleaved[i * 2] = re[i];
      interleaved[i * 2 + 1] = im[i];
    }
    return new Tensor([...shape], interleaved, undefined, { dtype: 'complex128' });
  },
});

export {
  pagetranspose,
  pagectranspose,
  pageinv,
  pagemldivide,
  pagemrdivide,
  pagenorm,
  pageeig,
  pagesvd,
  detBatched,
  invBatched,
  solveBatched,
  choleskyBatched,
  eigBatched,
  svdBatched,
  crossBatched,
  matmulBatched,
  ArrayFilter,
  ArrayRules,
  ArrayDot,
  ArrayResample,
  Arrays,
  ArraySymbol,
  ArrayExpand,
  ArraySimplify,
  ComponentExpand,
  type PageArrayInput,
  type PageAxisOrder,
  type PageOrderOptions,
  type PageNormOptions,
  type PageEigOptions,
  type PageEigResult,
  type PageSvdOptions,
  type PageSvdResult,
  type CrossBatchedOptions,
  type ArrayFilterPadding,
  type ArrayFilterOptions,
  type ArrayRuleEntry,
  type ArrayRulesResult,
  type ArrayRulesOptions,
  type ArrayResampleMethod,
  type ArrayResampleOptions,
  type ArrayDomainName,
  type ArraySymmetryName,
  type ArrayDomainSpec,
  type ArraySymbolExpr,
  type ArrayZeroExpr,
  type ArrayLiteralExpr,
  type ArrayScaleExpr,
  type ArrayAddExpr,
  type ArrayDotExpr,
  type ArrayTransposeExpr,
  type SymbolicArrayExpr,
} from '@danielsimonjr/mathts-matrix';
