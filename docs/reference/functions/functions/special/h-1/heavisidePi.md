# heavisidePi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/generalized-functions/steps-and-impulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/generalized-functions/steps-and-impulses.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
heavisidePi(args_0: number): number
heavisidePi(args_0: number, args_1: number): number
heavisidePi(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
heavisidePi(...args: unknown[]): unknown
```

**See Also:** [`dirac`](../d/dirac.md) · [`diracComb`](../d/diracComb.md) · [`diracDelta`](../d/diracDelta.md) · [`discreteIndicator`](../d/discreteIndicator.md) · [`heavisideLambda`](heavisideLambda.md) · [`heavisideTheta`](heavisideTheta.md) · [`ramp`](../q-r/ramp.md) · [`rectangularPulse`](../q-r/rectangularPulse.md)
<!-- END GENERATED -->

Heaviside box: the box with the value `1/2` at the edges.

## Details

- Wolfram `HeavisidePi`: the distribution form of `unitBox`, `1` on `|x| < 1/2`, `1/2` at the edges and `0` outside.

## Examples

### Basic Examples

```ts
heavisidePi(0); // => 1
heavisidePi(0.5); // => 0.5
heavisidePi(0.6); // => 0
```

## See Also

[`unitBox`](../t-v/unitBox.md), [`heavisideLambda`](heavisideLambda.md).
