# FindTransientRepeat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/find-patterns.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/find-patterns.ts)

**Surfaces:** functions export

**Usage**

```ts
FindTransientRepeat(list: string, count?: number): [string, string]
FindTransientRepeat<T>(list: readonly T[], count?: number): [T[], T[]]
FindTransientRepeat<T>(list: string | readonly T[], count = 2): [string, string] | [T[], T[]]
```

**See Also:** [`FindRepeat`](FindRepeat.md) · [`FindSequenceFunction`](FindSequenceFunction.md)
<!-- END GENERATED -->

Split a list into a non-repeating start and a repeating block.

## Details

- `FindTransientRepeat(list, count?)` splits a list or string into `[transient, block]`; the block repeats to the end at least `count` times (default 2).
- The start is as short as possible; the block is empty when nothing repeats that often.

## Examples

### Basic Examples

```ts
FindTransientRepeat([9, 1, 2, 1, 2, 1, 2], 2); // => [[9], [1, 2]]
```

## See Also

[`FindRepeat`](FindRepeat.md), [`FindSequenceFunction`](FindSequenceFunction.md), [`LinearRecurrence`](../j-l/LinearRecurrence.md).
