# hecke

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/diagram-algebras.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/diagram-algebras.ts)

**Surfaces:** package root

**Usage**

```ts
hecke(strands: number, word?: readonly number[]): HeckeElement
```

**See Also:** [`heckeBasis`](heckeBasis.md) · [`jonesWenzl`](jonesWenzl.md) · [`multiplyHecke`](multiplyHecke.md) · [`multiplyTemperleyLieb`](multiplyTemperleyLieb.md) · [`ocneanuTrace`](ocneanuTrace.md) · [`temperleyLieb`](../q-t/temperleyLieb.md) · [`temperleyLiebBasis`](../q-t/temperleyLiebBasis.md)
<!-- END GENERATED -->

Evaluate a signed Hecke word in the permutation basis.

## Details

Use one-based indices of adjacent transpositions. A negative index denotes an inverse. The quadratic roots are q and −q⁻¹. Inputs allow six strands and 128 letters.

## Examples

### Basic Examples

```ts
hecke(3, [1, 2]).terms[0].basis; // => [2, 3, 1]
hecke(3, [1, -1]).terms[0].basis; // => [1, 2, 3]
```

### Properties and Relations

A squared generator expands as the identity plus q − q⁻¹ times the generator.

```ts
hecke(2, [1, 1]).terms.map((t) => formatLaurent(t.coefficient)); // => ['1', 'q - q^-1']
```
