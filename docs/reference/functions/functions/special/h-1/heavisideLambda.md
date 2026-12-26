# heavisideLambda

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/generalized-functions/steps-and-impulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/generalized-functions/steps-and-impulses.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
heavisideLambda(args_0: number): number
heavisideLambda(args_0: number, args_1: number): number
heavisideLambda(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
heavisideLambda(...args: unknown[]): unknown
```

**See Also:** [`dirac`](../d/dirac.md) · [`diracComb`](../d/diracComb.md) · [`diracDelta`](../d/diracDelta.md) · [`discreteIndicator`](../d/discreteIndicator.md) · [`heavisidePi`](heavisidePi.md) · [`heavisideTheta`](heavisideTheta.md) · [`ramp`](../q-r/ramp.md) · [`rectangularPulse`](../q-r/rectangularPulse.md)
<!-- END GENERATED -->

Heaviside triangle `1 - abs(x)` for `abs(x) <= 1`.

## Details

- Wolfram `HeavisideLambda`: the convolution of two `heavisidePi`. The value `1` only at 0.

## Examples

### Basic Examples

```ts
heavisideLambda(0.5); // => 0.5
```

## See Also

[`heavisidePi`](heavisidePi.md), [`unitTriangle`](../t-v/unitTriangle.md).
