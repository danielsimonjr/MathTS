# insertReidemeisterI

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/insertions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/insertions.ts)

**Surfaces:** package root

**Usage**

```ts
insertReidemeisterI(diagram: PlanarDiagram, position: ArcPosition, sign?: 1 | -1, overFirst?: boolean): PlanarDiagram
```

**See Also:** [`insertReidemeisterII`](insertReidemeisterII.md)
<!-- END GENERATED -->

Insert a signed kink in an oriented diagram.

## Details

Select a component and incoming edge by zero-based traversal indices. Index zero also denotes the only arc of a free circle. The sign defaults to positive. Pass false as the fourth argument to visit the underpass first.

## Examples

### Basic Examples

```ts
const circle = braidClosure(1, []);
writhe(insertReidemeisterI(circle, [0, 0], -1)); // => -1
```

### Properties and Relations

Removing the added crossing recovers the circle.

```ts
const kink = insertReidemeisterI(braidClosure(1, []), [0, 0]);
reidemeisterMove(kink, [1]).circles; // => 1
```
