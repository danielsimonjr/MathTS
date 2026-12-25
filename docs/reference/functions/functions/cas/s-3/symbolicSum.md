# symbolicSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/symbolic-sum-prod.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/symbolic-sum-prod.ts)

**Surfaces:** functions export

**Usage**

```ts
symbolicSum(expr: string, variable: string, lower: SymbolicBound, upper: SymbolicBound): string
```

**See Also:** [`symbolicProd`](symbolicProd.md)
<!-- END GENERATED -->

A closed-form sum over an exact range.

## Details

- `symbolicSum(expr, k, a, b)` sums the term for `k = a` to `b` in closed form; `b` can be an expression such as `'n'` or `Infinity`.
- The ranges are exact: an integer bound must stay in double range, and sums that oscillate or hold singular terms throw.

## Examples

### Basic Examples

```ts
symbolicSum('k^2', 'k', 1, 'n'); // => 'n*(n + 1)*(2*n + 1)/6'
symbolicSum('1/k^2', 'k', 1, 'n'); // => 'pi^2/6 - polygamma(1, n + 1)'
```

### See Also

`[symsum](../s-4/symsum.md)`, `[AsymptoticSum](../a-1/AsymptoticSum.md)`, `[NSum](../n-o/NSum.md)`, `[summation](../s-2/summation.md)`
