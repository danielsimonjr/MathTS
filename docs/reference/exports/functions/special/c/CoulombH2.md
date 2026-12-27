# CoulombH2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/coulomb-h2.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/coulomb-h2.ts)

**Surfaces:** functions export

**Usage**

```ts
CoulombH2(L: number, eta: number, rho: number): Complex
```

<!-- END GENERATED -->

Incoming Coulomb wave function `H-_L(eta, rho) = G - i F`.

## Details

- Mathematica `CoulombH2`; a `Complex` built from the regular and irregular solutions of the same engine.

## Examples

### Basic Examples

```ts
CoulombH2(0, 0, 1).re; // => 0.5403023058681399
CoulombH2(0, 0, 1).im; // => -0.8414709848078965
```

## See Also

[`coulombFG`](coulombFG.md).
