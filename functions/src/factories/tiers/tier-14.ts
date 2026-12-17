import {
  arithmeticFactories,
  coreIsMatrix,
  correctEigsOfMatrix,
  factoryScope,
  correctEigs,
  createEigs,
  type BridgeMatrix,
  createLusolve,
  createCorr,
  createMad,
  type PublicMad,
  createStd,
  createSetSymDifference,
  createSimplify,
  createScalarNodeBridge,
  setScalarSimplifier,
} from '../dependencies.js';
import { type FactoryCallable, type ScalarValue, type SpectralResult } from './tier-01.js';
import { _ConstantNode, _SymbolNode, _OperatorNode, _FunctionNode } from './tier-10.js';

// ---------------------------------------------------------------------------
// Tier 14: factories unlocked by tier 13
// ---------------------------------------------------------------------------

const factoryEigs = arithmeticFactories.eigs;
// The mathjs factory `eigs` returns WRONG eigenvalues for every non-symmetric
// matrix (even triangular ones). Route the public `eigs` through the native
// orthes/hqr2 solver, which is correct for symmetric/non-symmetric/complex spectra;
// non-numeric inputs delegate to the factory. Internal consumers keep factoryScope.
export const eigs = ((m: unknown, opts?: { eigenvectors?: boolean; matricize?: boolean }) => {
  const factoryFn = factoryEigs as unknown as (x: unknown, o?: unknown) => unknown;
  return coreIsMatrix(m)
    ? correctEigsOfMatrix(
        m as { toArray(): unknown },
        opts,
        factoryFn,
        factoryScope.matrix as (data: unknown[]) => unknown
      )
    : correctEigs(m, opts, factoryFn);
}) as FactoryCallable<
  typeof createEigs,
  {
    (
      value: readonly (readonly ScalarValue[])[],
      opts?: { eigenvectors?: boolean; matricize?: boolean }
    ): SpectralResult<ScalarValue[]>;
    (
      value: BridgeMatrix,
      opts?: { eigenvectors?: boolean; matricize?: boolean }
    ): SpectralResult<BridgeMatrix | ScalarValue[]>;
    (value: unknown, options?: unknown): SpectralResult<BridgeMatrix | ScalarValue[]>;
  }
>;

export const lusolve = createLusolve(factoryScope as Parameters<typeof createLusolve>[0]);
factoryScope.lusolve = lusolve;

export const corr = createCorr(factoryScope as Parameters<typeof createCorr>[0]);
factoryScope.corr = corr;

export const mad = createMad(factoryScope as Parameters<typeof createMad>[0]) as PublicMad;
factoryScope.mad = mad;

export const factory_std = createStd(factoryScope as Parameters<typeof createStd>[0]);
factoryScope.std = factory_std;

// setSymDifference (activated factory — superseded by typed/set; kept internal for factoryScope wiring)
const setSymDifference = createSetSymDifference(
  factoryScope as Parameters<typeof createSetSymDifference>[0]
);
factoryScope.setSymDifference = setSymDifference;

export const simplify = createSimplify(factoryScope as Parameters<typeof createSimplify>[0]);
factoryScope.simplify = simplify;

const { scalarToNode, nodeToScalar, simplifyScalar, scalarToTex } = createScalarNodeBridge({
  ConstantNode: _ConstantNode,
  SymbolNode: _SymbolNode,
  OperatorNode: _OperatorNode,
  FunctionNode: _FunctionNode,
  simplify: simplify as (
    node: import('@danielsimonjr/mathts-expression').MathNode,
    ...rest: unknown[]
  ) => import('@danielsimonjr/mathts-expression').MathNode,
});

export { scalarToNode, nodeToScalar, simplifyScalar, scalarToTex };
setScalarSimplifier((node) => simplifyScalar(node));
export type { MathNode, StringOptions, SimplifyOptions } from '../../scalar/scalar-node-bridge.js';
