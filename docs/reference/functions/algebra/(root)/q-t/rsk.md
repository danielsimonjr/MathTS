# rsk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/tableaux.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/tableaux.ts)

**Surfaces:** package root

**Usage**

```ts
rsk(first: readonly number[], second?: readonly number[]): { insertion: number[][]; recording: number[][]; }
```

**See Also:** [`hookLengths`](../a-p/hookLengths.md) · [`inverseRsk`](../a-p/inverseRsk.md) · [`kostkaNumber`](../a-p/kostkaNumber.md) · [`littlewoodRichardson`](../a-p/littlewoodRichardson.md) · [`schurPolynomial`](schurPolynomial.md) · [`semistandardTableaux`](semistandardTableaux.md) · [`standardTableauCount`](standardTableauCount.md) · [`standardTableaux`](standardTableaux.md)
<!-- END GENERATED -->

Apply Robinson–Schensted–Knuth row insertion to a word or sorted biword.

## Details

For a word, the recording tableau tracks positions starting at one. For two rows, pass the top row first and the bottom row second. Their pairs must be sorted lexicographically. Each row accepts up to 4,096 positive safe integers, and row lengths must match.

## Examples

### Basic Examples

```ts
const pair = rsk([3, 1, 2]);
pair.insertion; // => [[1, 2], [3]]
pair.recording; // => [[1, 3], [2]]
```

### Properties and Relations

The recording tableau distinguishes occurrences of a repeated letter.

```ts
const pair = rsk([2, 1, 2]);
inverseRsk(pair.insertion, pair.recording).bottom; // => [2, 1, 2]
```
