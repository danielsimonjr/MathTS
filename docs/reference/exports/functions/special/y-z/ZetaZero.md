# ZetaZero

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/zeta-constants-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/zeta-constants-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
ZetaZero(k: number): Complex
```

**See Also:** [`PrimeZetaP`](../p/PrimeZetaP.md) · [`StieltjesGamma`](../s-1/StieltjesGamma.md)
<!-- END GENERATED -->

The imaginary part-ordered zeros `1/2 +- i t_k` of the Riemann zeta function on the critical line.

## Details

- `ZetaZero(k)` returns the `k`-th zero with a positive imaginary part, `0.5 + i t_k` (Mathematica `ZetaZero[k]`).
- A `Complex` value is always returned.

## Examples

### Basic Examples

```ts
ZetaZero(1).re; // => 0.5
ZetaZero(1).im; // => 14.134725141734702
```

### Scope

```ts
ZetaZero(2).im; // => 21.02203963877156
```

## See Also

[`riemannXi`](../q-r/riemannXi.md), [`riemannSiegelTheta`](../q-r/riemannSiegelTheta.md).
