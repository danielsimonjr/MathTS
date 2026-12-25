# DirichletTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/dirichlet-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/dirichlet-series.ts)

**Surfaces:** functions export

**Usage**

```ts
DirichletTransform(f: string, n: string, s: string): string
```

**See Also:** [`DirichletConvolve`](DirichletConvolve.md) · [`NorlundB`](../n-o/NorlundB.md)
<!-- END GENERATED -->

The Dirichlet series of an arithmetic function.

## Details

- `DirichletTransform(f, n, s)` returns the Dirichlet series `sum f(n)/n^s` for `n = 1, 2, ...` as text with `zeta`.
- `f` is a sum of terms `c*n^k*g(n)`, where `g` is `moebiusMu(n)`, `eulerPhi(n)`, `divisorSigma(n, k)`, `liouvilleLambda(n)`, `moebiusMu(n)^2`, `(-1)^n` or `DiscreteDelta(n - 1)`.

## Examples

### Basic Examples

```ts
DirichletTransform('eulerPhi(n)', 'n', 's'); // => 'zeta(s - 1)/zeta(s)'
```

## See Also

[`DirichletConvolve`](DirichletConvolve.md), [`ZTransform`](../t-z/ZTransform.md), `zeta.
