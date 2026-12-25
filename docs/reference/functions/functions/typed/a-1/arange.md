# arange

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/ranges.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/ranges.ts)

**Surfaces:** functions export

**Usage**

```ts
arange(stop: number): number[]
arange(start: number, stop: number, step?: number): number[]
arange(start: number, stop?: number, step = 1): number[]
```

**See Also:** [`freqspace`](../f-1/freqspace.md) · [`geomspace`](../g/geomspace.md) · [`linspace`](../l-3/linspace.md) · [`logpts`](../l-4/logpts.md) · [`logspace`](../l-4/logspace.md)
<!-- END GENERATED -->

Evenly spaced values in a half-open interval `[start, stop)` (`numpy.arange`).

## Details

- `arange(stop)` generates `[0, stop)` with step 1.
- `start`, `stop`, [`step`](../../control/s-1/step.md) — Negative and floating-point steps follow NumPy's length formula `ceil((stop - start) / step)`.

## Examples

### Basic Examples

```ts
arange(5); // => [0, 1, 2, 3, 4]
arange(0, 1, 0.25); // => [0, 0.25, 0.5, 0.75]
```

## See Also

[[`linspace`](../l-3/linspace.md)](../l-3/linspace.md) fixes the sample count instead of the step.
