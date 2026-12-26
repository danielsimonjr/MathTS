# cartanData

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-lie`](https://github.com/danielsimonjr/MathTS/blob/main/lie/README.md)

**Source:** [`lie/src/roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/lie/src/roots.ts)

**Surfaces:** package root

**Usage**

```ts
cartanData(type: string): CartanData
```

**See Also:** [`weylElement`](weylElement.md) · [`weylOrbit`](weylOrbit.md)
<!-- END GENERATED -->

Construct the finite root system and Dynkin diagram in Bourbaki numbering.

## Details

Use ranks up to 16. Each matrix entry pairs the simple coroot for its row with the simple root for its column. Positive roots and their coroots use their respective simple bases. The diagram numbers nodes from 1. A multiple edge records the short root in `shortNode`. Matrix indices start at 0.

## Examples

### Basic Examples

```ts
cartanData('G2').cartan; // => [[2, -3], [-1, 2]]
const edge = cartanData('B3').edges[1];
edge.nodes; // => [2, 3]
edge.shortNode; // => 3
```

### Properties and Relations

The product of one plus each exponent gives the Weyl group order.

```ts
const d = cartanData('E8');
d.exponents; // => [1, 7, 11, 13, 17, 19, 23, 29]
d.exponents.reduce((n, x) => n * BigInt(x + 1), 1n) === d.weylOrder; // => true
```
