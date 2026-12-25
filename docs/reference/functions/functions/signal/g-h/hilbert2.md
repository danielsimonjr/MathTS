# hilbert2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms/hilbert-2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms/hilbert-2d.ts)

**Surfaces:** functions export

**Usage**

```ts
hilbert2(x: readonly (readonly number[])[] | readonly number[], nOrOpts?: number | readonly [number, number] | Hilbert2Options, axes?: readonly [number, number]): Complex[][]
hilbert2(x: unknown, nOrOpts?: number | readonly [number, number] | Hilbert2Options, axes?: readonly [number, number]): unknown[]
hilbert2(x: unknown, nOrOpts?: number | readonly [number, number] | Hilbert2Options, axes?: readonly [number, number]): unknown[]
```

<!-- END GENERATED -->

Analytic signal of a real 2-D array.

## Details

- `hilbert2(x, nOrOpts?)` keeps the quadrant of the spectrum where both frequencies are non-negative: the positive frequencies double per axis and the negative and Nyquist frequencies clear, matching `scipy.signal.hilbert2`.
- The shape of the input is kept; `n` (a number or `[rows, columns]`) zero-pads the transform, and `axes` picks the axes.

## Examples

### Basic Examples

```ts
hilbert2([
  [0, 1, 0, -1],
  [0, 1, 0, -1],
]).length; // => 2
```

## See Also

[`hilbert`](hilbert.md) is the 1-D analytic signal.
