# temperleyLiebBasis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/diagram-algebras.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/diagram-algebras.ts)

**Surfaces:** package root

**Usage**

```ts
temperleyLiebBasis(strands: number): number[][]
```

**See Also:** [`hecke`](../a-p/hecke.md) · [`heckeBasis`](../a-p/heckeBasis.md) · [`jonesWenzl`](../a-p/jonesWenzl.md) · [`multiplyHecke`](../a-p/multiplyHecke.md) · [`multiplyTemperleyLieb`](../a-p/multiplyTemperleyLieb.md) · [`ocneanuTrace`](../a-p/ocneanuTrace.md) · [`temperleyLieb`](temperleyLieb.md)
<!-- END GENERATED -->

Enumerate the noncrossing pairings on a rectangle.

## Details

Number each row from left to right, starting at zero on the top row and at the strand count on the bottom row. Each array gives the partner of every endpoint. The maximum is seven strands.

## Examples

### Basic Examples

```ts
temperleyLiebBasis(2); // => [[1, 0, 3, 2], [2, 3, 0, 1]]
temperleyLiebBasis(0); // => [[]]
```

### Properties and Relations

The basis sizes are Catalan numbers.

```ts
[1, 2, 3, 4].map((n) => temperleyLiebBasis(n).length); // => [1, 2, 5, 14]
```
