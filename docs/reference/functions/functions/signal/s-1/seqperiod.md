# seqperiod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/change-detection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/change-detection.ts)

**Surfaces:** functions export

**Usage**

```ts
seqperiod(x: SignalInput, tol = 1e-10): SeqperiodResult
```

**See Also:** [`cusum`](../c-3/cusum.md) · [`findchangepts`](../f-1/findchangepts.md) · [`zerocrossrate`](../z/zerocrossrate.md)
<!-- END GENERATED -->

Period of a sequence.

## Details

- `seqperiod(x, tol?)` returns `{ period, count }` for the smallest `p` whose samples agree with `x[i + p]` within `tol` (default `1e-10`), matching MATLAB `seqperiod`.
- `count` is `x.length / period` and can be fractional when the sequence does not hold a whole number of periods.

## Examples

### Basic Examples

```ts
seqperiod([1, 2, 1, 2, 1]); // => { period: 2, count: 2.5 }
```

## See Also

[`finddelay`](../f-1/finddelay.md) aligns two sequences instead of comparing one with itself.
