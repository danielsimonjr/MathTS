# DedekindEta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/modular-theta-nome.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/modular-theta-nome.ts)

**Surfaces:** functions export

**Usage**

```ts
DedekindEta(tau: Complex): Complex
```

**See Also:** [`EllipticNomeQ`](../e/EllipticNomeQ.md) · [`EllipticThetaPrime`](../e/EllipticThetaPrime.md)
<!-- END GENERATED -->

Dedekind eta function `eta(tau)`.

## Details

- `q^(1/24) prod (1 - q^n)` with `q = exp(2 pi i tau)`; complex `tau`, `Im tau > 0`. A purely imaginary `tau` gives a real result.

## Examples

### Basic Examples

```ts
DedekindEta(new Complex(0, 1)).re; // => 0.7682254223260567
DedekindEta(new Complex(0, 1)).im; // => 0
```

## See Also

[`EllipticNomeQ`](../e/EllipticNomeQ.md).
