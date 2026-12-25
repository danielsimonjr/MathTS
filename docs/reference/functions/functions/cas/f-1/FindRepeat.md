# FindRepeat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/find-patterns.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/find-patterns.ts)

**Surfaces:** functions export

**Usage**

```ts
FindRepeat(list: string): string
FindRepeat<T>(list: readonly T[]): T[]
FindRepeat<T>(list: string | readonly T[]): string | T[]
```

**See Also:** [`FindSequenceFunction`](FindSequenceFunction.md) · [`FindTransientRepeat`](FindTransientRepeat.md)
<!-- END GENERATED -->

The shortest block that gives a list when it repeats.

## Details

- `FindRepeat(list)` scans a list or a string for the shortest block that reproduces it by repetition; the last repetition can be incomplete.
- The whole list comes back when nothing repeats.

## Examples

### Basic Examples

```ts
FindRepeat([1, 2, 3, 1, 2, 3, 1]); // => [1, 2, 3]
FindRepeat('abababa'); // => 'ab'
```

## See Also

[`FindTransientRepeat`](FindTransientRepeat.md), [`FindSequenceFunction`](FindSequenceFunction.md), [`LinearRecurrence`](../j-l/LinearRecurrence.md).
