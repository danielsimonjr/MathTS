# toms748

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/scalar-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/scalar-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
toms748(f: (x: number) => number, a: number, b: number, opts?: Toms748Options & { fullOutput?: false }): number
toms748(f: (x: number) => number, a: number, b: number, opts: Toms748Options & { fullOutput: true }): { root: number; results: RootResults }
toms748(f: (x: number) => number, a: number, b: number, opts: Toms748Options = {}): number | { root: number; results: RootResults }
```

**See Also:** [`LaGuerre`](../l-1/LaGuerre.md) · [`bisect`](../b-1/bisect.md) · [`bracketMinimum`](../b-1/bracketMinimum.md) · [`bracketRoot`](../b-1/bracketRoot.md) · [`brenth`](../b-1/brenth.md) · [`findMinimum`](../f-1/findMinimum.md) · [`findRootElementwise`](../f-1/findRootElementwise.md) · [`fminbnd`](../f-1/fminbnd.md)
<!-- END GENERATED -->

TOMS 748 bracketing root finder (SciPy `toms748`).

## Details

- `toms748(f, a, b, opts?)` refines the sign-change bracket `[a, b]` with the 748 scheme of Alefeld, Potra and Shi — inverse interpolation with `opts.k` (default `2`) steps per iteration — converging faster than Brent's method.
- The tolerances and `fullOutput` match the bracketing family.

## Examples

### Basic Examples

```ts
toms748((x) => x * x - 2, 0, 2); // => 1.4142135623730951
```

## See Also

[`bisect`](../b-1/bisect.md) and [`brenth`](../b-1/brenth.md) are the simpler bracketed methods, and [`fzero`](../f-2/fzero.md) dispatches with automatic bracketing.
