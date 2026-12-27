# PrimeZetaP

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/zeta-constants-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/zeta-constants-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
PrimeZetaP(s: number): number
```

**See Also:** [`StieltjesGamma`](../s-1/StieltjesGamma.md) · [`ZetaZero`](../y-z/ZetaZero.md)
<!-- END GENERATED -->

Prime zeta function `P(s) = sum over the primes p of p^(-s)`.

## Details

- Valid for `s > 1`, where the series converges. The value comes from Moebius inversion: `P(s) = sum_{k>=1} (mu(k)/k) ln zeta(k s)`, with `ln zeta` formed through `log1p` of the Hurwitz tail so large `k s` loses no precision.

## Examples

### Basic Examples

```ts
PrimeZetaP(2); // => 0.45224742004106555
PrimeZetaP(3); // => 0.17476263929944355
```

## See Also

[`StieltjesGamma`](../s-1/StieltjesGamma.md).
