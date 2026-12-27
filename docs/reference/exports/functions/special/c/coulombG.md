# coulombG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/coulomb.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/coulomb.ts)

**Surfaces:** functions export

**Usage**

```ts
coulombG(L: f64, eta: f64, rho: f64): f64
```

**See Also:** [`coulombF`](coulombF.md) · [`coulombFG`](coulombFG.md)
<!-- END GENERATED -->

Irregular Coulomb wave function `G_L(eta, rho)`.

## Details

- Second solution of the Coulomb radial equation with the Wronskian `F'G - FG' = 1`; `G_0(0, rho) = cos(rho)`.

## Examples

### Basic Examples

```ts
coulombG(0, 0, 1); // => 0.5403023058681399
```

## See Also

[`coulombF`](coulombF.md).
