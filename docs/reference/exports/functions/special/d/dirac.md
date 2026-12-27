# dirac

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/generalized-functions/steps-and-impulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/generalized-functions/steps-and-impulses.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dirac(args_0: number): number
dirac(args_0: number, args_1: number): number
dirac(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
dirac(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
dirac(...args: unknown[]): unknown
```

**See Also:** [`diracComb`](diracComb.md) · [`diracDelta`](diracDelta.md) · [`discreteIndicator`](discreteIndicator.md) · [`heavisideLambda`](../h-1/heavisideLambda.md) · [`heavisidePi`](../h-1/heavisidePi.md) · [`heavisideTheta`](../h-1/heavisideTheta.md) · [`ramp`](../q-r/ramp.md) · [`rectangularPulse`](../q-r/rectangularPulse.md)
<!-- END GENERATED -->

Generalised functions at a point: impulses, steps, ramps and pulses, the pointwise values.

## Details

- This is the family of the generalised functions of #1622 (Mathematica `DiracDelta` and friends), held as pointwise numeric functions: an impulse is `Infinity` at its point and `0` elsewhere, so it has no use inside a numerical integral.
- The symbolic transforms read the same names as distributions.

## Examples

### Basic Examples

```ts
dirac(0); // => Infinity
dirac(1); // => 0
```

## See Also

[`diracDelta`](diracDelta.md), [`heavisideTheta`](../h-1/heavisideTheta.md).
