# presentedWordIdentity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/presentations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/presentations.ts)

**Surfaces:** package root

**Usage**

```ts
presentedWordIdentity(group: GroupPresentation, word: GroupWord, limit?: number): boolean | 'unknown'
```

**See Also:** [`abelianization`](abelianization.md) · [`freeReduce`](freeReduce.md) · [`lowIndexSubgroups`](lowIndexSubgroups.md) · [`toddCoxeter`](../q-t/toddCoxeter.md)
<!-- END GENERATED -->

Determine whether a word represents the identity when a decision is available.

## Details

An empty reduced word gives true. Otherwise the algorithm attempts to construct the regular action. An exhausted enumeration budget returns the string `unknown`. It gives no conclusion about the word.

## Examples

### Basic Examples

```ts
const c3 = { generators: 1, relators: [[1, 1, 1]] };
presentedWordIdentity(c3, [1, 1, 1]); // => true
presentedWordIdentity(c3, [1]); // => false
```

### Properties and Relations

Free reduction can still certify some identities in an infinite group.

```ts
const g = { generators: 1, relators: [] };
presentedWordIdentity(g, [1], 8); // => 'unknown'
presentedWordIdentity(g, [1, -1], 8); // => true
```
