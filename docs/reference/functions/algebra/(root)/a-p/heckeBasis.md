# heckeBasis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/diagram-algebras.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/diagram-algebras.ts)

**Surfaces:** package root

**Usage**

```ts
heckeBasis(strands: number): number[][]
```

**See Also:** [`hecke`](hecke.md) · [`jonesWenzl`](jonesWenzl.md) · [`multiplyHecke`](multiplyHecke.md) · [`multiplyTemperleyLieb`](multiplyTemperleyLieb.md) · [`ocneanuTrace`](ocneanuTrace.md) · [`temperleyLieb`](../q-t/temperleyLieb.md) · [`temperleyLiebBasis`](../q-t/temperleyLiebBasis.md)
<!-- END GENERATED -->

List the permutation basis of the type A Hecke algebra.

## Details

Each basis label is a permutation in one-line notation starting at one. The limit is six strands.

## Examples

### Basic Examples

```ts
heckeBasis(2); // => [[2, 1], [1, 2]]
heckeBasis(0); // => [[]]
```

### Properties and Relations

The basis size is the factorial of the strand count.

```ts
heckeBasis(4).length; // => 24
```
