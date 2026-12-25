# it2struve0

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-struve-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-struve-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
it2struve0(x: number): number
```

**See Also:** [`it2i0k0`](it2i0k0.md) · [`it2j0y0`](it2j0y0.md) · [`itairy`](itairy.md) · [`iti0k0`](iti0k0.md) · [`itj0y0`](itj0y0.md) · [`itmodstruve0`](../i-2/itmodstruve0.md) · [`itstruve0`](../i-2/itstruve0.md)
<!-- END GENERATED -->

Integral related to the Struve function of order 0: `\u222b_x^\u221e H_0(t)/t dt`.

## Details

- This is `scipy.special.it2struve0`. `x = 0` gives `pi/2`.
- `x < 0` gives `pi it2struve0(-x)`, that is `PI - it2struve0(-x)`, the analytic continuation across the pole at 0 of the integrand. `x = Infinity` gives `0`.
- For `x >= 3` the tail integral of `Y_0/t` from [\`it2j0y0\`](it2j0y0.md) plus a Laplace integral carries the value; below 3 an alternating power series runs.

## Examples

### Basic Examples

```ts
it2struve0(1); // => 0.9571973506383524
it2struve0(0); // => 1.5707963267948966
```

### Possible Issues

```ts
it2struve0(-1); // => 2.1843953029514407
```

## See Also

[`itstruve0`](../i-2/itstruve0.md), [`it2j0y0`](it2j0y0.md).
