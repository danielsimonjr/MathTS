# DirichletLambda

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/dirichlet-beta-lambda.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/dirichlet-beta-lambda.ts)

**Surfaces:** functions export

**Usage**

```ts
DirichletLambda(s: number): number
DirichletLambda(s: Complex): Complex
DirichletLambda(s: number | Complex): number | Complex
DirichletLambda(s: number | Complex): number | Complex
```

**See Also:** [`DirichletBeta`](DirichletBeta.md)
<!-- END GENERATED -->

Dirichlet lambda function `lambda(s) = sum_{k>=0} 1/(2k+1)^s = (1 - 2^-s) zeta(s)`.

## Details

- Continued to the complex plane except the pole at `s = 1` (Mathematica `DirichletLambda`); real `s` gives a `number`, complex `s` a `Complex`.

## Examples

### Basic Examples

```ts
DirichletLambda(2); // => 1.2337005501361695
```

## See Also

[`DirichletBeta`](DirichletBeta.md), [`hurwitzZeta`](../h-2/hurwitzZeta.md).
