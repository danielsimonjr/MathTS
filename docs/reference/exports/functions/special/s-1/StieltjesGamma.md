# StieltjesGamma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/zeta-constants-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/zeta-constants-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
StieltjesGamma(n: number, a: number = 1): number
```

**See Also:** [`PrimeZetaP`](../p/PrimeZetaP.md) · [`ZetaZero`](../y-z/ZetaZero.md)
<!-- END GENERATED -->

Stieltjes constant `gamma_n`, or the generalized one `gamma_n(a)` of the Hurwitz zeta.

## Details

- The Laurent coefficients of `zeta(s, a)` at `s = 1`: `zeta(s, a) = 1/(s-1) + sum (-1)^n/n! gamma_n(a) (s-1)^n` (Mathematica `StieltjesGamma[n]` / `StieltjesGamma[n, a]`).
- At `a = 1` the first 21 values are pinned doubles; a different `a`, or `n >= 21`, is computed by the Hermite-style integral representation with a shift recursion.
- `n` must be a non-negative integer up to 100; `a` must be positive.

## Examples

### Basic Examples

```ts
StieltjesGamma(0); // => 0.5772156649015329
StieltjesGamma(1); // => -0.07281584548367673
```

### Scope

```ts
StieltjesGamma(3, 2); // => 0.0020538344203032965
```

## See Also

[`ZetaZero`](../y-z/ZetaZero.md).
