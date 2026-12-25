# NeedlemanWunschSimilarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/sequence-alignment.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/sequence-alignment.ts)

**Surfaces:** functions export

**Usage**

```ts
NeedlemanWunschSimilarity(a: string | readonly unknown[], b: string | readonly unknown[], opts?: NeedlemanWunschOptions & { returnAlignment?: false; }): number
NeedlemanWunschSimilarity(a: string | readonly unknown[], b: string | readonly unknown[], opts: NeedlemanWunschOptions & { returnAlignment: true; }): NeedlemanWunschAlignment
```

**See Also:** [`rogersTanimotoDissimilarity`](../r-y/rogersTanimotoDissimilarity.md) · [`russellRaoDissimilarity`](../r-y/russellRaoDissimilarity.md)
<!-- END GENERATED -->

Needleman-Wunsch global alignment score of two sequences (Wolfram name).

## Details

- `NeedlemanWunschSimilarity(a, b, opts?)` computes the largest total score over all alignments of the two whole sequences: with the default scores `matchScore: 1`, `mismatchScore: -1`, `gapPenalty: -1`, the number of matches minus the mismatches and gaps.
- `a` and `b` must both be strings (compared by code point) or both arrays (compared by element value); mixed inputs throw `TypeError`, and an unknown option key throws too.
- `{ returnAlignment: true }` returns `{ score, alignA, alignB }` where `alignA` and `alignB` are the aligned sequences with `null` marking a gap.

## Examples

### Basic Examples

```ts
NeedlemanWunschSimilarity('GATTACA', 'GCATGCU'); // => 0
NeedlemanWunschSimilarity([1, 2, 3], [1, 3]); // => 1
NeedlemanWunschSimilarity('AC', 'ABC', { returnAlignment: true });
// => { score: 1, alignA: ['A', null, 'C'], alignB: ['A', 'B', 'C'] }
```

## See Also

[`rogersTanimotoDissimilarity`](../r-y/rogersTanimotoDissimilarity.md) and [`russellRaoDissimilarity`](../r-y/russellRaoDissimilarity.md) carry the Wolfram names of the boolean dissimilarities.
