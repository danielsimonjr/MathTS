# resample

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/resample.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/resample.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
resample(samples: number[], newRate: number, oldRate?: number | undefined, opts?: ResampleOptions | undefined): number[]
resample(samples: VectorMatrix, newRate: number, oldRate?: number | undefined, opts?: ResampleOptions | undefined): OutputMatrix
```

<!-- END GENERATED -->

Resample a signal to a new rate, by Fourier resampling or anti-aliased polyphase FIR.

## Details

- `samples` — Signal.
- `newRate` — Target rate (or length in the 2-arg form).
- `oldRate`, `opts` — source rate and `{ method: 'linear' | 'poly' }`.

## Examples

### Basic Examples

```ts
resample([1, 2, 3, 4], 2).length; // => 2
```

## See Also

[`hilbertTransform`](../h-3/hilbertTransform.md).
