# binomialMod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
binomialMod(n: bigint, k: bigint, p: bigint): bigint
```

**See Also:** [`compositionsGen`](../c-e/compositionsGen.md) · [`delannoy`](../c-e/delannoy.md) · [`eulerianNumber`](../c-e/eulerianNumber.md) · [`grayCode`](../f-h/grayCode.md) · [`integerPartitionsGen`](../i-l/integerPartitionsGen.md) · [`lahNumber`](../i-l/lahNumber.md) · [`motzkin`](../m-o/motzkin.md) · [`narayana`](../m-o/narayana.md)
<!-- END GENERATED -->

Compute a binomial coefficient modulo a prime by Lucas' theorem.

## Details

- `binomialMod(n, k, p)` returns `C(n, k) mod p` for bigint arguments and a prime modulus `p`.
- It reduces `n` and `k` in base `p` and multiplies the small binomial coefficients digit by digit.
- `p` must be prime and at most `Number.MAX_SAFE_INTEGER`; `k < 0` or `k > n` gives 0.

## Examples

### Basic Examples

```ts
binomialMod(10n, 3n, 7n); // => 1n
binomialMod(10n, 11n, 7n); // => 0n
```

### Scope

```ts
binomialMod(1000n, 500n, 13n); // => 0n
```

## See Also

`binomial` for the ordinary coefficient and [`modPow`](../m-o/modPow.md) for related modular arithmetic.
