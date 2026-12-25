# TruncateSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-sums/symbolic-sums.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-sums/symbolic-sums.ts)

**Surfaces:** functions export

**Usage**

```ts
TruncateSum(expr: string, n: number): string
```

**See Also:** [`symprod`](../s-4/symprod.md) · [`symsum`](../s-4/symsum.md)
<!-- END GENERATED -->

Truncate sums and products in an expression.

## Details

- `TruncateSum(expr, n)` replaces each `symsum`/`Sum`/`symbolicSum` and `symprod`/`Product`/`symbolicProd` in the expression by its first `n` factors; a sum with fewer than `n` terms is written out in full, and the first index must be finite.
- `n` is an integer from 0 to 10000.

## Examples

### Basic Examples

```ts
TruncateSum('1 + symsum(x^k/k!, k, 0, Infinity)', 3); // => 'x^2/2 + x + 2'
```

### See Also

`[symsum](../s-4/symsum.md)`, `[symbolicSum](../s-3/symbolicSum.md)`, `[AsymptoticSum](../a-1/AsymptoticSum.md)`, `[NSum](../n-o/NSum.md)`
