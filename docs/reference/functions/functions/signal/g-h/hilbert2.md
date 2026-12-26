# hilbert2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/transforms/hilbert-2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/transforms/hilbert-2d.ts)

**Surfaces:** functions export

**Usage**

```ts
hilbert2(x: readonly (readonly number[])[] | readonly number[], nOrOpts?: number | readonly [number, number] | Hilbert2Options, axes?: readonly [number, number]): Complex[][]
hilbert2(x: unknown, nOrOpts?: number | readonly [number, number] | Hilbert2Options, axes?: readonly [number, number]): unknown[]
```

<!-- END GENERATED -->

Analytic signal of a real 2-D array.

## Details

- `hilbert2(x, nOrOpts?)` keeps the quadrant of the spectrum where both frequencies are non-negative: the positive frequencies double per axis and the negative and Nyquist frequencies clear, matching `scipy.signal.hilbert2`.
- The default uses the input shape. Pass a length or `[rows, columns]` to pad or truncate the transformed axes. The options form accepts `{ N, axes }`, with `axes` defaulting to the last two dimensions.

## Examples

### Basic Examples

```ts
const analytic = hilbert2([
  [0, 1, 0, -1],
  [0, 1, 0, -1],
]);
analytic[0].map((z) => z.re); // => [0, 1, 0, -1]
analytic[0].map((z) => z.im); // => [-1, 0, 1, 0]
```

## See Also

[`hilbert`](hilbert.md) is the 1-D analytic signal.
