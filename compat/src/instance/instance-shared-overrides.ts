import { withMathjsComplexBinary } from '../complex/complex.js';
import { compatLinalg } from '../linear-algebra/index.js';
import { createLgammaDispatcher } from '../statistics/gamma.js';
import { withMathjsArity } from './constructors-without-new.js';
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import * as internalFactories from '@danielsimonjr/mathts-functions/internal/factories';
import { instanceSymbols } from './instance-symbols.js';
import { createZetaFactorial, createZetaSmallerEq } from '../parity/parity-1787-arithmetic.js';
import {
  createCompatBaseFormat,
  createCompatFormat,
  createCompatPrint,
  createCompatString,
} from '../fraction/fraction-format-parity.js';
import { withMathjsErrors, withNamedTypedErrors } from '../errors/error-mapping.js';
import {
  createMathjsRange,
  createMathjsRangeEvaluate,
  createMathjsZeta,
} from '../parity/parity-1585.js';
import {
  namedSetCartesian,
  namedSetDifference,
  namedSetDistinct,
  namedSetIntersect,
  namedSetIsSubset,
  namedSetMultiplicity,
  namedSetPowerset,
  namedSetSize,
  namedSetSymDifference,
  namedSetUnion,
} from '../parity/parity-set.js';

const namedString = internalFactories.factory_compatBridge.string as typeof mathFunctions.string;
const namedCompatString = /* #__PURE__ */ createCompatString(namedString);
function namedBaseFormat(fn: typeof mathFunctions.bin): typeof mathFunctions.bin {
  return createCompatBaseFormat(
    withNamedTypedErrors(fn) as (...args: unknown[]) => string
  ) as typeof mathFunctions.bin;
}

const namedBin: typeof mathFunctions.bin = /* #__PURE__ */ namedBaseFormat(mathFunctions.bin);
const namedOct: typeof mathFunctions.oct = /* #__PURE__ */ namedBaseFormat(mathFunctions.oct);
const namedHex: typeof mathFunctions.hex = /* #__PURE__ */ namedBaseFormat(mathFunctions.hex);
const namedFormat = /* #__PURE__ */ createCompatFormat(mathFunctions.format);
const namedPrint = /* #__PURE__ */ createCompatPrint(
  mathFunctions.print as (template: string, values: unknown, options?: unknown) => string,
  mathFunctions.format
);
const namedCompareText = /* #__PURE__ */ withMathjsArity(
  internalFactories.factory_compatBridge.compareText as {
    (left: string, right: string): number;
    (left: unknown, right: unknown): unknown;
  }
);
const namedEqualText = /* #__PURE__ */ withMathjsArity(
  internalFactories.factory_compatBridge.equalText as {
    (left: string, right: string): boolean;
    (left: unknown, right: unknown): unknown;
  }
);
const namedCombinationsWithRep = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(
    internalFactories.factory_compatBridge
      .combinationsWithRep as typeof mathFunctions.combinationsWithRep
  )
);
const namedCombinations = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withMathjsErrors(
    /* #__PURE__ */ withNamedTypedErrors(
      internalFactories.factory_compatBridge.combinations as typeof mathFunctions.combinations
    )
  )
);
/** The declared type of `xgcd`, a function of the default instance (#1787). */
export type NamedXgcd = (a: unknown, b: unknown) => unknown[] | mathFunctions.BridgeMatrix;
const namedPermutations = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withMathjsErrors(
    /* #__PURE__ */ withNamedTypedErrors(
      internalFactories.factory_compatBridge.permutations as typeof mathFunctions.permutations
    )
  )
);
const namedLgamma = /* #__PURE__ */ withMathjsArity(/* #__PURE__ */ createLgammaDispatcher());
const namedToBest = /* #__PURE__ */ withMathjsArity(
  /* #__PURE__ */ withNamedTypedErrors(
    internalFactories.factory_compatBridge.toBest as (
      ...args: unknown[]
    ) => ReturnType<typeof mathFunctions.toBest>
  )
);

const g18Typed = internalFactories.factory_compatBridge.createCompatTyped();
const parityIsBounded = Reflect.get(mathFunctions, 'isBounded') as (x: unknown) => boolean;
const parityIsNegative = Reflect.get(mathFunctions, 'isNegative') as (x: unknown) => boolean;

type G18ParityConfig = { relTol?: number; number?: string };

function mathjsZetaDeps(config: () => G18ParityConfig) {
  return {
    typed: g18Typed,
    config,
    multiply: compatLinalg.multiply,
    pow: mathFunctions.pow,
    divide: withMathjsComplexBinary(
      mathFunctions.divideScalar as (a: unknown, b: unknown) => unknown,
      'div'
    ),
    factorial: createZetaFactorial(mathFunctions.factorial as (...args: unknown[]) => unknown),
    equal: mathFunctions.equal,
    smallerEq: createZetaSmallerEq(mathFunctions.smallerEq as (a: unknown, b: unknown) => boolean),
    isBounded: parityIsBounded,
    isNegative: parityIsNegative,
    gamma: mathFunctions.gamma,
    sin: mathFunctions.sin,
    subtract: mathFunctions.subtractScalar,
    add: mathFunctions.addScalar,
    Complex: instanceSymbols.Complex,
    BigNumber: instanceSymbols.BigNumber,
    pi: instanceSymbols.PI,
  };
}

type RangeFn = ((...args: unknown[]) => unknown) & { signatures?: Record<string, unknown> };

/** Instance overrides for #1585 (mathjs zeta / range adapters). */
export function g18InstanceOverrides(config: () => G18ParityConfig): {
  zeta: ReturnType<typeof createMathjsZeta>;
  range: ReturnType<typeof createMathjsRange>;
  rangeEvaluate: ReturnType<typeof createMathjsRangeEvaluate>;
} {
  const range = createMathjsRange({
    nativeRange: mathFunctions.range as RangeFn,
    config,
    typed: g18Typed,
  });
  return {
    zeta: createMathjsZeta(mathjsZetaDeps(config)),
    range,
    rangeEvaluate: createMathjsRangeEvaluate(range, g18Typed),
  };
}

const namedZeta: ReturnType<typeof createMathjsZeta> = withNamedTypedErrors(
  createMathjsZeta(mathjsZetaDeps(() => mathFunctions.config() as G18ParityConfig))
);

export {
  namedBin as bin,
  namedOct as oct,
  namedHex as hex,
  namedFormat as format,
  namedPrint as print,
  namedCompatString as string,
  namedSetUnion as setUnion,
  namedSetCartesian as setCartesian,
  namedSetDifference as setDifference,
  namedSetDistinct as setDistinct,
  namedSetIntersect as setIntersect,
  namedSetIsSubset as setIsSubset,
  namedSetMultiplicity as setMultiplicity,
  namedSetPowerset as setPowerset,
  namedSetSize as setSize,
  namedSetSymDifference as setSymDifference,
  namedCompareText as compareText,
  namedEqualText as equalText,
  namedToBest as toBest,
  namedPermutations as permutations,
  namedCombinations as combinations,
  namedCombinationsWithRep as combinationsWithRep,
  namedLgamma as lgamma,
  namedZeta as zeta,
};
