# standardize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
standardize(x: RealSeq, f1?: (values: number[]) => number, f2?: (values: number[]) => number): number[]
standardize(x: readonly (readonly number[])[], f1?: (values: number[]) => number, f2?: (values: number[]) => number): number[][]
standardize(x: RealSeq | readonly (readonly number[])[], f1?: (values: number[]) => number, f2?: (values: number[]) => number): number[] | number[][]
```

**See Also:** [`buffer`](../b-1/buffer.md) · [`framesig`](../f-3/framesig.md) · [`gaussn`](../g-h/gaussn.md) · [`lcorr`](../l/lcorr.md) · [`onefn`](../n-o/onefn.md) · [`plcorr`](../p-1/plcorr.md) · [`quantize`](../q/quantize.md) · [`shiftdata`](../s-1/shiftdata.md)
<!-- END GENERATED -->

Standardize a vector or matrix columns.

## Details

- `standardize(x, f1?, f2?)` centres and scales a 1-D vector, or the columns of a 2-D matrix, matching the Wolfram `Standardize`.
- The default location is the sample mean and the default scale the **sample** standard deviation (the `n - 1` denominator), unlike `zscore`, which uses the population one.
- `f1` and `f2` replace the location and scale estimators, such as the median and the MAD.

## Examples

### Basic Examples

```ts
standardize([1, 2, 3, 4]); // => [-1.161895003862225, -0.3872983346207417, 0.3872983346207417, 1.161895003862225]
```

### Scope

```ts
standardize([
  [1, 2],
  [3, 4],
]); // => [[-0.7071067811865475, -0.7071067811865475], [0.7071067811865475, 0.7071067811865475]]
```

## See Also

`zscore` standardizes with the population standard deviation.
