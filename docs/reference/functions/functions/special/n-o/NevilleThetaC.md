# NevilleThetaC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/neville-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/neville-modular.ts)

**Surfaces:** functions export

**Usage**

```ts
NevilleThetaC(z: number, m: number): number
NevilleThetaC(z: number | Complex, m: number): number | Complex
NevilleThetaC(z: number | Complex, m: number): number | Complex
```

**See Also:** [`ModularLambda`](../m-1/ModularLambda.md) · [`NevilleThetaD`](NevilleThetaD.md) · [`NevilleThetaN`](NevilleThetaN.md) · [`NevilleThetaS`](NevilleThetaS.md)
<!-- END GENERATED -->

Neville theta function `theta_c(z | m)`.

## Details

- Wolfram `NevilleThetaC`: one of the four Neville theta functions, expressed through the Jacobi theta series at `q = exp(-pi K(1-m)/K(m))`. `cn(z|m) = theta_c / theta_n`; `m = 0` gives 1.

## Examples

### Basic Examples

```ts
NevilleThetaC(1, 1); // => 1
```

## See Also

[`NevilleThetaS`](NevilleThetaS.md), [`NevilleThetaN`](NevilleThetaN.md).
