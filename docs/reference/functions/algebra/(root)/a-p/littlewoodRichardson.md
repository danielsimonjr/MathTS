# littlewoodRichardson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/tableaux.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/tableaux.ts)

**Surfaces:** package root

**Usage**

```ts
littlewoodRichardson(left: readonly number[], right: readonly number[], outer: readonly number[]): bigint
```

**See Also:** [`hookLengths`](hookLengths.md) · [`inverseRsk`](inverseRsk.md) · [`kostkaNumber`](kostkaNumber.md) · [`rsk`](../q-t/rsk.md) · [`schurPolynomial`](../q-t/schurPolynomial.md) · [`semistandardTableaux`](../q-t/semistandardTableaux.md) · [`standardTableauCount`](../q-t/standardTableauCount.md) · [`standardTableaux`](../q-t/standardTableaux.md)
<!-- END GENERATED -->

Compute a Littlewood–Richardson coefficient in a product of two Schur functions.

## Details

The arguments are the two factor partitions and the target partition. Count fillings of the skew shape `outer / left` with weight `right`. Reading each row right to left, from the top down, every prefix must contain at least as many copies of each letter as of the next letter. Each partition can have up to 32 cells. The search stops above 100,000 states.

## Examples

### Basic Examples

```ts
littlewoodRichardson([2, 1], [2, 1], [3, 2, 1]); // => 2n
littlewoodRichardson([1], [1], [2]); // => 1n
```

### Properties and Relations

The target size must equal the sum of the factor sizes.

```ts
littlewoodRichardson([1], [1], [3]); // => 0n
```
