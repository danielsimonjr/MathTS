# hurwitzZeta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/hurwitz-eta-bernoulli-euler.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/hurwitz-eta-bernoulli-euler.ts)

**Surfaces:** functions export

**Usage**

```ts
hurwitzZeta(s: number, a: number): number
```

**See Also:** [`dirichletEta`](../d/dirichletEta.md)
<!-- END GENERATED -->

Hurwitz zeta `zeta(s, a) = sum_{k>=0} (k + a)^(-s)`.

## Details

- For `s > 1`, `a > 0`, evaluated by Euler-Maclaurin with Bernoulli correction terms; complex arguments are supported through the complex Hurwitz tail of core.

## Examples

### Basic Examples

```ts
hurwitzZeta(2, 1); // => 1.6449340668482264
hurwitzZeta(2, 2); // => 0.6449340668482265
```

### Properties and Relations

```ts
hurwitzZeta(2, 1) === zetac(4); // => false
```

## See Also

[`dirichletEta`](../d/dirichletEta.md).
