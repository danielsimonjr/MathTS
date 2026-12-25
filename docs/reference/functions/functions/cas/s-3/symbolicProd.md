# symbolicProd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/symbolic-sum-prod.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/symbolic-sum-prod.ts)

**Surfaces:** functions export

**Usage**

```ts
symbolicProd(expr: string, variable: string, lower: SymbolicBound, upper: SymbolicBound): string
```

**See Also:** [`symbolicSum`](symbolicSum.md)
<!-- END GENERATED -->

A closed-form product over an exact range.

## Details

- `symbolicProd(expr, k, a, b)` multiplies the factor for `k = a` to `b` in closed form; `b` can be an expression such as `'n'` or `Infinity`.

## Examples

### Basic Examples

```ts
symbolicProd('k/(k+1)', 'k', 1, 'n'); // => '1 / (n + 1)'
```

### See Also

`[symprod](../s-4/symprod.md)`, `[symsum](../s-4/symsum.md)`, `[AsymptoticProduct](../a-1/AsymptoticProduct.md)`
