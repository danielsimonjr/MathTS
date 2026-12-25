# subsetReplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/subset-patterns.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/subset-patterns.ts)

**Surfaces:** functions export

**Usage**

```ts
subsetReplace<T, R = T>(list: readonly T[], rules: PatternRule<R>, maxReplacements?: number): (T | R)[]
subsetReplace<T, R = T>(list: readonly T[], rules: readonly PatternRule<R>[], maxReplacements?: number): (T | R)[]
subsetReplace<T, R>(list: readonly T[], rules: PatternRule<R> | readonly PatternRule<R>[], maxReplacements?: number): (T | R)[]
```

**See Also:** [`subsetCases`](subsetCases.md) · [`subsetCount`](subsetCount.md) · [`subsetPosition`](subsetPosition.md)
<!-- END GENERATED -->
