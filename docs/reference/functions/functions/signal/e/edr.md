# edr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/correlation/edit-distance.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/correlation/edit-distance.ts)

**Surfaces:** functions export

**Usage**

```ts
edr(x: unknown, y: unknown, tol: number, opts?: EdrOptions): EdrResult
```

**See Also:** [`findsignal`](../f-2/findsignal.md)
<!-- END GENERATED -->

Edit distance on real signals.

## Details

- `edr(x, y, tol, opts?)` returns the smallest number of insertions, deletions and substitutions that make the signals equal, where two samples are equal when their distance is at most `tol`.
- The result is `{ distance, ix, iy }`: the number of edits and the warping path into each signal (0-based).
- The distance between samples is `|x - y|` for 1-D signals; a metric option of `dtw` measures the samples of a matrix with one channel per row.
- The path can start with deletions, which count one each.

## Examples

### Basic Examples

```ts
edr([1, 2, 3], [1, 2, 9, 3], 0.1).distance; // => 1
```

## See Also

[`dtw`](../d-2/dtw.md) sums a cost instead of counting edits, and [`findsignal`](../f-2/findsignal.md) searches with this distance as an option.
