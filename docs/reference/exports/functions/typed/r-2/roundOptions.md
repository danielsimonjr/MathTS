# roundOptions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/extrema-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/extrema-rounding.ts)

**Surfaces:** functions export

**Usage**

```ts
roundOptions(x: ArrayOpsInput, n = 0, options?: ArrayRoundOptions): NestedValues<number>
```

**See Also:** [`clip`](../c-2/clip.md) · [`dotLeftDivide`](../d-1/dotLeftDivide.md) · [`fmax`](../f-1/fmax.md) · [`fmin`](../f-1/fmin.md) · [`leftDivide`](../l-2/leftDivide.md) · [`maximum`](../m-1/maximum.md) · [`minimum`](../m-1/minimum.md) · [`nanToNum`](../n-1/nanToNum.md)
<!-- END GENERATED -->

Round with MATLAB options: decimal places (default), `'significant'` digits, and a `TieBreaker`.

## Details

- `x` — Scalar or array input.
- `n` — Rounding precision (default 0).
- `options` — `{ significant, tieBreaker }` in the MATLAB sense; mathjs [`round`](../../../arithmetic/arith-dispatch/m-s/round.md) stays untouched.

## Examples

### Basic Examples

```ts
roundOptions(3.14159, 2); // => 3.14
```

## See Also

[`roundSignificant`](roundSignificant.md) fixes the significant-digit mode.
