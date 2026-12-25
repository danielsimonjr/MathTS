# sequenceReplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/grouping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/grouping.ts)

**Surfaces:** functions export

**Usage**

```ts
sequenceReplace<T = unknown, R = T>(list: readonly T[], rules: readonly WolframSequenceRule<T, R>[], maxReplacements?: number): (T | R)[]
sequenceReplace<T = unknown, R = T>(list: readonly T[], pattern: WolframSequencePattern<T>, replacement: WolframSequenceReplacement<T, R>, maxReplacements?: number): (T | R)[]
sequenceReplace<T = unknown, R = T>(list: readonly T[], rulesOrPattern: unknown, replacementOrMax?: unknown, maxReplacements?: number): (T | R)[]
```

**See Also:** [`deleteDuplicatesBy`](../d-1/deleteDuplicatesBy.md) · [`gatherBy`](../g/gatherBy.md) · [`groupBy`](../g/groupBy.md) · [`listDeleteElements`](../l-3/listDeleteElements.md) · [`sequenceSplit`](sequenceSplit.md)
<!-- END GENERATED -->
