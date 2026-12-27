# NevilleThetaN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/neville-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/neville-modular.ts)

**Surfaces:** functions export

**Usage**

```ts
NevilleThetaN(z: number, m: number): number
NevilleThetaN(z: number | Complex, m: number): number | Complex
NevilleThetaN(z: number | Complex, m: number): number | Complex
```

**See Also:** [`ModularLambda`](../m-1/ModularLambda.md) · [`NevilleThetaC`](NevilleThetaC.md) · [`NevilleThetaD`](NevilleThetaD.md) · [`NevilleThetaS`](NevilleThetaS.md)
<!-- END GENERATED -->

Neville theta function `theta_n(z | m)`, the common denominator of `sn`, `cn` and `dn`.

## Details

- Wolfram `NevilleThetaN`; at `m = 1` it reduces to the hyperbolic functions, `theta_n(z | 1) = cosh(z)`.

## Examples

### Basic Examples

```ts
NevilleThetaN(1, 1); // => 1.5430806348152437
```

## See Also

[`NevilleThetaC`](NevilleThetaC.md), [`NevilleThetaD`](NevilleThetaD.md).
