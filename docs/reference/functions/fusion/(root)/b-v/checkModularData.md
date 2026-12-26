# checkModularData

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/checks.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/checks.ts)

**Surfaces:** package root

**Usage**

```ts
checkModularData(m: ModularCategory): boolean
```

**See Also:** [`centralCharge`](centralCharge.md) · [`centralChargePhase`](centralChargePhase.md) · [`checkHexagon`](checkHexagon.md) · [`checkPentagon`](checkPentagon.md) · [`verlindeDimension`](verlindeDimension.md)
<!-- END GENERATED -->

Check the modular relations of S and T using exact arithmetic.

## Details

The checks cover unitarity, symmetry of S, charge conjugation, the Gauss phase relation and the integral fusion coefficients recovered through simultaneous diagonalization.

## Examples

### Basic Examples

```ts
checkModularData(isingCategory()); // => true
```

### Properties and Relations

Replacing the nontrivial Fibonacci twist by one breaks the modular relations.

```ts
const m = fibonacciCategory();
checkModularData({ ...m, T: [m.T[0], m.T[0]] }); // => false
```
