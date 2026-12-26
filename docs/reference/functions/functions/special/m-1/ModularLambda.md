# ModularLambda

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/neville-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/neville-modular.ts)

**Surfaces:** functions export

**Usage**

```ts
ModularLambda(tau: number | Complex): Complex
```

**See Also:** [`NevilleThetaC`](../n-o/NevilleThetaC.md) · [`NevilleThetaD`](../n-o/NevilleThetaD.md) · [`NevilleThetaN`](../n-o/NevilleThetaN.md) · [`NevilleThetaS`](../n-o/NevilleThetaS.md)
<!-- END GENERATED -->

Modular lambda function `lambda(tau) = theta_2(0, q)^4 / theta_3(0, q)^4`.

## Details

- Wolfram `ModularLambda` for `Im tau > 0`; the elliptic parameter `m` for which `i K(1-m)/K(m) = tau`. Scaled modular transformations reduce `tau` into the fundamental domain, each doubling `Im tau` in practice.

## Examples

### Basic Examples

```ts
ModularLambda(new Complex(0, 2)).re; // => 0.029437251522859385
ModularLambda(new Complex(0, 2)).im; // => 0
```

## See Also

[`EllipticNomeQ`](../e/EllipticNomeQ.md).
