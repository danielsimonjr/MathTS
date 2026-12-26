# EllipticNomeQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/modular-theta-nome.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/modular-theta-nome.ts)

**Surfaces:** functions export

**Usage**

```ts
EllipticNomeQ(m: number | Complex): number | Complex
```

**See Also:** [`DedekindEta`](../d/DedekindEta.md) · [`EllipticThetaPrime`](EllipticThetaPrime.md)
<!-- END GENERATED -->

Elliptic nome `q(m) = exp(-pi K(1 - m)/K(m))`.

## Details

- Mathematica `EllipticNomeQ`: real `m <= 1` gives a number; real `m > 1` or complex `m` gives a `Complex`, the continuation of the nome.

## Examples

### Basic Examples

```ts
EllipticNomeQ(0.5); // => 0.04321391826377226
```

## See Also

[`EllipticTheta`](EllipticTheta.md), [`ModularLambda`](../m-1/ModularLambda.md).
