# freeReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/presentations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/presentations.ts)

**Surfaces:** package root

**Usage**

```ts
freeReduce(word: GroupWord): number[]
```

**See Also:** [`abelianization`](abelianization.md) · [`lowIndexSubgroups`](lowIndexSubgroups.md) · [`presentedWordIdentity`](presentedWordIdentity.md) · [`toddCoxeter`](../q-t/toddCoxeter.md)
<!-- END GENERATED -->

Cancel adjacent inverse letters in a group word.

## Details

Use nonzero safe integers. The letters `k` and `-k` are inverses. Removing an adjacent inverse pair can expose a second pair. The algorithm preserves the order of the surviving letters, so a commutator such as `[1, 2, -1, -2]` remains unchanged.

## Examples

### Basic Examples

```ts
freeReduce([1, -2, 2, -1, 3]); // => [3]
freeReduce([1, 2, -2, -1]); // => []
freeReduce([1, 2, -1, -2]); // => [1, 2, -1, -2]
```

### Properties and Relations

A reduced word is unchanged by a second reduction.

```ts
const word = freeReduce([1, 2, -2, 3]);
freeReduce(word); // => [1, 3]
```
