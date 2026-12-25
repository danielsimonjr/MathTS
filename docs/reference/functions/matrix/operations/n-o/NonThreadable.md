# NonThreadable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/part-specs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/part-specs.ts)

**Surfaces:** functions export

**Usage**

```ts
NonThreadable<T>(value: T): NonThreadableValue<T>
```

**See Also:** [`Span`](../s-1/Span.md) · [`isNonThreadable`](../i-j/isNonThreadable.md) · [`vec`](../v-w/vec.md) · [`vhlookup`](../v-w/vhlookup.md)
<!-- END GENERATED -->

Wrap a value to protect it from list threading.

## Details

- `NonThreadable(value)` returns the frozen `{ kind: 'NonThreadable', value }` wrapper; routines that map over list arguments leave a wrapped value whole.

## Options

- None.

## Examples

### Basic Examples

```ts
const w = NonThreadable([1, 2]);
w.kind; // => 'NonThreadable'
```

## See Also

[`isNonThreadable`](../i-j/isNonThreadable.md) tests the wrapper.
