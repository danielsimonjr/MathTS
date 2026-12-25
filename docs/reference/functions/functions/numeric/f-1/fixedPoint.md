# fixedPoint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/root-finding/finite-differences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/root-finding/finite-differences.ts)

**Surfaces:** functions export

**Usage**

```ts
fixedPoint(g: (x: number) => number, x0: number, opts: FixedPointOptions = {}): number
```

**See Also:** [`finiteDifferenceCoefficients`](finiteDifferenceCoefficients.md) · [`ridders`](../r-1/ridders.md)
<!-- END GENERATED -->

Fixed point of a function by fixed-point iteration.

## Details

- `fixedPoint(g, x0, opts?)` iterates `x <- g(x)` until the step drops below `tol * max(1, |x|)`, and returns the fixed point.
- `opts.aitken: true` applies two evaluations and Aitken's extrapolation `x2 - (x2 - x1)^2 / (x2 - 2 x1 + x0)` per step, which accelerates linear convergence; `opts.tol` and `opts.maxIter` tune the run.
- An exhausted iteration cap or a non-finite iterate throws.

## Examples

### Basic Examples

The Dottie number, the fixed point of `cos`, to machine accuracy:

```ts
fixedPoint(Math.cos, 1); // => 0.7390851332151572
```

## See Also

[`fixedPointList`](fixedPointList.md) traces every iterate instead of returning only the limit.
