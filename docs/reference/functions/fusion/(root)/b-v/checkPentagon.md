# checkPentagon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/checks.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/checks.ts)

**Surfaces:** package root

**Usage**

```ts
checkPentagon(m: ModularCategory): boolean
```

**See Also:** [`centralCharge`](centralCharge.md) · [`centralChargePhase`](centralChargePhase.md) · [`checkHexagon`](checkHexagon.md) · [`checkModularData`](checkModularData.md) · [`verlindeDimension`](verlindeDimension.md)
<!-- END GENERATED -->

Verify associator invertibility and the pentagon identities exactly.

## Details

The algorithm compares the two paths between the fully left- and right-associated products of four simples. The number of paths grows rapidly with the rank.

## Examples

### Basic Examples

```ts
checkPentagon(fibonacciCategory()); // => true
```

### Properties and Relations

Multiplying all associator entries by minus one breaks the pentagon.

```ts
const m = isingCategory();
const F = (...args) => m.F(...args).mul(-1n);
checkPentagon({ ...m, F }); // => false
```
