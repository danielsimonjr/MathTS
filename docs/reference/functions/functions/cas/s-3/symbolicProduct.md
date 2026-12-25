# symbolicProduct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/solver.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/solver.ts)

**Surfaces:** functions export

**Usage**

```ts
symbolicProduct(expr: string, varName: string, a: number, b: number): f64
```

**See Also:** [`implicitDiff`](../i-1/implicitDiff.md) · [`solve`](../s-1/solve-2.md) · [`solveExact`](../s-1/solveExact.md) · [`summation`](../s-2/summation.md) · [`toRadicals`](../t-z/toRadicals-2.md)
<!-- END GENERATED -->

The numeric product over integer bounds.

## Details

- `symbolicProduct(expr, k, a, b)` multiplies the factor over the integer range exactly in double precision; the bounds must be integers of magnitude at most 2^53 - 1.

## Examples

### Basic Examples

```ts
symbolicProduct('k', 'k', 1, 5); // => 120
symbolicProduct('2*k', 'k', 1, 4); // => 384
```

### See Also

`[symbolicSum](symbolicSum.md)`, `[symprod](../s-4/symprod.md)`, `[NProduct](../n-o/NProduct.md)`
