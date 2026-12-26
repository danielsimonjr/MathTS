# DirichletConvolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/dirichlet-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/dirichlet-series.ts)

**Surfaces:** functions export

**Usage**

```ts
DirichletConvolve(f: string, g: string, n: string, m: string): string
DirichletConvolve(f: string, g: string, n: string, m: number): number
DirichletConvolve(f: string, g: string, n: string, m: string | number): string | number
```

**See Also:** [`DirichletTransform`](DirichletTransform.md) · [`NorlundB`](../n-o/NorlundB.md)
<!-- END GENERATED -->

The Dirichlet convolution over the divisors of a number.

## Details

- `DirichletConvolve(f, g, n, m)` computes the sum of `f(d)*g(m/d)` over the divisors `d` of `m`.
- `m` is a variable name for a symbolic result, or a positive integer for a number.
- Throws a RangeError when the result has no form with the known arithmetic functions.

## Examples

### Basic Examples

```ts
DirichletConvolve('eulerPhi(n)', '1', 'n', 'm'); // => 'm'
DirichletConvolve('moebiusMu(n)', 'n', 'n', 12); // => 4
```

### Properties and Relations

```ts
DirichletConvolve('1', '1', 'n', 12); // => 6
```

## See Also

[`DirichletTransform`](DirichletTransform.md), [`DiscreteConvolve`](DiscreteConvolve.md), `divisorSigma.
