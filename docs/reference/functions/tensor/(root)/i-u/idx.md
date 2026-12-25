# idx

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/named-index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/named-index.ts)

**Surfaces:** package root

**Usage**

```ts
idx(dim: number, name?: string, opts?: Omit<IndexOpts, 'name'>): Index
```

<!-- END GENERATED -->

Create a named tensor index for labelled-axis contraction.

## Details

- `tensor.idx(dim, name?, opts?)` creates an `Index`, the first-class axis label that `Tensor` methods and `contractNetwork` match by identity. Each `idx` call mints a unique `id`, so two calls never match.
- `opts.tags` attaches free-form string tags and `opts.primeLevel` sets the prime level (default `0`). Two indices match only when both the `id` and the prime level agree; the dimension is validated at contraction time, not at match time.
- The returned `Index` is immutable: `prime()`, `noprime()`, `addTag()` and `removeTag()` return a new `Index` that shares the same `id`.

## Examples

### Basic Examples

```ts
const i = tensor.idx(3, 'i');
i.dim; // => 3
i.name; // => 'i'
i.primeLevel; // => 0
i.prime().primeLevel; // => 1
i.prime().matches(i); // => false
```

## See Also

[`contractNetwork`](../a-f/contractNetwork.md) contracts labelled tensors by matching indices, and [`tensorSolve`](../../operations/t-z/tensorSolve.md) matches row axes by index identity.
