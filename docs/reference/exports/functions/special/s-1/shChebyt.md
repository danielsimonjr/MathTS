# shChebyt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/shifted-orthopoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/shifted-orthopoly.ts)

**Surfaces:** functions export

**Usage**

```ts
shChebyt(n: number, monic = false): Poly1d
```

**See Also:** [`ZernikeR`](../y-z/ZernikeR.md) · [`shChebyu`](shChebyu.md) · [`shJacobi`](shJacobi.md) · [`shLegendre`](shLegendre.md)
<!-- END GENERATED -->

Shifted Chebyshev polynomial of the first kind `T_n(2x - 1)` as a `Poly1d`.

## Details

- `scipy.special.sh_chebyt`, degree up to 400. The coefficients are computed with exact integer arithmetic, so each one is the double nearest the true value (SciPy multiplies out roots and carries rounding).

## Examples

### Basic Examples

```ts
shChebyt(3).coeffs; // => [32, -48, 18, -1]
```

## See Also

[`evalShChebyt`](../e/evalShChebyt.md).
