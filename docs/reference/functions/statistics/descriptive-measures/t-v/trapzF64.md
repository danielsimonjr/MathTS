# trapzF64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trapezoid.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trapezoid.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
trapzF64(y: Float64Array, dx?: number): number
```

<!-- END GENERATED -->

Trapezoidal integration of uniformly spaced samples (`trapz` parity).

## Details

- Integrates the values `y` with uniform spacing `dx` (default `1`); the input needs at least two samples.
- Sums the trapezoidal terms with pairwise summation.

## Examples

### Basic Examples

```ts
trapzF64(new Float64Array([0, 1, 0])); // => 1
trapzF64(new Float64Array([1, 2, 3])); // => 4
```

## See Also

[`cumfreq`](../a-c/cumfreq.md) accumulates counts instead of areas.
