# fzero

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/scalar-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/scalar-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
fzero(f: (x: number) => number, x0: number | readonly [number, number], opts?: FzeroOptions & { fullOutput?: false }): number
fzero(f: (x: number) => number, x0: number | readonly [number, number], opts: FzeroOptions & { fullOutput: true }): FzeroResult
fzero(f: (x: number) => number, x0: number | readonly [number, number], opts: FzeroOptions = {}): number | FzeroResult
```

**See Also:** [`LaGuerre`](../l-1/LaGuerre.md) · [`bisect`](../b-1/bisect.md) · [`bracketMinimum`](../b-1/bracketMinimum.md) · [`bracketRoot`](../b-1/bracketRoot.md) · [`brenth`](../b-1/brenth.md) · [`findMinimum`](../f-1/findMinimum.md) · [`findRootElementwise`](../f-1/findRootElementwise.md) · [`fminbnd`](../f-1/fminbnd.md)
<!-- END GENERATED -->

Root locator with automatic bracketing (MATLAB `fzero`).

## Details

- `fzero(fun, x0)` finds a root of the scalar function near the start `x0` — a point seeds a doubling bracket search, a two-element bracket skips straight to the solver — returning the root as a number.
- `opts` carries tolerances, iteration budget and `fullOutput`; the method is the same Brent family `brenth` runs, wrapped with the SearchRandom-free bracketing.
- No sign change reachable from the start reports failure rather than a fabricated root.

## Examples

### Basic Examples

The zero of cos near 1 is `pi/2`:

```ts
fzero(Math.cos, 1); // => 1.5707963267948966
```

### Properties and Relations

A bracket pins the search directly:

```ts
fzero((x) => x * x - 2, [1, 2]); // => 1.4142135623731364
```

## See Also

[`bisect`](../b-1/bisect.md) and [`brenth`](../b-1/brenth.md) run the bracketed algorithms bare, and [`rootScalar`](../r-1/rootScalar.md) dispatches the whole family.
