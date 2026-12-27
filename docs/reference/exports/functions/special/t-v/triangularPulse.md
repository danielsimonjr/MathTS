# triangularPulse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/generalized-functions/steps-and-impulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/generalized-functions/steps-and-impulses.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
triangularPulse(args_0: number): number
triangularPulse(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
triangularPulse(args_0: number, args_1: number, args_2: number): number
triangularPulse(args_0: number, args_1: number, args_2: number, args_3: number): number
triangularPulse(...args: unknown[]): unknown
```

**See Also:** [`dirac`](../d/dirac.md) · [`diracComb`](../d/diracComb.md) · [`diracDelta`](../d/diracDelta.md) · [`discreteIndicator`](../d/discreteIndicator.md) · [`heavisideLambda`](../h-1/heavisideLambda.md) · [`heavisidePi`](../h-1/heavisidePi.md) · [`heavisideTheta`](../h-1/heavisideTheta.md) · [`ramp`](../q-r/ramp.md)
<!-- END GENERATED -->

Triangular pulse: rises from `a` to the height 1 at `b` and falls to `c`.

## Details

- The MATLAB/Mathcad triangular pulse. The 3-argument form `triangularPulse(a, c, x)` puts the top in the middle of `[a, c]`; the 1-argument form `triangularPulse(x)` is the pulse on `(-1, 1)`.
- A side with no width gives the value `1/2` at its edge.

## Examples

### Basic Examples

```ts
triangularPulse(0, 1, 2, 0.5); // => 0.5
triangularPulse(0, 1, 2); // => 0
```

### Scope

```ts
triangularPulse(0, 1, 0.5); // => 1
```

## See Also

[`unitTriangle`](unitTriangle.md), [`rectangularPulse`](../q-r/rectangularPulse.md).
