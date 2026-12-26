# NevilleThetaD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/neville-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/neville-modular.ts)

**Surfaces:** functions export

**Usage**

```ts
NevilleThetaD(z: number, m: number): number
NevilleThetaD(z: number | Complex, m: number): number | Complex
NevilleThetaD(z: number | Complex, m: number): number | Complex
```

**See Also:** [`ModularLambda`](../m-1/ModularLambda.md) · [`NevilleThetaC`](NevilleThetaC.md) · [`NevilleThetaN`](NevilleThetaN.md) · [`NevilleThetaS`](NevilleThetaS.md)
<!-- END GENERATED -->

Neville theta function `theta_d(z | m)`.

## Details

- Wolfram `NevilleThetaD`, normalized so `theta_d(0, m) = 1`; `dn(z|m) = theta_d / theta_n`.

## Examples

### Basic Examples

```ts
NevilleThetaD(1, 0); // => 1
```

## See Also

[`NevilleThetaN`](NevilleThetaN.md).
