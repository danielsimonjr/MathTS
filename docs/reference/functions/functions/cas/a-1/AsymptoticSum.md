# AsymptoticSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-asymptotics/asymptotic-sums.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-asymptotics/asymptotic-sums.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticSum(expr: string, k: string, a: SumBound, b: SumBound, n: string, order = 4): string
```

**See Also:** [`AsymptoticProduct`](AsymptoticProduct.md)
<!-- END GENERATED -->

Asymptotic expansion of a finite sum for a large bound.

## Details

- `AsymptoticSum(expr, k, a, b, n, order?)` expands the sum of `f(k)` for `k = a` to `b` as `n` grows in a bound.
- The factor in front of the series is kept exact, and the series that follows runs down to the relative power `n^(-order)` (default 4, at most 20).
- A sum of rational factors and exponentials has an exact constant; any other constant is a decimal with about 12 correct digits.
- Throws NoClosedFormError when no rule applies or the summand contains `n`.

## Examples

### Basic Examples

```ts
AsymptoticSum('exp(-k/s)', 'k', 1, 'Infinity', 's', 3); // => 's - 1/2 + 1/(12*s) - 1/(720*s^3)'
```

### Properties and Relations

```ts
AsymptoticSum('k', 'k', 1, 'n', 'n'); // => 'n^2/2 + n/2'
```

## See Also

[`AsymptoticProduct`](../a-1/AsymptoticProduct.md) is the multiplicative counterpart, and [`symsum`](../s-4/symsum.md) computes closed-form sums.
