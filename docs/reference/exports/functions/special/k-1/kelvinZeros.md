# kelvinZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/kelvin-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/kelvin-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
kelvinZeros(nt: number): KelvinZeros
```

**See Also:** [`kei`](kei.md) · [`keiZeros`](keiZeros.md) · [`keip`](keip.md) · [`keipZeros`](keipZeros.md) · [`ker`](ker.md) · [`kerZeros`](kerZeros.md) · [`kerp`](kerp.md) · [`kerpZeros`](kerpZeros.md)
<!-- END GENERATED -->

The zeros of the eight Kelvin functions of order 0, in the SciPy tuple order.

## Details

- `scipy.special.kelvin_zeros(nt)` expressed as an object: `{ ber, bei, ker, kei, berp, beip, kerp, keip }`, each a list of `nt` zeros.

## Examples

### Basic Examples

```ts
kelvinZeros(1).ber[0]; // => 2.848917820795139
kelvinZeros(1).ker[0]; // => 1.7185429596232318
```

## See Also

[`berZeros`](../b/berZeros.md), [`kerZeros`](kerZeros.md).
