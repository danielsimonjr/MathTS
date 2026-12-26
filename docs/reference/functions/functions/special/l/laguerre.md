# laguerre

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-classical-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-classical-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
laguerre(n: number, monic = false): Poly1d
```

**See Also:** [`hermite`](../h-1/hermite.md) · [`hermitenorm`](../h-1/hermitenorm.md) · [`jacobi`](../j/jacobi.md)
<!-- END GENERATED -->

Laguerre polynomial `L_n` as a `Poly1d`.

## Details

- `scipy.special.laguerre(n)`, orthogonal on `[0, Infinity)` with the weight `exp(-x)`; degree limit 170.

## Examples

### Basic Examples

```ts
laguerre(2).coeffs; // => [0.5, -2, 1]
```

## See Also

[`genlaguerre`](../f-g/genlaguerre.md).
