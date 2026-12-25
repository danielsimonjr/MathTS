# cumulativeSimpson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/sample-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/sample-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
cumulativeSimpson(y: readonly number[] | Float64Array, opts?: CumulativeSimpsonOptions | NDNumericInput): number[]
cumulativeSimpson(y: NDNumericInput, opts?: CumulativeSimpsonOptions | NDNumericInput): NDNumericArray
cumulativeSimpson(y: NDNumericInput, opts?: CumulativeSimpsonOptions | NDNumericInput): NDNumericArray
```

**See Also:** [`romb`](../r-1/romb.md) · [`simpsonSamples`](../s-1/simpsonSamples.md) · [`trapezoid`](../t-w/trapezoid.md)
<!-- END GENERATED -->

Cumulative integral of sampled values by Simpson's rule (SciPy `cumulative_simpson`).

## Details

- `cumulativeSimpson(y, opts?)` walks the composite Simpson's `1/3` rule along the samples `y` and returns partial integral estimates; equidistant samples take `opts.dx` (default `1`) and explicit sites `opts.x` must be strictly increasing.
- Without `opts.initial` the output has one fewer entry than `y`; `opts.initial` is prepended and carried through, so the output matches `y`'s shape.
- Falls back to the cumulative trapezoid rule when a sample count of at most 2 cannot form a Simpson step, and `opts.axis` selects the axis of an N-D array.

## Examples

### Basic Examples

The cumulative integral of `y = x^2` on `0, 1, 2, 3`, whose values are `x^3/3`:

```ts
cumulativeSimpson([0, 1, 4, 9], { x: [0, 1, 2, 3], initial: 0 }); // => [0, 0.3333333333333333, 2.6666666666666665, 9]
1 / 3; // => 0.3333333333333333
8 / 3; // => 2.6666666666666665
```

Without `initial`, the output is one shorter:

```ts
cumulativeSimpson([0, 1, 4, 9], { dx: 1 }); // => [0.3333333333333333, 2.6666666666666665, 9]
```

## See Also

[`romb`](../r-1/romb.md) evaluates the full integral of samples, [`trapezoid`](../t-w/trapezoid.md) is the lower-order rule, and [`simpsonSamples`](../s-1/simpsonSamples.md) runs the full Simpson sum.
