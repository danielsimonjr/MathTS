# unitBox

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/generalized-functions/steps-and-impulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/generalized-functions/steps-and-impulses.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
unitBox(args_0: number): number
unitBox(args_0: number, args_1: number): number
unitBox(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
unitBox(...args: unknown[]): unknown
```

**See Also:** [`dirac`](../d/dirac.md) · [`diracComb`](../d/diracComb.md) · [`diracDelta`](../d/diracDelta.md) · [`discreteIndicator`](../d/discreteIndicator.md) · [`heavisideLambda`](../h-1/heavisideLambda.md) · [`heavisidePi`](../h-1/heavisidePi.md) · [`heavisideTheta`](../h-1/heavisideTheta.md) · [`ramp`](../q-r/ramp.md)
<!-- END GENERATED -->

Unit box: `1` for `abs(x) <= 1/2`, edges included, `0` elsewhere.

## Details

- Wolfram `UnitBox`. With several arguments, the product.

## Examples

### Basic Examples

```ts
unitBox(0.5); // => 1
unitBox(0.6); // => 0
```

## See Also

[`heavisidePi`](../h-1/heavisidePi.md), [`unitTriangle`](unitTriangle.md).
