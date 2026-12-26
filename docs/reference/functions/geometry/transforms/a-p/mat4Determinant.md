# mat4Determinant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/mat4.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/mat4.ts)

**Surfaces:** functions export

**Usage**

```ts
mat4Determinant(m: KernelInput, mOff?: number): number
```

**See Also:** [`mat3ToQuat`](mat3ToQuat.md) · [`mat4Compose`](mat4Compose.md) · [`mat4Decompose`](mat4Decompose.md) · [`mat4Invert`](mat4Invert.md) · [`mat4LookAt`](mat4LookAt.md) · [`mat4Multiply`](mat4Multiply.md) · [`mat4Orthographic`](mat4Orthographic.md) · [`mat4Perspective`](mat4Perspective.md)
<!-- END GENERATED -->

Determinant of the 4x4 column-major matrix, by Laplace expansion over paired 2x2 minors.

## Details

- Input is a 16-cell flat array, column-major (`m[column·4 + row]`); no `out` array — the scalar determinant is the return value.
- The body is small and branch-free so V8 inlines it; the returned double is not boxed.
- The sum order can differ from `Matrix4.determinant` of fourJS and from the determinant inside `mat4Invert` in the last bits.
- No singular value: a singular input just returns `0`.

## Examples

### Basic Examples

```ts
const i4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
mat4Determinant(i4); // => 1
```

### Scope

```ts
const m = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
mat4Determinant(m); // => 0
```

## See Also

[`mat4Invert`](mat4Invert.md) divides by this determinant; [`mat4Determinant`](mat4Determinant.md) pairs with [`mat4Decompose`](mat4Decompose.md) when checking a composed matrix.
