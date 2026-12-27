# vec3Add

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec3Add(out: Out, a: In, b: In, outOff?: number, aOff?: number, bOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Adds two 3-vectors component-wise, writing the sum into a caller-supplied output array.

## Details

- `out`, `a` and `b` are three-component flat arrays; `out` can be the same array as `a` or `b`.
- Reads and writes support `outOff`, `aOff` and `bOff` (all default `0`).
- Allocation-free: only the three target components are written.

## Examples

### Basic Examples

```ts
vec3Add([0, 0, 0], [1, 2, 3], [10, 20, 30]); // => [11, 22, 33]
```

### Properties and Relations

Adding then subtracting the same vector restores the original:

```ts
const a = [1, 2, 3];
const restored = vec3Sub([0, 0, 0], vec3Add([0, 0, 0], a, [4, 5, 6]), [4, 5, 6]);
restored; // => [1, 2, 3]
```

## See Also

[`vec3Sub`](vec3Sub.md), [`vec3Scale`](vec3Scale.md), [`vec3ScaleAndAdd`](vec3ScaleAndAdd.md) share the out-first kernel pattern.
