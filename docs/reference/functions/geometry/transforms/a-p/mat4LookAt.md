# mat4LookAt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/mat4.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/mat4.ts)

**Surfaces:** functions export

**Usage**

```ts
mat4LookAt<T extends KernelOutput>(out: T, eye: KernelInput, target: KernelInput, up: KernelInput, outOff?: number, eyeOff?: number, targetOff?: number, upOff?: number): T
```

**See Also:** [`mat3ToQuat`](mat3ToQuat.md) · [`mat4Compose`](mat4Compose.md) · [`mat4Decompose`](mat4Decompose.md) · [`mat4Determinant`](mat4Determinant.md) · [`mat4Invert`](mat4Invert.md) · [`mat4Multiply`](mat4Multiply.md) · [`mat4Orthographic`](mat4Orthographic.md) · [`mat4Perspective`](mat4Perspective.md)
<!-- END GENERATED -->

Right-handed look-at view matrix in place (column-major).

## Details

- Builds the view matrix that looks from `eye` toward `target` with world-space `up`; the handedness is right-handed and the camera looks down its own `−z`.
- Column-major 16-cell arrays; the translation column `out[12..14]` carries `−eye`.
- Reads all inputs before it writes; `out` may be an input array.
- Equal `eye` and `target`, or an `up` parallel to the view direction, produce a degenerate basis with no warning.

## Examples

### Basic Examples

```ts
const view = mat4LookAt(
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, -5],
  [0, 0, 0],
  [0, 1, 0]
);
Array.from(view).slice(12, 15); // => [0, 0, -5]
```

The translation column carries `−eye` for an eye of `[0, 0, -5]`.

## See Also

[`mat4Perspective`](mat4Perspective.md) and [`mat4Orthographic`](mat4Orthographic.md) build the projection that this matrix pairs with; [`mat4Multiply`](mat4Multiply.md) applies them together.
