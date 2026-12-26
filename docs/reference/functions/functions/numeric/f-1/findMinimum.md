# findMinimum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/scalar-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/scalar-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
findMinimum(f: (x: number, index: number) => number, brackets: readonly [readonly number[], readonly number[]] | readonly [readonly number[], readonly number[], readonly number[]] | readonly (readonly [number, number])[], opts?: ElementwiseSolveOptions): ElementwiseSolveResult
```

**See Also:** [`LaGuerre`](../l-1/LaGuerre.md) · [`bisect`](../b-1/bisect.md) · [`bracketMinimum`](../b-1/bracketMinimum.md) · [`bracketRoot`](../b-1/bracketRoot.md) · [`brenth`](../b-1/brenth.md) · [`findRootElementwise`](findRootElementwise.md) · [`fminbnd`](fminbnd.md) · [`fzero`](../f-2/fzero.md)
<!-- END GENERATED -->

Elementwise 1-D minimization over brackets (SciPy `find_minimum`).

## Details

- `findMinimum(f, brackets)` minimizes the scalar objective `f(x, index)` independently in each bracket `[a_i, b_i]` (or a three-point bracket), walking the golden section with SciPy tolerances.
- The result `{ success, status, x, fX, nfev, nit }` holds one entry per bracket; `opts.xatol`, `opts.xrtol` and `opts.maxiter` tune each run.
- The batch form solves many starting intervals in one call, the vectorized answer to a loop of [`fminbnd`](fminbnd.md) calls.

## Examples

### Basic Examples

```ts
const r = findMinimum((x, i) => (x - 3) * (x - 3) - 1, [[0, 5]]);
r.x; // => [2.9999999990049147]
r.fX; // => [-1]
```

Two brackets solve in one call:

```ts
findMinimum(
  (x, i) => x + 1,
  [
    [0, 5],
    [1, 2],
  ]
).fX; // => [1.0000000000000004, 2.000000000143539]
```

## See Also

[`fminbnd`](fminbnd.md) is the single-bracket scalar form, [`bracketMinimum`](../b-1/bracketMinimum.md) finds the bracket first, and [`findRootElementwise`](findRootElementwise.md) solves roots elementwise.
