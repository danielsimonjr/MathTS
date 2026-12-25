# medfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/median.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/median.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
medfilt(x: readonly number[] | Float64Array, n?: number, opts?: MedfiltOptions): number[]
medfilt(x: VectorMatrix, n?: number, opts?: MedfiltOptions): OutputMatrix
```

<!-- END GENERATED -->

Median filter with MATLAB [`medfilt1`](../../signal/m-1/medfilt1.md) boundary options.

## Details

- `x` — Signal.
- `n` — Window length (default 3, odd).
- `opts` — `{ padding: 'zeropad' | 'truncate', nanFlag: 'includenan' | 'omitnan' }`.

## Examples

### Basic Examples

```ts
medfilt([1, 5, 2, 8], 3); // => [1, 2, 5, 2]
```

## See Also

[`hilbertTransform`](../h-3/hilbertTransform.md) and the filter family.
