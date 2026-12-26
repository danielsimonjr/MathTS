# itstruve0

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-struve-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-struve-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
itstruve0(x: number): number
```

**See Also:** [`it2i0k0`](../i-1/it2i0k0.md) · [`it2j0y0`](../i-1/it2j0y0.md) · [`it2struve0`](../i-1/it2struve0.md) · [`itairy`](../i-1/itairy.md) · [`iti0k0`](../i-1/iti0k0.md) · [`itj0y0`](../i-1/itj0y0.md) · [`itmodstruve0`](itmodstruve0.md)
<!-- END GENERATED -->

Integral of the Struve function of order 0: `\u222b_0^x H_0(t) dt`.

## Details

- This is `scipy.special.itstruve0`. The result is even in `x`, because `H_0` is even.
- For `x >= 3` the value is the `Y_0` integral of [\`itj0y0\`](../i-1/itj0y0.md) plus a Laplace integral (DLMF 11.5.2), evaluated by a trapezoid rule in the logarithm; below 3 a power series with alternating signs runs.
- `x = Infinity` gives `Infinity`.

## Examples

### Basic Examples

```ts
itstruve0(1); // => 0.3010904267080555
```

## See Also

[`it2struve0`](../i-1/it2struve0.md), [`itmodstruve0`](itmodstruve0.md).
