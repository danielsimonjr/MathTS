import {
  createNodeOperations,
  factoryScope,
  createLeafCount,
  createResolve,
  createSimplifyConstant,
  createSubstitute,
  createSimplifyUtil,
  createSplitUnit,
  createFft,
  createChainClass,
} from '../dependencies.js';

// ---------------------------------------------------------------------------
// Tier 11: expression-dependent factories (nodeOperations, simplify utils, etc.)
// ---------------------------------------------------------------------------

export const nodeOperations = createNodeOperations(
  factoryScope as Parameters<typeof createNodeOperations>[0]
);
factoryScope.nodeOperations = nodeOperations;

export const leafCount = createLeafCount(factoryScope as Parameters<typeof createLeafCount>[0]);
factoryScope.leafCount = leafCount;

export const resolve = createResolve(factoryScope as Parameters<typeof createResolve>[0]);
factoryScope.resolve = resolve;

export const simplifyConstant = createSimplifyConstant(
  factoryScope as Parameters<typeof createSimplifyConstant>[0]
);
factoryScope.simplifyConstant = simplifyConstant;

export const substitute = createSubstitute(factoryScope as Parameters<typeof createSubstitute>[0]);
factoryScope.substitute = substitute;

export const simplifyUtil = createSimplifyUtil(
  factoryScope as Parameters<typeof createSimplifyUtil>[0]
);
factoryScope.simplifyUtil = simplifyUtil;

export const splitUnit = createSplitUnit(factoryScope as Parameters<typeof createSplitUnit>[0]);
factoryScope.splitUnit = splitUnit;

export const fft = createFft(factoryScope as Parameters<typeof createFft>[0]);
factoryScope.fft = fft;

export const Chain: ReturnType<typeof createChainClass> = createChainClass(
  factoryScope as Parameters<typeof createChainClass>[0]
);
factoryScope.Chain = Chain;
// The class proxies the names on the scope now; the factories of the later tiers (subtract,
// divide, mean, zeta, simplify, ...) are proxied when the first chain is built.
Chain.pendingProxies = (): Record<string, unknown> => factoryScope;
