# ramp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/generalized-functions/steps-and-impulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/generalized-functions/steps-and-impulses.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ramp(args_0: number): number
ramp(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ramp(...args: unknown[]): unknown
```

**See Also:** [`dirac`](../d/dirac.md) · [`diracComb`](../d/diracComb.md) · [`diracDelta`](../d/diracDelta.md) · [`discreteIndicator`](../d/discreteIndicator.md) · [`heavisideLambda`](../h-1/heavisideLambda.md) · [`heavisidePi`](../h-1/heavisidePi.md) · [`heavisideTheta`](../h-1/heavisideTheta.md) · [`rectangularPulse`](rectangularPulse.md)
<!-- END GENERATED -->

Keep the positive part of a real value.

## Details

- `ramp(x)` returns `max(0, x)`. For arrays and matrices, the same rule applies to each element and preserves the shape.

## Examples

### Basic Examples

```ts
ramp(2); // => 2
ramp(-2); // => 0
```

### Applications

Measure only the amount by which each reading exceeds a limit of 10.

```ts
ramp([7, 10, 14].map((x) => x - 10)); // => [0, 0, 4]
```

## See Also

[`softplus`](../s-2/softplus.md) gives a smooth approximation to the positive part.
