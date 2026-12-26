# diracComb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/generalized-functions/steps-and-impulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/generalized-functions/steps-and-impulses.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
diracComb(args_0: number): number
diracComb(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
diracComb(...args: unknown[]): unknown
```

**See Also:** [`dirac`](dirac.md) · [`diracDelta`](diracDelta.md) · [`discreteIndicator`](discreteIndicator.md) · [`heavisideLambda`](../h-1/heavisideLambda.md) · [`heavisidePi`](../h-1/heavisidePi.md) · [`heavisideTheta`](../h-1/heavisideTheta.md) · [`ramp`](../q-r/ramp.md) · [`rectangularPulse`](../q-r/rectangularPulse.md)
<!-- END GENERATED -->

Dirac comb: `Infinity` at each integer, `0` elsewhere.

## Details

- The pointwise form of the impulse train; the spacing is 1.

## Examples

### Basic Examples

```ts
diracComb(0); // => Infinity
diracComb(0.5); // => 0
```

## See Also

[`diracDelta`](diracDelta.md), [`unitStep`](../t-v/unitStep.md).
