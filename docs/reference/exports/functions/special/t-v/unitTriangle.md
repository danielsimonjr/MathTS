# unitTriangle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/generalized-functions/steps-and-impulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/generalized-functions/steps-and-impulses.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
unitTriangle(args_0: number): number
unitTriangle(args_0: number, args_1: number): number
unitTriangle(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
unitTriangle(...args: unknown[]): unknown
```

**See Also:** [`dirac`](../d/dirac.md) · [`diracComb`](../d/diracComb.md) · [`diracDelta`](../d/diracDelta.md) · [`discreteIndicator`](../d/discreteIndicator.md) · [`heavisideLambda`](../h-1/heavisideLambda.md) · [`heavisidePi`](../h-1/heavisidePi.md) · [`heavisideTheta`](../h-1/heavisideTheta.md) · [`ramp`](../q-r/ramp.md)
<!-- END GENERATED -->

Unit triangle `1 - abs(x)` for `abs(x) <= 1`.

## Details

- Wolfram `UnitTriangle`. With several arguments, the product.

## Examples

### Basic Examples

```ts
unitTriangle(0.5); // => 0.5
unitTriangle(1); // => 0
```

## See Also

[`triangularPulse`](triangularPulse.md), [`heavisideLambda`](../h-1/heavisideLambda.md).
