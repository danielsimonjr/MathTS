# lowIndexSubgroups

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/presentations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/presentations.ts)

**Surfaces:** package root

**Usage**

```ts
lowIndexSubgroups(group: GroupPresentation, maxIndex: number): LowIndexSubgroup[]
```

**See Also:** [`abelianization`](abelianization.md) · [`freeReduce`](freeReduce.md) · [`presentedWordIdentity`](presentedWordIdentity.md) · [`toddCoxeter`](../q-t/toddCoxeter.md)
<!-- END GENERATED -->

List the subgroups up to a given index using transitive actions with a distinguished point.

## Details

The maximum index is between one and eight. The result retains distinct conjugate subgroups. Each action includes Schreier generators for the stabilizer of row zero. Search and output limits throw on exhaustion.

## Examples

### Basic Examples

```ts
const g = { generators: 1, relators: [] };
lowIndexSubgroups(g, 4).map((h) => h.index); // => [1, 2, 3, 4]
```

### Properties and Relations

Three conjugate subgroups of the symmetric group on three letters have index three.

```ts
const s3 = {
  generators: 2,
  relators: [
    [1, 1],
    [2, 2, 2],
    [1, 2, 1, 2],
  ],
};
lowIndexSubgroups(s3, 6).map((h) => h.index); // => [1, 2, 3, 3, 3, 6]
```
