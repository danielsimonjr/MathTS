# heavisideTheta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/generalized-functions/steps-and-impulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/generalized-functions/steps-and-impulses.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
heavisideTheta(args_0: number): number
heavisideTheta(args_0: number, args_1: number): number
heavisideTheta(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
heavisideTheta(...args: unknown[]): unknown
```

**See Also:** [`dirac`](../d/dirac.md) · [`diracComb`](../d/diracComb.md) · [`diracDelta`](../d/diracDelta.md) · [`discreteIndicator`](../d/discreteIndicator.md) · [`heavisideLambda`](heavisideLambda.md) · [`heavisidePi`](heavisidePi.md) · [`ramp`](../q-r/ramp.md) · [`rectangularPulse`](../q-r/rectangularPulse.md)
<!-- END GENERATED -->

Heaviside step with the half value at 0.

## Details

- `0` below 0, `1` above 0 and `1/2` at 0 (Wolfram `HeavisideTheta`). With several arguments, the product of the steps.

## Examples

### Basic Examples

```ts
heavisideTheta(-1); // => 0
heavisideTheta(0); // => 0.5
heavisideTheta(1); // => 1
```

### Scope

```ts
heavisideTheta(1, 1); // => 1
```

## See Also

[`unitStep`](../t-v/unitStep.md), [`heavisidePi`](heavisidePi.md).
