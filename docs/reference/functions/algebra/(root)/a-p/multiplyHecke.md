# multiplyHecke

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/diagram-algebras.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/diagram-algebras.ts)

**Surfaces:** package root

**Usage**

```ts
multiplyHecke(a: HeckeElement, b: HeckeElement): HeckeElement
```

**See Also:** [`hecke`](hecke.md) · [`heckeBasis`](heckeBasis.md) · [`jonesWenzl`](jonesWenzl.md) · [`multiplyTemperleyLieb`](multiplyTemperleyLieb.md) · [`ocneanuTrace`](ocneanuTrace.md) · [`temperleyLieb`](../q-t/temperleyLieb.md) · [`temperleyLiebBasis`](../q-t/temperleyLiebBasis.md)
<!-- END GENERATED -->

Multiply two expansions in the standard Hecke basis.

## Details

Both elements must have the same strand count. Each basis permutation of the right operand is decomposed into adjacent transpositions. The calculation allows 50,000 basis transitions.

## Examples

### Basic Examples

```ts
const a = hecke(3, [1]);
const b = hecke(3, [2]);
multiplyHecke(a, b).terms[0].basis; // => [2, 3, 1]
```

### Properties and Relations

Inverting a word reverses the letters and changes their signs.

```ts
const a = hecke(3, [1, 2]);
const b = hecke(3, [-2, -1]);
multiplyHecke(a, b).terms[0].basis; // => [1, 2, 3]
```
