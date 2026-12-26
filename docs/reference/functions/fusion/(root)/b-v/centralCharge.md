# centralCharge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/checks.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/checks.ts)

**Surfaces:** package root

**Usage**

```ts
centralCharge(m: ModularCategory): { numerator: number; denominator: number; }
```

**See Also:** [`centralChargePhase`](centralChargePhase.md) · [`checkHexagon`](checkHexagon.md) · [`checkModularData`](checkModularData.md) · [`checkPentagon`](checkPentagon.md) · [`verlindeDimension`](verlindeDimension.md)
<!-- END GENERATED -->

Read the topological central charge modulo eight.

## Details

Match the normalized Gauss sum to an integral power of the distinguished root of unity. The result is a reduced rational with value from zero inclusive to eight exclusive.

## Examples

### Basic Examples

```ts
centralCharge(fibonacciCategory()).numerator; // => 14
centralCharge(fibonacciCategory()).denominator; // => 5
```

### Properties and Relations

The charge of SU(2) at level k is 3k/(k+2).

```ts
centralCharge(su2Category(2)).numerator; // => 3
centralCharge(su2Category(2)).denominator; // => 2
```
