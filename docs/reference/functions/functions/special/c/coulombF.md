# coulombF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/coulomb.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/coulomb.ts)

**Surfaces:** functions export

**Usage**

```ts
coulombF(L: f64, eta: f64, rho: f64): f64
```

**See Also:** [`coulombFG`](coulombFG.md) · [`coulombG`](coulombG.md)
<!-- END GENERATED -->

Regular Coulomb wave function `F_L(eta, rho)`.

## Details

- DLMF chapter 33. Steed's continued fractions at and above the turning point `rho_tp = eta + sqrt(eta^2 + L(L+1))`; below it a Taylor inward integration. `F_0(0, rho) = sin(rho)`.

## Examples

### Basic Examples

```ts
coulombF(0, 0, 1); // => 0.8414709848078965
```

## See Also

[`coulombG`](coulombG.md), [`coulombFG`](coulombFG.md).
