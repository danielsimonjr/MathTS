# discreteIndicator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/generalized-functions/steps-and-impulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/generalized-functions/steps-and-impulses.ts)

**Surfaces:** functions export

**Usage**

```ts
discreteIndicator(x: number | bigint | string | boolean, at: number | bigint | string | boolean, domain: readonly (number | bigint | string | boolean)[]): number
```

**See Also:** [`dirac`](dirac.md) · [`diracComb`](diracComb.md) · [`diracDelta`](diracDelta.md) · [`heavisideLambda`](../h-1/heavisideLambda.md) · [`heavisidePi`](../h-1/heavisidePi.md) · [`heavisideTheta`](../h-1/heavisideTheta.md) · [`ramp`](../q-r/ramp.md) · [`rectangularPulse`](../q-r/rectangularPulse.md)
<!-- END GENERATED -->

Indicator of one point of a finite set.

## Details

- `1` when `x` equals `at`, `0` at another entry of `domain`. `x` or `at` outside `domain` throws.

## Examples

### Basic Examples

```ts
discreteIndicator(1, 1, [0, 1, 2]); // => 1
discreteIndicator(1, 2, [0, 1, 2]); // => 0
```

## See Also

[`kroneckerDelta`](../k-1/kroneckerDelta.md) tests equality of two arguments.
