# toRadicals

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/solver.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/solver.ts)

**Surfaces:** functions export

**Usage**

```ts
toRadicals(expr: string): string[]
```

**See Also:** [`implicitDiff`](../i-1/implicitDiff.md) · [`solve`](../s-1/solve-2.md) · [`solveExact`](../s-1/solveExact.md) · [`summation`](../s-2/summation.md) · [`symbolicProduct`](../s-3/symbolicProduct.md)
<!-- END GENERATED -->

The distinct real roots as exact text (lowercase name).

## Details

- `toRadicals(expr)` reads the polynomial directly (a higher degree cannot alias a cubic at sample points) and returns its real roots as exact texts: quadratic irrationals as radicals, the other real roots as numeric text; an empty list for a non-polynomial.

## Examples

### Basic Examples

```ts
toRadicals('x^2 - 2'); // => ['-sqrt(2)', 'sqrt(2)']
```

## See Also

[`ToRadicals`](ToRadicals.md), [`Roots`](../r/Roots.md), [`solve`](../s-1/solve-2.md)
