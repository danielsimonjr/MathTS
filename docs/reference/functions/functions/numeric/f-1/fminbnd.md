# fminbnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/scalar-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/scalar-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
fminbnd(f: (x: number) => number, x1: number, x2: number, opts?: FminbndOptions & { fullOutput?: false }): number
fminbnd(f: (x: number) => number, x1: number, x2: number, opts: FminbndOptions & { fullOutput: true }): { x: number; fval: number; exitflag: number; iterations: number; funcCount: number }
fminbnd(f: (x: number) => number, x1: number, x2: number, opts: FminbndOptions = {}): number | { x: number; fval: number; exitflag: number; iterations: number; funcCount: number }
```

**See Also:** [`LaGuerre`](../l-1/LaGuerre.md) · [`bisect`](../b-1/bisect.md) · [`bracketMinimum`](../b-1/bracketMinimum.md) · [`bracketRoot`](../b-1/bracketRoot.md) · [`brenth`](../b-1/brenth.md) · [`findMinimum`](findMinimum.md) · [`findRootElementwise`](findRootElementwise.md) · [`fzero`](../f-2/fzero.md)
<!-- END GENERATED -->

One-variable minimization on a bounded interval (MATLAB `fminbnd`).

## Details

- `fminbnd(f, x1, x2)` minimizes the scalar objective `f` over the fixed interval `[x1, x2]` with Brent's method — golden-section sections plus parabolic steps.
- `opts.tol` (default `1e-8`) and `opts.maxIter` (default `500`) bound the search; `fullOutput: true` returns `{ x, fval, exitflag, iterations, funcCount }`.
- The result minimizes `f` over the bracket only; a global minimum elsewhere is invisible.

## Examples

### Basic Examples

```ts
fminbnd((x) => (x - 3) * (x - 3) - 1, 0, 5); // => 3
```

### Properties & Relations

The full output reports the iteration budget:

```ts
fminbnd((x) => (x - 3) * (x - 3) - 1, 0, 5, { fullOutput: true }).exitflag; // => 1
```

## See Also

[`fminsearch`](../f-2/fminsearch.md) frees the variables, [`golden`](../g-h/golden.md) is the fixed-ratio fallback, and [`fminbnd`](fminbnd.md)'s vectorized twin is [`findMinimum`](findMinimum.md).
