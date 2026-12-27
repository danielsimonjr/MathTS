# unitStep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/generalized-functions/steps-and-impulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/generalized-functions/steps-and-impulses.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
unitStep(args_0: number): number
unitStep(args_0: number, args_1: number): number
unitStep(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
unitStep(...args: unknown[]): unknown
```

**See Also:** [`dirac`](../d/dirac.md) · [`diracComb`](../d/diracComb.md) · [`diracDelta`](../d/diracDelta.md) · [`discreteIndicator`](../d/discreteIndicator.md) · [`heavisideLambda`](../h-1/heavisideLambda.md) · [`heavisidePi`](../h-1/heavisidePi.md) · [`heavisideTheta`](../h-1/heavisideTheta.md) · [`ramp`](../q-r/ramp.md)
<!-- END GENERATED -->

Heaviside step with the full value at 0.

## Details

- `0` below 0, `1` at 0 and above (Wolfram `UnitStep`). With several arguments, `1` when none of them is negative.

## Examples

### Basic Examples

```ts
unitStep(-1); // => 0
unitStep(0); // => 1
```

## See Also

[`heavisideTheta`](../h-1/heavisideTheta.md).
