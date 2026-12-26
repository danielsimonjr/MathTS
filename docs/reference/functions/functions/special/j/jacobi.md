# jacobi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-classical-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-classical-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobi(n: number, alpha: number, beta: number, monic = false): Poly1d
```

**See Also:** [`hermite`](../h-1/hermite.md) · [`hermitenorm`](../h-1/hermitenorm.md) · [`laguerre`](../l/laguerre.md)
<!-- END GENERATED -->

Jacobi polynomial `P_n^(alpha, beta)` as a `Poly1d`.

## Details

- `scipy.special.jacobi(n, alpha, beta)`, orthogonal on `[-1, 1]` with weight `(1-x)^alpha (1+x)^beta`; degree limit 250.

## Examples

### Basic Examples

```ts
jacobi(2, 0.5, 0.5).coeffs; // => [2.5, 0, -0.625]
```

## See Also

[`jacobiP`](jacobiP.md).
