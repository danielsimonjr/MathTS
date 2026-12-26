# vec3ScaleAndAdd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/kernels.generated.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/kernels.generated.ts)

**Surfaces:** functions export

**Usage**

```ts
vec3ScaleAndAdd(out: Out, a: In, b: In, s: number, outOff?: number, aOff?: number, bOff?: number): Out
```

**See Also:** [`mat3Inverse`](mat3Inverse.md) · [`mat3MulVec`](mat3MulVec.md) · [`mat3Multiply`](mat3Multiply.md) · [`mat3Transpose`](mat3Transpose.md) · [`quatConjugate`](quatConjugate.md) · [`quatIntegrate`](quatIntegrate.md) · [`quatMultiply`](quatMultiply.md) · [`quatNormalize`](quatNormalize.md)
<!-- END GENERATED -->

Adds `s · b` to `a` component-wise, in 3-D, with an out-first kernel signature.

## Details

- Computes `(a0 + s·b0, a1 + s·b1, a2 + s·b2)`; `out` can be the same array as `a` or `b`.
- Reads and writes go through `outOff`, `aOff` and `bOff` (all default `0`).
- With `s = 1` the kernel is exactly `vec3Add`; with `s = 0` it copies `a`; allocation-free.

## Examples

### Basic Examples

```ts
vec3ScaleAndAdd([0, 0, 0], [1, 0, 0], [0, 1, 0], 2); // => [1, 2, 0]
```

### Scope

```ts
const p = [1, 1, 1];
vec3ScaleAndAdd(p, p, [0, 0, 1], 3); // p ← p + 3·z
p; // => [1, 1, 4]
```

## See Also

[`vec3Add`](vec3Add.md) and [`vec3Scale`](vec3Scale.md) compose into the same arithmetic; [`vec2ScaleAndAdd`](vec2ScaleAndAdd.md) is the 2-D counterpart.
