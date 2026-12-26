# vec2ScaleAndAdd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec2ScaleAndAdd(out: Out, a: In, b: In, s: number, outOff?: number, aOff?: number, bOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Adds `s · b` to `a` component-wise, in 2-D, with an out-first kernel signature.

## Details

- Computes `(a0 + s·b0, a1 + s·b1)`; `out` can be the same array as `a` or `b`.
- Reads and writes go through `outOff`, `aOff` and `bOff` (all default `0`).
- With `s = 1` the kernel is exactly `vec2Add`; with `s = 0` it copies `a` to `out`.
- Allocation-free; nothing outside the two target components is touched.

## Examples

### Basic Examples

```ts
vec2ScaleAndAdd([0, 0], [1, 1], [2, 3], 2); // => [5, 7]
```

### Scope

```ts
const p = [2, 2];
vec2ScaleAndAdd(p, p, [4, 0], 0.5); // p ← p + 0.5·v
p; // => [4, 2]
```

### Possible Issues

- The kernel mutates only its `out` array; passing a number literal destination like `[]` works but the result must still be read back from that array.

## See Also

[`vec2Add`](vec2Add.md) and [`vec2Scale`](vec2Scale.md) compose into the same arithmetic; [`vec3ScaleAndAdd`](vec3ScaleAndAdd.md) is the 3-D counterpart.
