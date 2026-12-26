# verlindeDimension

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/checks.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/checks.ts)

**Surfaces:** package root

**Usage**

```ts
verlindeDimension(m: ModularCategory, genus: number, points?: readonly number[]): bigint
```

**See Also:** [`centralCharge`](centralCharge.md) · [`centralChargePhase`](centralChargePhase.md) · [`checkHexagon`](checkHexagon.md) · [`checkModularData`](checkModularData.md) · [`checkPentagon`](checkPentagon.md)
<!-- END GENERATED -->

Calculate the exact dimension of a surface state space.

## Details

Genus and number of marked points may each be at most 128. The point labels index rows of the normalized S matrix. The resulting dimension is a nonnegative bigint.

## Examples

### Basic Examples

```ts
verlindeDimension(fibonacciCategory(), 2); // => 5n
```

### Properties and Relations

Four σ particles on the sphere have two independent fusion paths to the unit.

```ts
verlindeDimension(isingCategory(), 0, [1, 1, 1, 1]); // => 2n
```
