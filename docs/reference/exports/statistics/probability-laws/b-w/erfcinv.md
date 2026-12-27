# erfcinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/erfinv-erfcx-dawson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/erfinv-erfcx-dawson.ts)

**Surfaces:** functions export

**Usage**

```ts
erfcinv(y: number): number
```

**See Also:** [`dawson`](dawson.md) · [`erfcx`](erfcx.md) · [`erfinv`](erfinv.md)
<!-- END GENERATED -->

Inverse complementary error function: `erfcinv(y)` returns the `x` with `erfc(x) = y`.

## Details

- The argument is restricted to `[0, 2]`; any other input, and `NaN`, return `NaN`.
- `erfcinv(1) = 0`, and `erfcinv(0) = Infinity`, `erfcinv(2) = -Infinity`.
- The complement branch runs the Newton iteration on `ln erfcx(x) - x^2 - ln y`, the log of `erfc`, which stays accurate where `erfc` itself is a small difference of nearly equal numbers.
- A number argument returns a number.

## Examples

### Basic Examples

```ts
erfc(erfcinv(0.3)); // => 0.3
erfcinv(1); // => 0
erfcinv(0.5); // => 0.4769362762044699
```

### Special Values

```ts
erfcinv(0); // => Infinity
erfcinv(2); // => -Infinity
```

## See Also

[`erfinv`](erfinv.md) inverts [`erf`](../../../functions/factories/d-h/erf.md); [`erfcx`](erfcx.md) computes the scaled function the inversion iterates on.
