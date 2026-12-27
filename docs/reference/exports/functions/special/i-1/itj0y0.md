# itj0y0

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-struve-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-struve-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
itj0y0(x: number): [number, number]
```

**See Also:** [`it2i0k0`](it2i0k0.md) · [`it2j0y0`](it2j0y0.md) · [`it2struve0`](it2struve0.md) · [`itairy`](itairy.md) · [`iti0k0`](iti0k0.md) · [`itmodstruve0`](../i-2/itmodstruve0.md) · [`itstruve0`](../i-2/itstruve0.md)
<!-- END GENERATED -->

Integrals of the Bessel functions of order 0 over `(0, x)`.

## Details

- Returns the pair `[\u222b_0^x J_0(t) dt, \u222b_0^x Y_0(t) dt]`, the SciPy `itj0y0(x)` pair.
- `x < 0` gives the negated `J_0` integral and `NaN` for the `Y_0` integral; `x = Infinity` gives `[1, 0]`. `x = 0` gives `[0, 0]`.
- Values under the hood are the order-0 decaying and oscillating tails `K_0` of a complex argument: `H1_0(t) = (2/(pi i)) K_0(-it)` turns the pair into real and imaginary parts of one complex integral, which an ascending series handles below 3 and an exp-sinh tail rule above.

## Examples

### Basic Examples

```ts
itj0y0(1)[0]; // => 0.9197304100897603
itj0y0(1)[1]; // => -0.637069376607423
```

### Possible Issues

```ts
itj0y0(-1)[1]; // => NaN
```

## See Also

[`iti0k0`](iti0k0.md), [`it2j0y0`](it2j0y0.md).
