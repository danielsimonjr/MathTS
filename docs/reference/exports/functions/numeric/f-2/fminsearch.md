# fminsearch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/minimize-dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/minimize-dispatch.ts)

**Surfaces:** functions export

**Usage**

```ts
fminsearch(fun: (x: number[]) => number, x0: readonly number[], opts?: FminsearchOptions & { fullOutput?: false }): number[]
fminsearch(fun: (x: number[]) => number, x0: readonly number[], opts: FminsearchOptions & { fullOutput: true }): OptimizeResult
fminsearch(fun: (x: number[]) => number, x0: readonly number[], opts: FminsearchOptions = {}): number[] | OptimizeResult
```

**See Also:** [`minimizeResult`](../m/minimizeResult.md)
<!-- END GENERATED -->

Nelder-Mead simplex minimization (MATLAB `fminsearch`).

## Details

- `fminsearch(fun, x0, options?)` minimizes a scalar objective with the Nelder-Mead simplex method: reflection, expansion, contraction and shrink steps on a simplex of `n + 1` points, with no derivative evaluations at all.
- Non-differentiable and noisy objectives work; the tolerance and iteration budget ride on `options` as in MATLAB, and `options.fullOutput` unpacks the `OptimizeResult` fields.
- The iterates are unbounded, so a minimum outside every direction of the start can escape the simplex.

## Examples

### Basic Examples

```ts
const r = fminsearch((x) => (x[0] - 1) ** 2 + (x[1] + 2) ** 2, [0, 0]);
r[0]; // => 0.999931836112929
r[1]; // => -2.0000351820156568
```

## See Also

[`fminunc`](fminunc.md) uses gradient information, [`fminPowell`](../f-1/fminPowell.md) walks conjugate directions, and [`brute`](../b-1/brute.md) samples a grid.
