# hermitenorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-classical-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-classical-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
hermitenorm(n: number, monic = false): Poly1d
```

**See Also:** [`hermite`](hermite.md) · [`jacobi`](../j/jacobi.md) · [`laguerre`](../l/laguerre.md)
<!-- END GENERATED -->

Probabilist's Hermite polynomial `He_n` as a `Poly1d`.

## Details

- `scipy.special.hermitenorm(n)`, monic, orthogonal with the weight `exp(-x^2/2)`. Degree limit 250.

## Examples

### Basic Examples

```ts
hermitenorm(3).coeffs; // => [1, 0, -3, 0]
```

## See Also

[`hermite`](hermite.md).
