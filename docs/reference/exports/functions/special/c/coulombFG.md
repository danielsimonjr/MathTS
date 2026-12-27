# coulombFG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/coulomb.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/coulomb.ts)

**Surfaces:** functions export

**Usage**

```ts
coulombFG(L: f64, eta: f64, rho: f64): CoulombFG
```

**See Also:** [`coulombF`](coulombF.md) · [`coulombG`](coulombG.md)
<!-- END GENERATED -->

Both Coulomb wave functions and their derivatives at a point.

## Details

- Returns `{ F, Fp, G, Gp }` for `L >= 0`, the real Sommerfeld parameter `eta` and `rho > 0`, computed together so the Wronskian holds.

## Examples

### Basic Examples

```ts
coulombFG(0, 0, 1).F; // => 0.8414709848078966
coulombFG(0, 0, 1).G; // => 0.5403023058681399
```

### Possible Issues

```ts
coulombFG(0, 0, 1).Fp; // => 0.5403023058681398
```

## See Also

[`coulombF`](coulombF.md), [`CoulombH2`](CoulombH2.md).
