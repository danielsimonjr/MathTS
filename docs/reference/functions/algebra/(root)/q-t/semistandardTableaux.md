# semistandardTableaux

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/tableaux.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/tableaux.ts)

**Surfaces:** package root

**Usage**

```ts
semistandardTableaux(shape: readonly number[], alphabet: number): number[][][]
```

**See Also:** [`hookLengths`](../a-p/hookLengths.md) · [`inverseRsk`](../a-p/inverseRsk.md) · [`kostkaNumber`](../a-p/kostkaNumber.md) · [`littlewoodRichardson`](../a-p/littlewoodRichardson.md) · [`rsk`](rsk.md) · [`schurPolynomial`](schurPolynomial.md) · [`standardTableauCount`](standardTableauCount.md) · [`standardTableaux`](standardTableaux.md)
<!-- END GENERATED -->

Enumerate semistandard Young tableaux with a bounded alphabet.

## Details

Entries range from 1 through `alphabet`. Rows increase weakly and columns increase strictly. Supply a nonincreasing partition of at most 32 cells and an alphabet size from 0 to 32. A search above 100,000 states or 10,000 results raises a `RangeError`.

## Examples

### Basic Examples

```ts
semistandardTableaux([2, 1], 2); // => [[[1, 1], [2]], [[1, 2], [2]]]
semistandardTableaux([1, 1, 1], 2); // => []
```

### Properties and Relations

A column of three cells requires at least three distinct letters. To count fillings with a prescribed multiplicity of each letter, use [`kostkaNumber`](../a-p/kostkaNumber.md).
