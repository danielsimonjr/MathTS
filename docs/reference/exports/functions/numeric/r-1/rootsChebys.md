# rootsChebys

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/shifted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/shifted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsChebys(n: number): GaussRule
```

**See Also:** [`rootsGegenbauer`](rootsGegenbauer.md) · [`rootsGenlaguerre`](rootsGenlaguerre.md) · [`rootsHermitenorm`](rootsHermitenorm.md) · [`rootsShChebyt`](rootsShChebyt.md) · [`rootsShChebyu`](../r-2/rootsShChebyu.md) · [`rootsShJacobi`](../r-2/rootsShJacobi.md) · [`rootsShLegendre`](../r-2/rootsShLegendre.md)
<!-- END GENERATED -->

Scaled Chebyshev rule on [-2, 2].

## Details

- `rootsChebys(n)` returns the nodes and weights of the Chebyshev rule of `S_n(x) = U_n(x / 2)`: weight `sqrt(1 - (x / 2)^2)` on `[-2, 2]`, per the SciPy `roots_chebys` convention.

## Examples

### Basic Examples

Three scaled nodes:

```ts
rootsChebys(3).nodes; // => [-1.414213562373095, 1.2246467991473532e-16, 1.4142135623730951]
```

## See Also

[`rootsChebyshevT`](rootsChebyshevT.md)/[`rootsChebyshevU`](rootsChebyshevU.md) carry the [-1, 1] rules, and [`rootsChebyshevC`](rootsChebyshevC.md) the rational-weight variant.
