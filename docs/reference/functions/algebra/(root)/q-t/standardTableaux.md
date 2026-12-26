# standardTableaux

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/tableaux.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/tableaux.ts)

**Surfaces:** package root

**Usage**

```ts
standardTableaux(shape: readonly number[]): number[][][]
```

**See Also:** [`hookLengths`](../a-p/hookLengths.md) · [`inverseRsk`](../a-p/inverseRsk.md) · [`kostkaNumber`](../a-p/kostkaNumber.md) · [`littlewoodRichardson`](../a-p/littlewoodRichardson.md) · [`rsk`](rsk.md) · [`schurPolynomial`](schurPolynomial.md) · [`semistandardTableaux`](semistandardTableaux.md) · [`standardTableauCount`](standardTableauCount.md)
<!-- END GENERATED -->

List the standard Young tableaux of a given shape.

## Details

Each filling uses every integer from 1 through the number of cells exactly once. Rows and columns increase strictly. Give positive row lengths in nonincreasing order. Enumeration accepts up to 32 cells and stops with an error above 100,000 search states or 10,000 results.

## Examples

### Basic Examples

```ts
standardTableaux([2, 1]); // => [[[1, 2], [3]], [[1, 3], [2]]]
standardTableaux([]); // => [[]]
```

### Properties and Relations

Use [`standardTableauCount`](standardTableauCount.md) for the cardinality alone. The count remains available for many shapes whose complete list exceeds the enumeration limit.
