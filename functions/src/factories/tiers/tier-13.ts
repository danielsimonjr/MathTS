import {
  createSpaClass,
  factoryScope,
  createColumn,
  createRow,
  createCross,
  createDiff,
  createSqrtm,
  type BridgeMatrix,
  createLup,
  createSlu,
  createCsChol,
  createCsLu,
  createCsSpsolve,
  createIntersect,
  createMean,
  createMedian,
  type PublicMedian,
  createVariance,
  registerExactReductions,
  exactReductions,
  createVarianceDdof,
  createQuantileSeq,
  createKldivergence,
  typedMultinomial,
  createFreqz,
  createSetCartesian,
  createSetDifference,
  createSetDistinct,
  createSetIntersect,
  createSetIsSubset,
  createSetMultiplicity,
  createSetPowerset,
  createSimplifyCore,
  createPolynomialRoot,
  createSolveODE,
  createZeta,
  createIndexFn,
} from '../dependencies.js';
import { _FibonacciHeap, _ImmutableDenseMatrix } from './tier-12.js';
import {
  type FactoryCallable,
  type MatrixSliceCall,
  type ScalarValue,
  activate,
} from './tier-01.js';
import { factory_sum } from './tier-04.js';
import { factory_min, factory_max } from './tier-06.js';

// ---------------------------------------------------------------------------
// Tier 13: factories unlocked by subtract, divide, Index
// ---------------------------------------------------------------------------

// Spa needs FibonacciHeap
const _Spa: ReturnType<typeof createSpaClass> = createSpaClass(
  factoryScope as Parameters<typeof createSpaClass>[0]
);
factoryScope.Spa = _Spa;

// The ready-made mathjs classes (#1567): one class identity per name, exported
// from the package entry, so typed-API users can `instanceof`-check and construct
// them the way mathjs does. These are the same instances the factoryScope uses.
export {
  _FibonacciHeap as FibonacciHeap,
  _ImmutableDenseMatrix as ImmutableDenseMatrix,
  _Spa as Spa,
};

export const column = createColumn(
  factoryScope as Parameters<typeof createColumn>[0]
) as FactoryCallable<typeof createColumn, MatrixSliceCall>;
factoryScope.column = column;

export const row = createRow(factoryScope as Parameters<typeof createRow>[0]) as FactoryCallable<
  typeof createRow,
  MatrixSliceCall
>;
factoryScope.row = row;

export const cross = createCross(factoryScope as Parameters<typeof createCross>[0]);
factoryScope.cross = cross;

export const diff = createDiff(factoryScope as Parameters<typeof createDiff>[0]);
factoryScope.diff = diff;

export const sqrtm = createSqrtm(
  factoryScope as Parameters<typeof createSqrtm>[0]
) as FactoryCallable<
  typeof createSqrtm,
  {
    (values: readonly (readonly ScalarValue[])[]): ScalarValue[][];
    (values: BridgeMatrix): BridgeMatrix;
    (values: unknown): ScalarValue | ScalarValue[] | ScalarValue[][] | BridgeMatrix;
  }
>;
factoryScope.sqrtm = sqrtm;

export const lup = createLup(factoryScope as Parameters<typeof createLup>[0]);
factoryScope.lup = lup;

export const slu = createSlu(factoryScope as Parameters<typeof createSlu>[0]);
factoryScope.slu = slu;

export const csChol = createCsChol(factoryScope as Parameters<typeof createCsChol>[0]);
factoryScope.csChol = csChol;

export const csLu = createCsLu(factoryScope as Parameters<typeof createCsLu>[0]);
factoryScope.csLu = csLu;

export const csSpsolve = createCsSpsolve(factoryScope as Parameters<typeof createCsSpsolve>[0]);
factoryScope.csSpsolve = csSpsolve;

export const intersect = createIntersect(factoryScope as Parameters<typeof createIntersect>[0]);
factoryScope.intersect = intersect;

export const factory_mean = activate(createMean);

export const median = createMedian(
  factoryScope as Parameters<typeof createMedian>[0]
) as PublicMedian;
factoryScope.median = median;

export const factory_variance = activate(createVariance);
registerExactReductions({
  ...exactReductions('variance'),
  sum: factory_sum,
  mean: factory_mean,
  min: factory_min,
  max: factory_max,
  variance: factory_variance,
  varianceDdof: createVarianceDdof(factoryScope as Parameters<typeof createVarianceDdof>[0]),
});

export const quantileSeq = createQuantileSeq(
  factoryScope as Parameters<typeof createQuantileSeq>[0]
);
factoryScope.quantileSeq = quantileSeq;

export const kldivergence = createKldivergence(
  factoryScope as Parameters<typeof createKldivergence>[0]
);
factoryScope.kldivergence = kldivergence;

factoryScope.multinomial = typedMultinomial;

export const freqz = createFreqz(factoryScope as Parameters<typeof createFreqz>[0]);
factoryScope.freqz = freqz;

// setCartesian (activated factory — superseded by typed/set; kept internal for factoryScope wiring)
const setCartesian = createSetCartesian(factoryScope as Parameters<typeof createSetCartesian>[0]);
factoryScope.setCartesian = setCartesian;

// setDifference (activated factory — superseded by typed/set; kept internal for factoryScope wiring)
const setDifference = createSetDifference(
  factoryScope as Parameters<typeof createSetDifference>[0]
);
factoryScope.setDifference = setDifference;

// setDistinct (activated factory — superseded by typed/set; kept internal for factoryScope wiring)
const setDistinct = createSetDistinct(factoryScope as Parameters<typeof createSetDistinct>[0]);
factoryScope.setDistinct = setDistinct;

// setIntersect (activated factory — superseded by typed/set; kept internal for factoryScope wiring)
const setIntersect = createSetIntersect(factoryScope as Parameters<typeof createSetIntersect>[0]);
factoryScope.setIntersect = setIntersect;

// setIsSubset (activated factory — superseded by typed/set; kept internal for factoryScope wiring)
const setIsSubset = createSetIsSubset(factoryScope as Parameters<typeof createSetIsSubset>[0]);
factoryScope.setIsSubset = setIsSubset;

// setMultiplicity (activated factory — superseded by typed/set; kept internal for factoryScope wiring)
const setMultiplicity = createSetMultiplicity(
  factoryScope as Parameters<typeof createSetMultiplicity>[0]
);
factoryScope.setMultiplicity = setMultiplicity;

// setPowerset (activated factory — superseded by typed/set; kept internal for factoryScope wiring)
const setPowerset = createSetPowerset(factoryScope as Parameters<typeof createSetPowerset>[0]);
factoryScope.setPowerset = setPowerset;

export const simplifyCore = createSimplifyCore(
  factoryScope as Parameters<typeof createSimplifyCore>[0]
);
factoryScope.simplifyCore = simplifyCore;

export const polynomialRoot = createPolynomialRoot(
  factoryScope as Parameters<typeof createPolynomialRoot>[0]
);
factoryScope.polynomialRoot = polynomialRoot;

export const solveODE = createSolveODE(factoryScope as Parameters<typeof createSolveODE>[0]);
factoryScope.solveODE = solveODE;

export const zeta = createZeta(factoryScope as Parameters<typeof createZeta>[0]);
factoryScope.zeta = zeta;

export const indexFn = createIndexFn(factoryScope as Parameters<typeof createIndexFn>[0]);
factoryScope.index = indexFn;

export { _Spa };
