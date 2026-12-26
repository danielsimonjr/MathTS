# pretzelLink

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/families.ts)

**Surfaces:** package root

**Usage**

```ts
pretzelLink(twists: readonly number[]): PlanarDiagram
```

**See Also:** [`twoBridgeLink`](twoBridgeLink.md)
<!-- END GENERATED -->

Join signed twist boxes into a pretzel diagram.

## Details

Each integer controls a two-strand twist box. Join the right endpoint of each box to the left endpoint of the next cyclically, along both top and bottom. The first unvisited port determines each component orientation.

## Examples

### Basic Examples

```ts
pretzelLink([-2, 3, 7]).crossings.length; // => 12
```

### Properties and Relations

Zero-twist boxes can produce crossing-free components.

```ts
pretzelLink([0, 0, 0]).circles; // => 3
```
