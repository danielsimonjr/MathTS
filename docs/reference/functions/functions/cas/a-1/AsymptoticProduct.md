# AsymptoticProduct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-asymptotics/asymptotic-sums.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-asymptotics/asymptotic-sums.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticProduct(expr: string, k: string, a: SumBound, b: SumBound, n: string, order = 4): string
```

**See Also:** [`AsymptoticSum`](AsymptoticSum.md)
<!-- END GENERATED -->

Asymptotic expansion of a finite product for a large bound.

## Details

- `AsymptoticProduct(expr, k, a, b, n, order?)` expands the product of `f(k)` for `k = a` to `b` as `n` grows in a bound.
- The factor in front of the series is kept exact, and the series that follows runs down to the relative power `n^(-order)` (default 4, at most 20).
- A product of rational factors and exponentials has an exact constant; any other constant is a decimal with about 12 correct digits.
- Throws NoClosedFormError when no rule applies or a factor contains `n`.

## Examples

### Basic Examples

```ts
AsymptoticProduct('k', 'k', 1, 'n', 'n', 1); // => 'n^n*exp(-n)*(sqrt(n)*sqrt(pi)*sqrt(2) + sqrt(pi)*sqrt(2)/(12*sqrt(n)))'
```

### Properties and Relations

`AsymptoticProduct('k', 'k', 1, 'n', 'n', 1)` is Stirling's formula for n!.

## See Also

[`AsymptoticSum`](../a-1/AsymptoticSum.md) is the additive counterpart, and [`symbolicProduct`](../s-3/symbolicProduct.md) computes finite products exactly.
