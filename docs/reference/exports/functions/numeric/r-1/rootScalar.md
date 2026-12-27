# rootScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/scalar-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/scalar-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
rootScalar(f: (x: number) => number, opts: RootScalarOptions = {}): RootResults
```

**See Also:** [`LaGuerre`](../l-1/LaGuerre.md) · [`bisect`](../b-1/bisect.md) · [`bracketMinimum`](../b-1/bracketMinimum.md) · [`bracketRoot`](../b-1/bracketRoot.md) · [`brenth`](../b-1/brenth.md) · [`findMinimum`](../f-1/findMinimum.md) · [`findRootElementwise`](../f-1/findRootElementwise.md) · [`fminbnd`](../f-1/fminbnd.md)
<!-- END GENERATED -->

Method-selecting scalar root finder (SciPy `root_scalar`).

## Details

- `rootScalar(f, opts)` picks the method by its inputs — `bracket` selects Brent-family (`'brentq'`), `fprime` Newton, `fprime` plus `fprime2` Halley, otherwise secant — and returns the `RootResults` `{ root, iterations, functionCalls, converged, flag, method }`.
- Explicit `opts.method` overrides the default choice; tolerances and the iteration budget follow the family's option names.

## Examples

### Basic Examples

Brent on a bracketed square root:

```ts
rootScalar((x) => x * x - 2, { bracket: [1, 2] }).root; // => 1.4142135623731364
```

## See Also

[`rootResult`](rootResult.md) is the system-vector dispatcher, [`fzero`](../f-2/fzero.md) the MATLAB-shaped one, and [`bisect`](../b-1/bisect.md)/[`brenth`](../b-1/brenth.md) the fixed methods.
