# diracDelta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/generalized-functions/steps-and-impulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/generalized-functions/steps-and-impulses.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
diracDelta(args_0: number): number
diracDelta(args_0: number, args_1: number): number
diracDelta(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
diracDelta(...args: unknown[]): unknown
```

**See Also:** [`dirac`](dirac.md) · [`diracComb`](diracComb.md) · [`discreteIndicator`](discreteIndicator.md) · [`heavisideLambda`](../h-1/heavisideLambda.md) · [`heavisidePi`](../h-1/heavisidePi.md) · [`heavisideTheta`](../h-1/heavisideTheta.md) · [`ramp`](../q-r/ramp.md) · [`rectangularPulse`](../q-r/rectangularPulse.md)
<!-- END GENERATED -->

Dirac delta as a pointwise value: `Infinity` at 0, `0` elsewhere.

## Details

- The impulse has no finite pointwise value; this function gives the pointwise form (`Infinity` at 0). Use the distribution form for quadrature.
- Multi-argument forms multiply per variable.

## Examples

### Basic Examples

```ts
diracDelta(0); // => Infinity
diracDelta(0.5); // => 0
```

## See Also

[`diracComb`](diracComb.md), [`heavisideTheta`](../h-1/heavisideTheta.md).
