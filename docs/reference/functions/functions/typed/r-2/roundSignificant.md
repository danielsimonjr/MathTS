# roundSignificant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/extrema-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/extrema-rounding.ts)

**Surfaces:** functions export

**Usage**

```ts
roundSignificant(x: ArrayOpsInput, n: number, options?: Pick<ArrayRoundOptions, 'tieBreaker'>): NestedValues<number>
```

**See Also:** [`clip`](../c-2/clip.md) · [`dotLeftDivide`](../d-1/dotLeftDivide.md) · [`fmax`](../f-1/fmax.md) · [`fmin`](../f-1/fmin.md) · [`leftDivide`](../l-2/leftDivide.md) · [`maximum`](../m-1/maximum.md) · [`minimum`](../m-1/minimum.md) · [`nanToNum`](../n-1/nanToNum.md)
<!-- END GENERATED -->

Round to `n` significant digits (MATLAB `round(x, n, 'significant')`).

## Details

- `x` — Scalar or array input.
- `n` — Significant-digit count.

## Examples

### Basic Examples

```ts
roundSignificant(3.14159, 3); // => 3.14
roundSignificant(1234.5678, 2); // => 1200
```

## See Also

[`roundOptions`](roundOptions.md) rounds to decimal places.
