# neumaierCumsum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
neumaierCumsum(xs: ArrayLike<number>, out: { [index: number]: number; }): void
```

**See Also:** [`divideByScale`](divideByScale.md) · [`extrema`](extrema.md) · [`neumaierSum`](neumaierSum.md) · [`pairwiseDot`](pairwiseDot.md) · [`pairwiseDotChecked`](pairwiseDotChecked.md) · [`pairwiseSum`](pairwiseSum.md) · [`pairwiseSumChecked`](pairwiseSumChecked.md) · [`powerOfTwoBelow`](powerOfTwoBelow.md)
<!-- END GENERATED -->

Neumaier-compensated running prefix sums.

## Details

- `neumaierCumsum(xs, out)` writes the compensated prefix sums of `xs` into `out`, which may be a `number[]` or a `Float64Array`.
- Each output is the current sum plus its running correction. Both can incur rounding error. For nonempty inputs, the final prefix agrees with `neumaierSum(xs)` when stored at full precision.
- For a typed output buffer, allocate at least `xs.length` slots so the last prefixes fit.

## Examples

### Basic Examples

```ts
const partials = [];
neumaierCumsum([0.1, 0.2, 0.3], partials);
partials[2]; // => 0.6
```

### Scope

Use a typed output buffer to retain the unit term after cancellation.

```ts
const cells = new Float64Array(3);
neumaierCumsum([1e16, 1, -1e16], cells);
Array.from(cells); // => [1e16, 1e16, 1]
```

## See Also

[`neumaierSum`](neumaierSum.md) is the scalar total, and [`pairwiseSum`](pairwiseSum.md) is the faster default sum.
