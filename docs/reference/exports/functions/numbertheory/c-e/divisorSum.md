# divisorSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
divisorSum(n: number, form?: (d: number) => number, condition?: (d: number) => boolean): number
divisorSum(n: bigint, form?: (d: bigint) => bigint, condition?: (d: bigint) => boolean): bigint
divisorSum(n: number | bigint, form?: ((d: number) => number) | ((d: bigint) => bigint), condition?: ((d: number) => boolean) | ((d: bigint) => boolean)): number | bigint
```

**See Also:** [`compositeQ`](compositeQ.md) · [`coprimeQ`](coprimeQ.md) · [`divisible`](divisible.md) · [`evenQ`](evenQ.md) · [`factorIntegerPower`](../f-h/factorIntegerPower.md) · [`gcdExtended`](../f-h/gcdExtended.md) · [`isElementOf`](../i-l/isElementOf.md) · [`isPrimitiveRoot`](../i-l/isPrimitiveRoot.md)
<!-- END GENERATED -->

Sum a function over the positive divisors of an integer, with an optional filter.

## Details

- `divisorSum(n, form, condition)` sums `form(d)` over positive divisors `d` of `n` that satisfy `condition`.
- With no `form` it sums the divisors themselves, equal to `divisorSigma(n, 1)`; with no condition it includes every divisor.
- Number input returns a number and bigint input returns an exact bigint; `n` must be at least 1.

## Examples

### Basic Examples

```ts
divisorSum(12); // => 28
divisorSum(12, (d) => d * d); // => 210
```

### Scope

```ts
divisorSum(
  12,
  (d) => d,
  (d) => d % 2 === 1
); // => 4
divisorSum(36n); // => 91n
```

## See Also

[`DivisorSigma`](DivisorSigma.md) for power sums, [`factorInteger`](../f-h/factorInteger.md) for the factorization, and [`isPerfect`](../i-l/isPerfect.md) for the `σ(n) = 2n` test.
