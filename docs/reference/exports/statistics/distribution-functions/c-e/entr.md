# entr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/scipy-special-aliases.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/scipy-special-aliases.ts)

**Surfaces:** functions export

**Usage**

```ts
entr(x: number): number
entr(x: Float64Array): Float64Array
entr(x: readonly number[]): number[]
```

**See Also:** [`bdtr`](../a-b/bdtr.md) · [`betaincinv`](../a-b/betaincinv.md) · [`chdtri`](chdtri.md) · [`gammainccinv`](../f-k/gammainccinv.md) · [`gammaincinv`](../f-k/gammaincinv.md) · [`gdtr`](../f-k/gdtr.md) · [`gdtrix`](../f-k/gdtrix.md) · [`klDiv`](../f-k/klDiv.md)
<!-- END GENERATED -->

Elementwise entropy function `-x·ln(x)` (`scipy.special.entr` parity).

## Details

- Returns `0` at `x = 0` and `-Infinity` for negative `x`; applies element-wise over arrays.

## Examples

### Basic Examples

```ts
entr([0.5, 1, 0]); // => [0.34657359027997264, 0, 0]
```

## See Also

[`klDiv`](../f-k/klDiv.md) is the relative-entropy form.
