# hookLengths

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/tableaux.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/tableaux.ts)

**Surfaces:** package root

**Usage**

```ts
hookLengths(shape: readonly number[]): number[][]
```

**See Also:** [`inverseRsk`](inverseRsk.md) · [`kostkaNumber`](kostkaNumber.md) · [`littlewoodRichardson`](littlewoodRichardson.md) · [`rsk`](../q-t/rsk.md) · [`schurPolynomial`](../q-t/schurPolynomial.md) · [`semistandardTableaux`](../q-t/semistandardTableaux.md) · [`standardTableauCount`](../q-t/standardTableauCount.md) · [`standardTableaux`](../q-t/standardTableaux.md)
<!-- END GENERATED -->

Compute the hook length at every cell of a Young diagram.

## Details

Supply positive row lengths in nonincreasing order, starting at the top. Each hook counts its own cell, the cells to its right and the cells below in its column. The result follows the input shape. The empty partition is valid, and the diagram may have up to 4,096 cells.

## Examples

### Basic Examples

```ts
hookLengths([3, 2]); // => [[4, 3, 1], [2, 1]]
hookLengths([]); // => []
```

### Properties and Relations

For shape `[3, 2]`, the product of the hooks is 24. Dividing 5! by 24 gives the five fillings counted by [`standardTableauCount`](../q-t/standardTableauCount.md).
