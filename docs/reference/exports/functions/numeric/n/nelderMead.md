# nelderMead

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimizers/local-optimizers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimizers/local-optimizers.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nelderMead(f: (x: number[]) => number, initial: readonly number[] | VectorMatrix, opts: NelderMeadOptions = {}): OptimizeResult
```

**See Also:** [`gradientDescent`](../g-h/gradientDescent.md) · [`levenbergMarquardt`](../l-1/levenbergMarquardt.md)
<!-- END GENERATED -->

Nelder-Mead simplex minimization.

## Details

- `nelderMead(f, x0, opts?)` descends a simplex of `n + 1` points by reflection, expansion and contraction steps, derivative-free; `opts.tol` and `opts.maxIter` bound it.
- The result is an `OptimizeResult` tagged `'Nelder-Mead'`.
- Non-differentiable objectives are fair game; the method makes no use of gradients at all.

## Examples

### Basic Examples

A displaced parabola bottom:

```ts
nelderMead((x) => (x[0] - 1) ** 2 + (x[1] + 2) ** 2, [0, 0]).x; // => [0.9999999931161436, -1.9999999974101494]
```

## See Also

[`fminsearch`](../f-2/fminsearch.md) is the MATLAB-named version, [`fminPowell`](../f-1/fminPowell.md) the direction-set alternative.
