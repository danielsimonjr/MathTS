# mat4Multiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/mat4.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/mat4.ts)

**Surfaces:** functions export

**Usage**

```ts
mat4Multiply<T extends KernelOutput>(out: T, a: KernelInput, b: KernelInput, outOff?: number, aOff?: number, bOff?: number): T
```

**See Also:** [`mat3ToQuat`](mat3ToQuat.md) · [`mat4Compose`](mat4Compose.md) · [`mat4Decompose`](mat4Decompose.md) · [`mat4Determinant`](mat4Determinant.md) · [`mat4Invert`](mat4Invert.md) · [`mat4LookAt`](mat4LookAt.md) · [`mat4Orthographic`](mat4Orthographic.md) · [`mat4Perspective`](mat4Perspective.md)
<!-- END GENERATED -->

Multiplies two 4x4 column-major matrices in place.

## Details

- Inputs and output are 16-cell flat arrays, column-major (`m[column·4 + row]`).
- The kernel reads all inputs before it writes, so `out` may be the same array as `a` or `b`.
- Row `r` of column `c` is the sum over `k` of `a[r + k·4]·b[c·4 + k]`; allocation-free.
- For the row-major 2-D arrays elsewhere in the package write the transpose, or go through `AffineTransform`.

## Examples

### Basic Examples

```ts
const i4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const p = mat4Multiply([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], i4, i4);
p; // => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
```

## See Also

[`mat4Compose`](mat4Compose.md) builds one transform from position, quaternion and scale; [`mat3Multiply`](<../../(root)/l-v/mat3Multiply.md>) is the 3x3 counterpart.
