# mat4Invert

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/mat4.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/mat4.ts)

**Surfaces:** functions export

**Usage**

```ts
mat4Invert<T extends KernelOutput>(out: T, m: KernelInput, outOff?: number, mOff?: number): T
```

**See Also:** [`mat3ToQuat`](mat3ToQuat.md) · [`mat4Compose`](mat4Compose.md) · [`mat4Decompose`](mat4Decompose.md) · [`mat4Determinant`](mat4Determinant.md) · [`mat4LookAt`](mat4LookAt.md) · [`mat4Multiply`](mat4Multiply.md) · [`mat4Orthographic`](mat4Orthographic.md) · [`mat4Perspective`](mat4Perspective.md)
<!-- END GENERATED -->

Inverts a 4x4 column-major matrix in place by the adjugate.

## Details

- Input and output are 16-cell flat arrays, column-major; `out` can be the same array as `m`.
- The kernel has **no singular branch**: an exactly singular matrix yields infinite or NaN cells, a nearly singular one large finite cells — check `mat4Determinant` first when the input can be singular (fourJS leaves a singular matrix unchanged; this kernel does not).
- No allocation and no throw.

## Examples

### Basic Examples

```ts
const inv = mat4Invert(
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1]
);
inv; // => [0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 1]
```

### Properties and Relations

```ts
const i4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const inv = mat4Invert([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], i4);
mat4Multiply([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], inv, i4).map(Math.round); // => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
```

## See Also

[`mat4Determinant`](mat4Determinant.md) detects singularity before the invert; [`mat3Inverse`](<../../(root)/l-v/mat3Inverse.md>) is the 3x3 counterpart.
