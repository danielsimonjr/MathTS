# bracketRoot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/scalar-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/scalar-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
bracketRoot(f: (x: number, index: number) => number, xl0Input: number | readonly number[], opts: BracketRootOptions = {}): BracketRootResult
```

**See Also:** [`LaGuerre`](../l-1/LaGuerre.md) · [`bisect`](bisect.md) · [`bracketMinimum`](bracketMinimum.md) · [`brenth`](brenth.md) · [`findMinimum`](../f-1/findMinimum.md) · [`findRootElementwise`](../f-1/findRootElementwise.md) · [`fminbnd`](../f-1/fminbnd.md) · [`fzero`](../f-2/fzero.md)
<!-- END GENERATED -->

Elementwise bracketing of a root (SciPy `bracket_root`).

## Details

- `bracketRoot(f, xl0)` expands the interval to the right (or left) of each start point until `f` changes sign across `bracket = [xl, xr]`, the precondition of every bracketing root solver.
- The second argument of `f(x, index)` is the element index of the batch; the results pair arrays `success`, `status`, `nfev`, `nit` with `bracket = [xl, xr]` and `fBracket = [f(xl), f(xr)]`.
- `options.xr0` sets the other start (default `xl0 + 1`), `options.xmin`/`options.xmax` clip the domain, `options.factor` (default `2`) scales the expansion, and `options.maxiter` (default `100`) bounds it.

## Examples

### Basic Examples

```ts
const r = bracketRoot((x, i) => x * x - 2, 0.1);
r.bracket; // => [[1.1], [3.1]]
r.fBracket; // => [[-0.7899999999999998], [7.610000000000001]]
```

### Properties and Relations

The bracket feeds the fast bracketing solvers:

```ts
const r = bracketRoot((x, i) => x * x - 2, 0.1);
brenth((x) => x * x - 2, r.bracket[0][0], r.bracket[1][0]); // => 1.4142135623730965
```

## See Also

[`bracketMinimum`](bracketMinimum.md) is the minimum counterpart, and [`bisect`](bisect.md)/[`brenth`](brenth.md)/[`toms748`](../t-w/toms748.md) solve once a bracket exists.
