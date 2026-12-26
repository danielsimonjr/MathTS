# abelianization

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/presentations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/presentations.ts)

**Surfaces:** package root

**Usage**

```ts
abelianization(group: GroupPresentation): AbelianInvariants
```

**See Also:** [`freeReduce`](freeReduce.md) · [`lowIndexSubgroups`](lowIndexSubgroups.md) · [`presentedWordIdentity`](presentedWordIdentity.md) · [`toddCoxeter`](../q-t/toddCoxeter.md)
<!-- END GENERATED -->

Compute the largest abelian quotient of a finitely presented group.

## Details

The exponent sum of each generator gives a row of the relation matrix. The Smith invariant factors describe the finite cyclic summands. The free rank counts the remaining copies of the integers.

## Examples

### Basic Examples

```ts
const g = {
  generators: 2,
  relators: [
    [1, 2, -1, -2],
    [1, 1],
  ],
};
abelianization(g).freeRank; // => 1
abelianization(g).torsion; // => [2n]
```

### Properties and Relations

The abelianization of the symmetric group on three letters is cyclic of order two.

```ts
const s3 = {
  generators: 2,
  relators: [
    [1, 1],
    [2, 2, 2],
    [1, 2, 1, 2],
  ],
};
abelianization(s3).torsion; // => [2n]
```
