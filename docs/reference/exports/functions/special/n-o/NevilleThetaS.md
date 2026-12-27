# NevilleThetaS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/neville-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/neville-modular.ts)

**Surfaces:** functions export

**Usage**

```ts
NevilleThetaS(z: number, m: number): number
NevilleThetaS(z: number | Complex, m: number): number | Complex
NevilleThetaS(z: number | Complex, m: number): number | Complex
```

**See Also:** [`ModularLambda`](../m-1/ModularLambda.md) · [`NevilleThetaC`](NevilleThetaC.md) · [`NevilleThetaD`](NevilleThetaD.md) · [`NevilleThetaN`](NevilleThetaN.md)
<!-- END GENERATED -->

Neville theta function `theta_s(z | m)`.

## Details

- Wolfram `NevilleThetaS`; `sn(z|m) = theta_s / theta_n`, and `theta_s(z | 1) = sinh(z)`.

## Examples

### Basic Examples

```ts
NevilleThetaS(1, 1); // => 1.1752011936438014
```

## See Also

[`NevilleThetaN`](NevilleThetaN.md), [`NevilleThetaC`](NevilleThetaC.md).
