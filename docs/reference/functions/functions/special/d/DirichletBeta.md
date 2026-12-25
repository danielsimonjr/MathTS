# DirichletBeta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/dirichlet-beta-lambda.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/dirichlet-beta-lambda.ts)

**Surfaces:** functions export

**Usage**

```ts
DirichletBeta(s: number): number
DirichletBeta(s: Complex): Complex
DirichletBeta(s: number | Complex): number | Complex
DirichletBeta(s: number | Complex): number | Complex
```

**See Also:** [`DirichletLambda`](DirichletLambda.md)
<!-- END GENERATED -->

Dirichlet beta function `beta(s) = sum_{k>=0} (-1)^k / (2k+1)^s`.

## Details

- Real and complex arguments, the continuation of the alternating series (Mathematica `DirichletBeta`). `beta(1) = pi/4` and `beta(2)` is Catalan's constant.

## Examples

### Basic Examples

```ts
DirichletBeta(1); // => 0.785398163397448
DirichletBeta(2); // => 0.9159655941772187
```

## See Also

[`DirichletLambda`](DirichletLambda.md).
