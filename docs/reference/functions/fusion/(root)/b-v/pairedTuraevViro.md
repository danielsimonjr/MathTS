# pairedTuraevViro

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/invariants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/invariants.ts)

**Surfaces:** package root

**Usage**

```ts
pairedTuraevViro(m: ModularCategory, triangulation: BranchedTriangulation, maxStates?: number): C
```

**See Also:** [`braidRepresentation`](braidRepresentation.md) · [`lensSpaceWRT`](lensSpaceWRT.md) · [`turaevViro`](turaevViro.md)
<!-- END GENERATED -->

Evaluate a Turaev–Viro sum on a validated branched triangulation.

## Details

Use the output of a MathTS topology paired triangulation with coherent orientation signs and order-preserving face maps. Each tetrahedron lists edges in order 01, 02, 03, 12, 13, 23. Identified edges share a single color. The default state budget is 50,000.

## Examples

### Basic Examples

```ts
const sphere = {
  edges: [[0, 1, 1, 1, 1, 2]],
  orientations: [1],
  branched: true,
  vertexLinks: [{}, {}],
};
const m = fibonacciCategory();
pairedTuraevViro(m, sphere).mul(m.D).mul(m.D).equals(1n); // => true
```

### Properties and Relations

The one-tetrahedron three-sphere agrees with the squared modulus of the surgery invariant.

```ts
const sphere = {
  edges: [[0, 1, 1, 1, 1, 2]],
  orientations: [1],
  branched: true,
  vertexLinks: [{}, {}],
};
const m = isingCategory();
const w = lensSpaceWRT(m, 1);
pairedTuraevViro(m, sphere).equals(w.mul(w.conjugate())); // => true
```
