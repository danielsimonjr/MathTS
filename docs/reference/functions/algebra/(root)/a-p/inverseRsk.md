# inverseRsk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/tableaux.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/tableaux.ts)

**Surfaces:** package root

**Usage**

```ts
inverseRsk(insertion: YoungTableau, recording: YoungTableau): { top: number[]; bottom: number[]; }
```

**See Also:** [`hookLengths`](hookLengths.md) · [`kostkaNumber`](kostkaNumber.md) · [`littlewoodRichardson`](littlewoodRichardson.md) · [`rsk`](../q-t/rsk.md) · [`schurPolynomial`](../q-t/schurPolynomial.md) · [`semistandardTableaux`](../q-t/semistandardTableaux.md) · [`standardTableauCount`](../q-t/standardTableauCount.md) · [`standardTableaux`](../q-t/standardTableaux.md)
<!-- END GENERATED -->

Recover a sorted biword from insertion and recording tableaux.

## Details

Both inputs must be semistandard tableaux with the same shape and at most 4,096 cells each. The function works on copies and returns the two rows as `top` and `bottom`.

## Examples

### Basic Examples

```ts
const result = inverseRsk([[1, 2], [3]], [[1, 3], [2]]);
result.top; // => [1, 2, 3]
result.bottom; // => [3, 1, 2]
```

### Properties and Relations

Recover both rows after applying [`rsk`](../q-t/rsk.md) to a sorted biword.

```ts
const pair = rsk([1, 1, 2], [1, 2, 1]);
inverseRsk(pair.insertion, pair.recording); // => { top: [1, 1, 2], bottom: [1, 2, 1] }
```
