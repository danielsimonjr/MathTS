# maxLenSeq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/overlap-mls.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/overlap-mls.ts)

**Surfaces:** functions export

**Usage**

```ts
maxLenSeq(nbits: number, opts: MaxLenSeqOptions = {}): MaxLenSeqResult
```

**See Also:** [`KaiserBesselWindow`](../k/KaiserBesselWindow.md) · [`checkCOLA`](../c-1/checkCOLA.md) · [`checkNOLA`](../c-1/checkNOLA.md)
<!-- END GENERATED -->

Generate a maximum length sequence.

## Details

- `maxLenSeq(nbits, opts?)` runs a feedback shift register and returns `{ seq, state }`: the sequence of 0 and 1, and the final state, which continues the sequence as the next `state`.
- One period has `2^nbits - 1` samples; `length` caps the number of samples (default one period).
- `taps` names the feedback positions (default: a primitive polynomial for `nbits` in 2 to 32); a repeated tap counts once, as in SciPy.
- `state` is the initial register (default all ones, and never all zeros).

## Examples

### Basic Examples

```ts
maxLenSeq(4).seq; // => [1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 0, 0]
```

## See Also

[`checkCOLA`](../c-1/checkCOLA.md) and [`checkNOLA`](../c-1/checkNOLA.md) check the other measurement windows.
