# dirichletEta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/hurwitz-eta-bernoulli-euler.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/hurwitz-eta-bernoulli-euler.ts)

**Surfaces:** functions export

**Usage**

```ts
dirichletEta(s: number): number
```

**See Also:** [`hurwitzZeta`](../h-2/hurwitzZeta.md)
<!-- END GENERATED -->

Dirichlet eta function `eta(s) = (1 - 2^(1-s)) zeta(s)`.

## Details

- All real `s`: Borwein's alternating-series algorithm for `s >= 0` and the functional equation of `zeta` for `s < 0`, where the alternating series cancels. `eta(1) = ln 2`, and the pole of `zeta` at 1 is removed.

## Examples

### Basic Examples

```ts
dirichletEta(1); // => 0.6931471805599453
dirichletEta(2); // => 0.8224670334241134
```

## See Also

[`hurwitzZeta`](../h-2/hurwitzZeta.md).
