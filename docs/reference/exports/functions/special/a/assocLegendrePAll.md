# assocLegendrePAll

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-values.ts)

**Surfaces:** functions export

**Usage**

```ts
assocLegendrePAll(n: number, m: number, z: number, options?: AssocLegendrePAllOptions): number[][][]
assocLegendrePAll(n: number, m: number, z: Complex, options?: AssocLegendrePAllOptions): Complex[][][]
assocLegendrePAll(n: number, m: number, z: number | Complex, options: AssocLegendrePAllOptions = {}): number[][][] | Complex[][][]
```

**See Also:** [`assocLaguerre`](assocLaguerre.md) · [`evalChebyc`](../e/evalChebyc.md) · [`evalChebys`](../e/evalChebys.md) · [`evalGenlaguerre`](../e/evalGenlaguerre.md) · [`evalHermitenorm`](../e/evalHermitenorm.md) · [`evalShChebyt`](../e/evalShChebyt.md) · [`evalShChebyu`](../e/evalShChebyu.md) · [`evalShJacobi`](../e/evalShJacobi.md)
<!-- END GENERATED -->

Associated Legendre functions `P_n^m(z)` for all degrees `n = 0..N` and orders `m = 0..n`.

## Details

- This is `scipy.special.assoc_legendre_p_all(n, m, z)`: `result[d][j][i + m]` holds the `d`-th derivative of `P_j^i` at `z`, degrees `0 <= j <= n` and orders `-m <= i <= m` (the negative orders sit at the end of the last axis in SciPy). An order above the degree gives 0.
- The `branchCut` option picks the Ferrers (type 2) functions on `|z| <= 1` or the type 3 form on `|z| >= 1`; `norm` multiplies by the spherical normalisation; `diffN` adds derivative rows.

## Examples

### Basic Examples

```ts
assocLegendrePAll(2, 1, 0.3)[0][2][2]; // => -0.8585452812752511
```

## See Also

[`assocLegendreP`](../../typed/a-2/assocLegendreP.md) evaluates one degree and order.
