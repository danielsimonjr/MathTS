# seifertGenusBound

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/surfaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/surfaces.ts)

**Surfaces:** package root

**Usage**

```ts
seifertGenusBound(diagram: PlanarDiagram): number
```

**See Also:** [`goeritzMatrix`](../a-m/goeritzMatrix.md) · [`linkSignature`](../a-m/linkSignature.md) · [`seifertCircles`](seifertCircles.md)
<!-- END GENERATED -->

Bound the knot genus using the canonical Seifert surface.

## Details

For one knot with n crossings and s Seifert circles the surface has genus (1+n−s)/2. Another diagram can produce a smaller genus.

## Examples

### Basic Examples

```ts
seifertGenusBound({ crossings: [], circles: 1 }); // => 0
```

### Properties and Relations

A kink adds one crossing and one Seifert circle, preserving the bound.

```ts
seifertGenusBound({ crossings: [[-1, -2, 2, 1]] }); // => 0
```
