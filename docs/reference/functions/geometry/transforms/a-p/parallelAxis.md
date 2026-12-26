# parallelAxis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/sym3.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/sym3.ts)

**Surfaces:** functions export

**Usage**

```ts
parallelAxis(out: KernelOutput, I: KernelInput, mass: number, offset: KernelInput, outOff?: number, IOff?: number, offsetOff?: number): KernelOutput
```

**See Also:** [`eigSym3`](eigSym3.md) · [`rotateTensor`](../q-t/rotateTensor.md)
<!-- END GENERATED -->

Shifts an inertia tensor from the centre of mass to a point at offset `d` (Steiner's theorem).

## Details

- Computes `I + m·(|d|²·E − d·dᵀ)` in place; the result is symmetric when `I` is.
- The sign of `offset` does not change the result; alias-safe: `out` may be the same array as `I`.
- No allocation, no throw.

## Examples

### Basic Examples

```ts
const i = [1, 0, 0, 0, 2, 0, 0, 0, 3];
parallelAxis([0, 0, 0, 0, 0, 0, 0, 0, 0], i, 2, [1, 0, 0]); // 2 units along x
// => [1, 0, 0, 0, 4, 0, 0, 0, 5]
```

Offsetting along `x` adds `m·d² = 8` to the `y` and `z` axes and leaves the `x` axis.

## See Also

[`rotateTensor`](../q-t/rotateTensor.md) turns the tensor into another frame; [`eigSym3`](eigSym3.md) gives the principal axes and moments.
