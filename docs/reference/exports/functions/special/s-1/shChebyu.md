# shChebyu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/shifted-orthopoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/shifted-orthopoly.ts)

**Surfaces:** functions export

**Usage**

```ts
shChebyu(n: number, monic = false): Poly1d
```

**See Also:** [`ZernikeR`](../y-z/ZernikeR.md) · [`shChebyt`](shChebyt.md) · [`shJacobi`](shJacobi.md) · [`shLegendre`](shLegendre.md)
<!-- END GENERATED -->

Shifted Chebyshev polynomial of the second kind `U_n(2x - 1)` as a `Poly1d`.

## Details

- `scipy.special.sh_chebyu`, degree up to 400.

## Examples

### Basic Examples

```ts
shChebyu(2).coeffs; // => [16, -16, 3]
```

## See Also

[`evalShChebyu`](../e/evalShChebyu.md).
