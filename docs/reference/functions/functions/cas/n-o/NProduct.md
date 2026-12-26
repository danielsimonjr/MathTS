# NProduct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-sums/numeric-sums.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-sums/numeric-sums.ts)

**Surfaces:** functions export

**Usage**

```ts
NProduct(expr: string, k: string, a: number, b: number, options?: NSumOptions): number
NProduct(factor: (k: number) => number, a: number, b: number, options?: NSumOptions): number
NProduct(expr: string | Term, k: string | number, a: number, b?: number | NSumOptions, options?: NSumOptions): number
```

**See Also:** [`NSum`](NSum.md)
<!-- END GENERATED -->

The numerical value of a finite or infinite product.

## Details

- `NProduct(expr, k, a, b, options?)` computes the product of the factor for `k = a` to `b`; `b` can be `Infinity`, where the tail is summed through the logarithms with the acceleration rules of `NSum`.
- The factor is a text in the index, or a function of it.
- `options` follows `NSumOptions`: `method` (`'Automatic'` by default), `tolerance` (default `1e-10`) and `maxTerms` (default `1000000`, and the most factors of a finite product).
- Throws a RangeError when the bounds are not integers, and a NumericError when the product does not converge or the tolerance is not reached.

## Examples

### Basic Examples

```ts
NProduct('1 + 1/k^2', 'k', 1, Infinity); // => 3.6760779103749783
```

### Properties and Relations

`NProduct('1 + 1/k^2', 'k', 1, Infinity)` is sinh(pi)/pi.

## See Also

[`NSum`](NSum.md), [`symbolicProduct`](../s-3/symbolicProduct.md), [`AsymptoticProduct`](../a-1/AsymptoticProduct.md).
