# dot3D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/products.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/products.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dot3D(aInput: ScientificVector, bInput: ScientificVector): f64
```

**See Also:** [`cross3D`](cross3D.md)
<!-- END GENERATED -->

Dot product of two 3-D vectors.

## Details

- Returns `a0·b0 + a1·b1 + a2·b2` as a scalar.
- Zero for perpendicular vectors; the sign classifies the angle between them.

## Examples

### Basic Examples

```ts
dot3D([1, 2, 3], [4, 5, 6]); // => 32
```

### Properties & Relations

```ts
const c = dot3D([2, 3, 6], [2, 3, 6]);
c; // equals vec3Length([2, 3, 6]) squared: 49
```

## See Also

[`cross3D`](cross3D.md) completes the vector product pair; [`vec3Dot`](<../../(root)/l-v/vec3Dot.md>) (root category) is the out-first kernel form.
