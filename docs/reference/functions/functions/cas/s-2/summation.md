# summation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/solver.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/solver.ts)

**Surfaces:** functions export

**Usage**

```ts
summation(expr: string, varName: string, a: number, b: number): f64
```

**See Also:** [`implicitDiff`](../i-1/implicitDiff.md) · [`solve`](../s-1/solve-2.md) · [`solveExact`](../s-1/solveExact.md) · [`symbolicProduct`](../s-3/symbolicProduct.md) · [`toRadicals`](../t-z/toRadicals-2.md)
<!-- END GENERATED -->

The numeric sum over integer bounds.

## Details

- `summation(expr, k, a, b)` sums the expression over the integer range exactly in double precision; both bounds must be integers of magnitude at most 2^53 - 1, and a non-numeric bound throws rather than silently returning 0.

## Examples

### Basic Examples

```ts
summation('k', 'k', 1, 100); // => 5050
summation('k^2', 'k', 1, 10); // => 385
```

### See Also

`[symbolicSum](../s-3/symbolicSum.md)`, `[NSum](../n-o/NSum.md)`, `[symbolicProduct](../s-3/symbolicProduct.md)`
