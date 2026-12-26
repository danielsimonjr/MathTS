# centralChargePhase

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/checks.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/checks.ts)

**Surfaces:** package root

**Usage**

```ts
centralChargePhase(m: ModularCategory): C
```

**See Also:** [`centralCharge`](centralCharge.md) · [`checkHexagon`](checkHexagon.md) · [`checkModularData`](checkModularData.md) · [`checkPentagon`](checkPentagon.md) · [`verlindeDimension`](verlindeDimension.md)
<!-- END GENERATED -->

Compute the normalized Gauss sum of a modular category.

## Details

Sum the spins weighted by the squared simple dimensions and divide by the total dimension D. The result equals exp(2πic/8).

## Examples

### Basic Examples

```ts
centralChargePhase(cyclicCategory(1)).equals(1n); // => true
```

### Properties and Relations

In the Ising model, the contributions of the two invertible simples cancel.

```ts
const m = isingCategory();
centralChargePhase(m).equals(m.T[1]); // => true
```
