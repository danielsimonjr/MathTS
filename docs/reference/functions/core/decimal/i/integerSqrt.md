# integerSqrt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/decimal/integer-sqrt.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/decimal/integer-sqrt.ts)

**Surfaces:** functions export

**Usage**

```ts
integerSqrt(value: bigint | number): bigint
```

<!-- END GENERATED -->

Floor of the square root of a non-negative `bigint`, exactly.

## Details

- A finite `number` argument is floored first, so the result is always a `bigint`.
- Newton iteration starts from a power of two above the root; a float estimate is never used, so arbitrarily large `bigint` inputs stay exact.
- A negative argument throws `RangeError`; a non-finite `number` throws `RangeError`.

## Examples

### Basic Examples

```ts
integerSqrt(10n); // => 3n
integerSqrt(16n); // => 4n
```

### Scope

```ts
integerSqrt(17.9); // => 4n
integerSqrt(12345678901234567890n); // => 3513641828n
```

### Possible Issues

- The result is always the floor. `integerSqrt(10n) ** 2n` is exactly `9n`, one step below the argument, so callers that need a rounded root must round themselves.

### Properties and Relations

```ts
const n = 10n ** 40n - 1n;
const r = integerSqrt(n);
r * r <= n && n < (r + 1n) * (r + 1n); // => true
```

## See Also

[`numeratorDenominator`](../../numeric/a-r/numeratorDenominator.md), [`realExponent`](../../numeric/a-r/realExponent.md), and [`setPrecision`](../../numeric/s/setPrecision.md).
