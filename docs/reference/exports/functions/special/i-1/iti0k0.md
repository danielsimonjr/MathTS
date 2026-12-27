# iti0k0

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-struve-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-struve-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
iti0k0(x: number): [number, number]
```

**See Also:** [`it2i0k0`](it2i0k0.md) · [`it2j0y0`](it2j0y0.md) · [`it2struve0`](it2struve0.md) · [`itairy`](itairy.md) · [`itj0y0`](itj0y0.md) · [`itmodstruve0`](../i-2/itmodstruve0.md) · [`itstruve0`](../i-2/itstruve0.md)
<!-- END GENERATED -->

Integrals of the modified Bessel functions of order 0 over `(0, x)`.

## Details

- Returns `[\u222b_0^x I_0(t) dt, \u222b_0^x K_0(t) dt]`, the SciPy `iti0k0(x)` pair.
- The `I_0` integral is a positive power series; the `K_0` integral uses the ascending series below 3 and the tail rule `pi/2 - \u222b_x^\u221e K_0` above.
- `x < 0` negates only the `I_0` integral (`I_0` is even, the extension is odd) and gives `NaN` for the `K_0` integral. `x = Infinity` gives `[Infinity, pi/2]`.

## Examples

### Basic Examples

```ts
iti0k0(1)[0]; // => 1.0865210970235897
iti0k0(1)[1]; // => 1.2425098486237782
```

## See Also

[`itj0y0`](itj0y0.md), [`it2i0k0`](it2i0k0.md).
