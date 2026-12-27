# findRootElementwise

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/scalar-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/scalar-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
findRootElementwise(f: (x: number, index: number) => number, brackets: readonly [readonly number[], readonly number[]] | readonly (readonly [number, number])[], opts: ElementwiseSolveOptions = {}): ElementwiseSolveResult
```

**See Also:** [`LaGuerre`](../l-1/LaGuerre.md) · [`bisect`](../b-1/bisect.md) · [`bracketMinimum`](../b-1/bracketMinimum.md) · [`bracketRoot`](../b-1/bracketRoot.md) · [`brenth`](../b-1/brenth.md) · [`findMinimum`](findMinimum.md) · [`fminbnd`](fminbnd.md) · [`fzero`](../f-2/fzero.md)
<!-- END GENERATED -->

Elementwise 1-D root finding over brackets (SciPy `find_root`).

## Details

- `findRootElementwise(f, brackets)` resolves the root of `f(x, index)` inside each sign-change bracket `[a_i, b_i]` independently, with Brent-style refinement to SciPy tolerances.
- The result `{ success, status, x, fX, nfev, nit }` holds one entry per bracket; `opts.xatol`, `opts.xrtol` and `opts.maxiter` tune each run.

## Examples

### Basic Examples

Both roots of `x^2 - 4` in one call:

```ts
findRootElementwise(
  (x, i) => x * x - 4,
  [
    [0, 5],
    [-5, 0],
  ]
).x; // => [2, -2]
```

## See Also

[`bracketRoot`](../b-1/bracketRoot.md) finds the brackets, [`brenth`](../b-1/brenth.md) is the single-scalar solver, and [`findMinimum`](findMinimum.md) is the minimization twin.
