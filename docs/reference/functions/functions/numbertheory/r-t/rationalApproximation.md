# rationalApproximation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/rationals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/rationals.ts)

**Surfaces:** functions export

**Usage**

```ts
rationalApproximation(x: number | bigint | Fraction, dx = 1e-4): Fraction
```

**See Also:** [`fromContinuedFraction`](../f-h/fromContinuedFraction.md) · [`rat`](rat.md) · [`rats`](rats.md)
<!-- END GENERATED -->

Find the simplest rational within a tolerance of a real value.

## Details

- `rationalApproximation(x, dx)` returns the `Fraction` with smallest positive denominator within `dx` of `x`, computed by Stern–Brocot interval narrowing.
- The default `dx` is `1e-4`; `dx = 0` returns the exact rational value of `x`, including the exact dyadic rational of a binary64 number.
- It accepts a number, bigint, or `Fraction`; non-finite `x` or a negative tolerance throws `RangeError`.

## Examples

### Basic Examples

```ts
rationalApproximation(Math.PI, 0.01).toString(); // => "3.(142857)"
rationalApproximation(Math.PI, 1e-6).toString(); // => "3.(1415929203539823008849557522123893805309734513274336283185840707964601769911504424778761061946902654867256637168)"
```

### Scope

```ts
rationalApproximation(0.5, 0).toString(); // => "0.5"
rationalApproximation(0.333333333, 1e-6).toString(); // => "0.(3)"
```

## See Also

[`rat`](rat.md) for the MATLAB-style result with partial quotients and [`continuedFraction`](../c-e/continuedFraction.md) for the underlying expansion.
