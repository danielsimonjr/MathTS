# rotateTensor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/sym3.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/sym3.ts)

**Surfaces:** functions export

**Usage**

```ts
rotateTensor(out: KernelOutput, R: KernelInput, I: KernelInput, outOff?: number, ROff?: number, IOff?: number): KernelOutput
```

**See Also:** [`eigSym3`](../a-p/eigSym3.md) · [`parallelAxis`](../a-p/parallelAxis.md)
<!-- END GENERATED -->

Computes `R·I·Rᵀ` for 3x3 column-major matrices, in place.

## Details

- `R` is the rotation and `I` the tensor (for example an inertia tensor); the output is the tensor in the rotated frame.
- Alias-safe: `out` may be the same array as `R` or `I`. No allocation, no throw.
- Symmetry is not checked: a symmetric `I` gives a symmetric result.

## Examples

### Basic Examples

```ts
const rz90 = [0, -1, 0, 1, 0, 0, 0, 0, 1]; // 90° about z, column-major
const i = [1, 0, 0, 0, 2, 0, 0, 0, 3];
const r = rotateTensor([0, 0, 0, 0, 0, 0, 0, 0, 0], rz90, i);
r; // => [2, 0, 0, 0, 1, 0, 0, 0, 3]
```

Rotating about `z` swaps the two in-plane diagonal entries and leaves the `z` axis.

## See Also

[`parallelAxis`](../a-p/parallelAxis.md) shifts the tensor to another point; [`eigSym3`](../a-p/eigSym3.md) gives the principal axes.
