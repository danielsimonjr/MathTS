# lmbda

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/lambda-riccati-wright.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/lambda-riccati-wright.ts)

**Surfaces:** functions export

**Usage**

```ts
lmbda(v: number, x: number): ValueDerivativeSequence
```

**See Also:** [`logWrightBessel`](logWrightBessel.md) · [`riccatiJn`](../q-r/riccatiJn.md) · [`riccatiYn`](../q-r/riccatiYn.md)
<!-- END GENERATED -->

Jahnke-Emden lambda function `Lambda_v(x) = Gamma(v+1) (x/2)^(-v) J_v(x)` with its derivative, for all orders `v0, v0+1, ..., v`.

## Details

- This is `scipy.special.lmbda(v, x)`: returns `[values, derivatives]`, each of length `floor(v) + 1`, one pair per order from the fractional residue `v0 = v - floor(v)` up to `v`.
- The highest order comes from a downward-stable series plus recurrence; large `x` (above 30) switches to the `lgamma`-scaled J form. The derivative follows `Lambda'_v = -x / (2 (v+1)) Lambda_{v+1}`, which is why the recurrence carries one order more than asked.
- `v` must be a finite number `>= 0`; the result is even in `x`.

## Examples

### Basic Examples

```ts
lmbda(1, 2)[0][0]; // => 0.22389077914123567
lmbda(1, 2)[0][1]; // => 0.5767248077568734
lmbda(1, 2)[1][0]; // => -0.5767248077568734
lmbda(1, 2)[1][1]; // => -0.35283402861563773
```

### Scope

```ts
lmbda(1, 2)[0].length; // => 2
```

## See Also

[`besselJ`](../../typed/b-1/besselJ.md) evaluates the unscaled Bessel function.
