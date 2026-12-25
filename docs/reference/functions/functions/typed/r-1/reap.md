# reap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
reap<T>(fn: () => T): [T, unknown[][]]
reap<T>(fn: () => T, tagFilter: readonly unknown[]): [T, unknown[][][]]
reap<T>(fn: () => T, tagFilter: WolframReapTagSpec): [T, unknown[][]]
reap<T, R>(fn: () => T, tagFilter: readonly unknown[], combine: (tag: unknown, values: unknown[]) => R): [T, R[][]]
reap<T, R>(fn: () => T, tagFilter: WolframReapTagSpec | undefined, combine: (tag: unknown, values: unknown[]) => R): [T, R[]]
reap<T, R = unknown[]>(fn: () => T, tagFilter?: WolframReapTagSpec, combine?: (tag: unknown, values: unknown[]) => R): [T, unknown[]]
```

**See Also:** [`exprHead`](../e-2/exprHead.md) · [`isNothing`](../i-1/isNothing.md) · [`isNumericArray`](../i-1/isNumericArray.md) · [`isSplice`](../i-1/isSplice.md) · [`isThreaded`](../i-1/isThreaded.md) · [`isUpTo`](../i-1/isUpTo.md) · [`list`](../l-3/list.md) · [`numericArray`](../n-2/numericArray.md)
<!-- END GENERATED -->

Run a function and collect everything [`sow`](../s-2/sow.md) emits inside it.

## Details

- `fn` — Function run once; its return value is the first result element.
- Returns `[fnResult, [collected]]`.

## Examples

### Basic Examples

```ts
reap(() => {
  sow(1);
  sow(2);
}); // => [undefined, [[1, 2]]]
```

## See Also

[[`sow`](../s-2/sow.md)](../s-2/sow.md).
