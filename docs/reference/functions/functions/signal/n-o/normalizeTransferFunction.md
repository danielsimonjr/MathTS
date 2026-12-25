# normalizeTransferFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/partial-fractions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/partial-fractions.ts)

**Surfaces:** functions export

**Usage**

```ts
normalizeTransferFunction(b: RealVec, a: RealVec): NormalizedTransferFunction<number[]>
normalizeTransferFunction(b: readonly (readonly number[])[], a: RealVec): NormalizedTransferFunction<number[][]>
normalizeTransferFunction(b: RealVec | readonly (readonly number[])[], a: RealVec): NormalizedTransferFunction<number[]> | NormalizedTransferFunction<number[][]>
```

**See Also:** [`invres`](../i-3/invres.md) · [`invresz`](../i-3/invresz.md) · [`uniqueRoots`](../u-v/uniqueRoots.md)
<!-- END GENERATED -->

Normalize a transfer function.

## Details

- `normalizeTransferFunction(b, a)` scales `b` and `a` by `a[0]` after dropping the leading zeros of `a` (SciPy `normalize`).
- `normalize` is the vector normalization of the statistics domain, so this is the transfer-function name of it.

## Examples

### Basic Examples

```ts
normalizeTransferFunction([1, 2], [2, 1]).b; // => [0.5, 1]
```

## See Also

[`eqtflength`](../e/eqtflength.md) equalizes the lengths first.
