# vec2Add

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec2Add(out: Out, a: In, b: In, outOff?: number, aOff?: number, bOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Adds two 2-vectors component-wise, writing the sum into a caller-supplied output array.

## Details

- `out`, `a` and `b` are two-component flat arrays (`ArrayLike<number>`); `out` can be the same array as `a` or `b`.
- Reads and writes support offsets: `vec2Add(out, a, b, outOff, aOff, bOff)` treats `a[aOff]`, `a[aOff+1]` as the first operand.
- The kernel is allocation-free and branch-free; the result is written exactly where `outOff` points, leaving the rest of `out` untouched.

## Examples

### Basic Examples

```ts
vec2Add([0, 0], [1, 2], [3, 4]); // => [4, 6]
```

### Scope

```ts
const out = [9, 9, 9, 9];
vec2Add(out, [1, 2], [3, 4], 2); // write at offset 2
out; // => [9, 9, 4, 6]
```

### Possible Issues

- The arrays are flat pairs; a nested `[[x], [y]]` shape is not accepted.

## See Also

[`vec2Sub`](vec2Sub.md), [`vec2Scale`](vec2Scale.md), [`vec2ScaleAndAdd`](vec2ScaleAndAdd.md) share the out-first kernel pattern.
