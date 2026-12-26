# bisect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/scalar-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/scalar-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
bisect(f: (x: number) => number, a: number, b: number, opts?: BracketRootFinderOptions & { fullOutput?: false }): number
bisect(f: (x: number) => number, a: number, b: number, opts: BracketRootFinderOptions & { fullOutput: true }): { root: number; results: RootResults }
bisect(f: (x: number) => number, a: number, b: number, opts: BracketRootFinderOptions = {}): number | { root: number; results: RootResults }
```

**See Also:** [`LaGuerre`](../l-1/LaGuerre.md) · [`bracketMinimum`](bracketMinimum.md) · [`bracketRoot`](bracketRoot.md) · [`brenth`](brenth.md) · [`findMinimum`](../f-1/findMinimum.md) · [`findRootElementwise`](../f-1/findRootElementwise.md) · [`fminbnd`](../f-1/fminbnd.md) · [`fzero`](../f-2/fzero.md)
<!-- END GENERATED -->

Root of a scalar function by bisection on a sign-changing bracket.

## Details

- `bisect(f, a, b)` halves the bracket `[a, b]` until the midpoint has `f(a) * f(b) <= 0` converged to within the tolerances; the endpoints must satisfy `f(a) * f(b) <= 0`.
- `options.xtol` (default `2e-12`), `options.rtol` (default `4 * Number.EPSILON`) and `options.maxiter` (default `100`) bound the search; a non-converged run throws unless `fullOutput: true` returns `{ root, results }` with iteration counts and flags.

## Examples

### Basic Examples

```ts
bisect((x) => x * x - 2, 0, 2); // => 1.4142135623715149
```

The full output reports the iteration count of the bisection:

```ts
bisect((x) => x * x - 2, 0, 2, { fullOutput: true }).results.iterations; // => 40
```

### Properties and Relations

The tighter [`brenth`](brenth.md) interpolation usually converges in far fewer iterations:

```ts
brenth((x) => x * x - 2, 0, 2); // => 1.4142135623730965
```

## See Also

[`brenth`](brenth.md) and [`toms748`](../t-w/toms748.md) are the faster bracketing methods, [`fzero`](../f-2/fzero.md) dispatches to a bracketing solver with automatic bracketing, and [`bracketRoot`](bracketRoot.md) finds a bracket first.
