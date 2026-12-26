# erfcx

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/erfinv-erfcx-dawson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/erfinv-erfcx-dawson.ts)

**Surfaces:** functions export

**Usage**

```ts
erfcx(x: number): number
erfcx(x: Complex): Complex
```

**See Also:** [`dawson`](dawson.md) · [`erfcinv`](erfcinv.md) · [`erfinv`](erfinv.md)
<!-- END GENERATED -->

Scaled complementary error function `erfcx(x) = exp(x^2) * erfc(x)`.

## Details

- The scaling keeps the decay of `erfc` computable: for large `x`, `erfcx(x) ~ 1/(sqrt(pi) * x)`, while `exp(x^2) * erfc(x)` would round `erfc` to zero long before.
- A `number` input returns a `number`; a `Complex` input returns a `Complex`.
- Every other input type throws a `TypeError` with the received type name; there is no array dispatch.

## Examples

### Basic Examples

```ts
erfcx(0); // => 1
erfcx(1); // => 0.42758357615580705
erfcx(20); // => 0.0281743487411
```

### Recovering `erfc`

```ts
erfcx(1) * Math.exp(-1); // => 0.15729920705028505
erfc(1); // => 0.15729920705028513
```

### Possible Issues

At 30 the unscaled tail rounds to zero. Evaluating the scaled function directly still gives a finite positive value.

```ts
erfc(30); // => 0
erfcx(30); // => 0.018795888861416754
```

## See Also

[`erfcinv`](erfcinv.md) iterates on this function; [`erfc`](erfc.md) is the unscaled form.
