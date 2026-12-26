# checkHexagon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/checks.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/checks.ts)

**Surfaces:** package root

**Usage**

```ts
checkHexagon(m: ModularCategory): boolean
```

**See Also:** [`centralCharge`](centralCharge.md) · [`centralChargePhase`](centralChargePhase.md) · [`checkModularData`](checkModularData.md) · [`checkPentagon`](checkPentagon.md) · [`verlindeDimension`](verlindeDimension.md)
<!-- END GENERATED -->

Verify the hexagon identities for a multiplicity-free braided category.

## Details

The calculation compares paths combining exchange and reassociation for both the original and reverse braidings. It uses exact cyclotomic entries.

## Examples

### Basic Examples

```ts
checkHexagon(fibonacciCategory()); // => true
```

### Properties and Relations

The cyclic order-two model includes a nontrivial associator and still satisfies the hexagons.

```ts
checkHexagon(cyclicCategory(2)); // => true
```
