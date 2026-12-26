# squareSurface

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/surfaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/surfaces.ts)

**Surfaces:** package root

**Usage**

```ts
squareSurface(kind: 'torus' | 'klein'): SimplicialComplex
```

**See Also:** [`classifySurface`](../a-r/classifySurface.md) · [`fundamentalPresentation`](../a-r/fundamentalPresentation.md) · [`projectivePlaneComplex`](../a-r/projectivePlaneComplex.md)
<!-- END GENERATED -->

Triangulate a periodic square grid. Reverse one edge identification to obtain a Klein bottle.

## Details

Both models use nine vertices on a periodic 3 × 3 grid, with two triangles per square. The Klein bottle reverses the vertex order along one identification. This changes orientability while leaving the face counts unchanged.

## Examples

### Basic Examples

```ts
classifySurface(squareSurface('klein')).orientable; // => false
```

### Neat Examples

A torus and a Klein bottle both have Euler characteristic zero. Use orientability to tell them apart.

```ts
const torus = squareSurface('torus');
const klein = squareSurface('klein');
simplicialEulerCharacteristic(torus); // => 0
simplicialEulerCharacteristic(klein); // => 0
classifySurface(torus).orientable; // => true
classifySurface(klein).orientable; // => false
```
