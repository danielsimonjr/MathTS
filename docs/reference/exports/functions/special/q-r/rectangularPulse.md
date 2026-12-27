# rectangularPulse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/generalized-functions/steps-and-impulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/generalized-functions/steps-and-impulses.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rectangularPulse(args_0: number): number
rectangularPulse(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
rectangularPulse(args_0: number, args_1: number, args_2: number): number
rectangularPulse(args_0: number, args_1: number, args_2: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
rectangularPulse(...args: unknown[]): unknown
```

**See Also:** [`dirac`](../d/dirac.md) · [`diracComb`](../d/diracComb.md) · [`diracDelta`](../d/diracDelta.md) · [`discreteIndicator`](../d/discreteIndicator.md) · [`heavisideLambda`](../h-1/heavisideLambda.md) · [`heavisidePi`](../h-1/heavisidePi.md) · [`heavisideTheta`](../h-1/heavisideTheta.md) · [`ramp`](ramp.md)
<!-- END GENERATED -->

Rectangular pulse of heights 1 on `[a, b]`, edges included at `1/2`.

## Details

- Wolfram `RectangularPulse`. `a > b` negates: the value is the negated pulse on `[b, a]`. `a = b` gives `0`.

## Examples

### Basic Examples

```ts
rectangularPulse(0, 1, 0.5); // => 1
rectangularPulse(0, 1, 0); // => 0.5
```

## See Also

[`unitBox`](../t-v/unitBox.md), [`triangularPulse`](../t-v/triangularPulse.md).
