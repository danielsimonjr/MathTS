# vertcat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/stacking.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/stacking.ts)

**Surfaces:** functions export

**Usage**

```ts
vertcat(...arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput
```

**See Also:** [`columnStack`](../c-3/columnStack.md) · [`concatenate`](../c-3/concatenate.md) · [`dstack`](../d-1/dstack.md) · [`hstack`](../h-3/hstack.md) · [`stack`](../s-2/stack.md) · [`vstack`](vstack.md)
<!-- END GENERATED -->

Concatenate vertically with variadic arguments (MATLAB `vertcat`).

## Details

- `...args` — Arrays; 0-D and 1-D inputs promote to rows and join along axis 0.

## Examples

### Basic Examples

```ts
vertcat([1, 2], [3, 4]); // => [[1, 2], [3, 4]]
```

## See Also

[`hstack`](../h-3/hstack.md) stacks arrays horizontally.
