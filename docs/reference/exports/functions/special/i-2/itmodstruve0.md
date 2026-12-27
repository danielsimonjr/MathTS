# itmodstruve0

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-struve-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-struve-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
itmodstruve0(x: number): number
```

**See Also:** [`it2i0k0`](../i-1/it2i0k0.md) · [`it2j0y0`](../i-1/it2j0y0.md) · [`it2struve0`](../i-1/it2struve0.md) · [`itairy`](../i-1/itairy.md) · [`iti0k0`](../i-1/iti0k0.md) · [`itj0y0`](../i-1/itj0y0.md) · [`itstruve0`](itstruve0.md)
<!-- END GENERATED -->

Integral of the modified Struve function of order 0: `\u222b_0^x L_0(t) dt`.

## Details

- This is `scipy.special.itmodstruve0`. The result is even in `x` and grows fast: all terms of the positive power series have the same sign.
- `x = 0` gives `0`; `x = Infinity` gives `Infinity`.

## Examples

### Basic Examples

```ts
itmodstruve0(1); // => 0.3364726286440384
```

## See Also

[`itstruve0`](itstruve0.md).
