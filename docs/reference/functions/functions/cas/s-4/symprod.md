# symprod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-sums/symbolic-sums.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-sums/symbolic-sums.ts)

**Surfaces:** functions export

**Usage**

```ts
symprod(expr: string, k: string, a?: SumBound, b?: SumBound): string
```

**See Also:** [`TruncateSum`](../t-z/TruncateSum.md) · [`symsum`](symsum.md)
<!-- END GENERATED -->

A closed-form product (MATLAB name).

## Details

- `symprod(expr, k, a?, b?)` returns the text of the closed-form product over the range; without bounds it runs over the symbolic index, and `b` can be `Infinity`.

## Examples

### Basic Examples

```ts
symprod('k', 'k', 1, 4); // => '24'
```

### See Also

`[symbolicProd](../s-3/symbolicProd.md)`, `[symsum](symsum.md)`, `[AsymptoticProduct](../a-1/AsymptoticProduct.md)`
