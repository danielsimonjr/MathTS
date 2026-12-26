# hermite

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-classical-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-classical-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
hermite(n: number, monic = false): Poly1d
```

**See Also:** [`hermitenorm`](hermitenorm.md) · [`jacobi`](../j/jacobi.md) · [`laguerre`](../l/laguerre.md)
<!-- END GENERATED -->

Physicist's Hermite polynomial `H_n` as a `Poly1d`.

## Details

- `scipy.special.hermite(n)`, degree up to 250. The Gauss nodes live in `rootsHermite`. The power basis is ill-conditioned for a large degree; evaluate high-degree values through the recurrence instead.

## Examples

### Basic Examples

```ts
hermite(3).coeffs; // => [8, 0, -12, 0]
```

## See Also

[`hermitenorm`](hermitenorm.md).
