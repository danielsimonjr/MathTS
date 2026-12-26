# standardTableauCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/tableaux.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/tableaux.ts)

**Surfaces:** package root

**Usage**

```ts
standardTableauCount(shape: readonly number[]): bigint
```

**See Also:** [`hookLengths`](../a-p/hookLengths.md) · [`inverseRsk`](../a-p/inverseRsk.md) · [`kostkaNumber`](../a-p/kostkaNumber.md) · [`littlewoodRichardson`](../a-p/littlewoodRichardson.md) · [`rsk`](rsk.md) · [`schurPolynomial`](schurPolynomial.md) · [`semistandardTableaux`](semistandardTableaux.md) · [`standardTableaux`](standardTableaux.md)
<!-- END GENERATED -->

Count standard Young tableaux exactly without listing the fillings.

## Details

The count is the factorial of the total number of cells divided by the product of the hook lengths. The return type is `bigint`. A shape is a nonincreasing list of positive row lengths totaling at most 4,096 cells.

## Examples

### Basic Examples

```ts
standardTableauCount([3, 2]); // => 5n
standardTableauCount([]); // => 1n
```

### Properties and Relations

For a small shape, compare the formula with a direct count.

```ts
const shape = [3, 2];
standardTableauCount(shape) === BigInt(standardTableaux(shape).length); // => true
```
