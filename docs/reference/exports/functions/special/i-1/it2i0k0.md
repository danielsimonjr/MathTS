# it2i0k0

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-struve-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-struve-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
it2i0k0(x: number): [number, number]
```

**See Also:** [`it2j0y0`](it2j0y0.md) · [`it2struve0`](it2struve0.md) · [`itairy`](itairy.md) · [`iti0k0`](iti0k0.md) · [`itj0y0`](itj0y0.md) · [`itmodstruve0`](../i-2/itmodstruve0.md) · [`itstruve0`](../i-2/itstruve0.md)
<!-- END GENERATED -->

Integrals related to the modified Bessel functions of order 0.

## Details

- Returns `[\u222b_0^x (I_0(t) - 1)/t dt, \u222b_x^\u221e K_0(t)/t dt]`, the SciPy `it2i0k0(x)` pair.
- `x = 0` gives `[0, Infinity]`, because `K_0(t)/t` has its pole at 0. `x < 0` gives `NaN` in the second slot.
- `x = Infinity` gives `[Infinity, 0]`.

## Examples

### Basic Examples

```ts
it2i0k0(1)[0]; // => 0.12897944249456852
it2i0k0(1)[1]; // => 0.2085182909001295
```

## See Also

[`iti0k0`](iti0k0.md), [`it2j0y0`](it2j0y0.md).
