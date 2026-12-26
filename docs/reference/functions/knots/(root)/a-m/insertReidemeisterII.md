# insertReidemeisterII

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/insertions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/insertions.ts)

**Surfaces:** package root

**Usage**

```ts
insertReidemeisterII(diagram: PlanarDiagram, over: ArcPosition, under: ArcPosition, sign?: 1 | -1): PlanarDiagram
```

**See Also:** [`insertReidemeisterI`](insertReidemeisterI.md)
<!-- END GENERATED -->

Insert two crossings that bound a removable bigon.

## Details

Choose two positions by zero-based component and incoming edge indices. The first arc passes over the second twice. An optional sign selects the first overpass. The chosen arcs must admit a planar bigon.

## Examples

### Basic Examples

```ts
const unlink = braidClosure(2, []);
const bigon = insertReidemeisterII(unlink, [0, 0], [1, 0], 1);
analyzeDiagram(bigon).signs; // => [1,-1]
```

### Properties and Relations

The two crossings have opposite signs and preserve writhe.

```ts
const knot = primeKnot('3_1');
const bigon = insertReidemeisterII(knot, [0, 0], [0, 2]);
writhe(bigon) === writhe(knot); // => true
```
