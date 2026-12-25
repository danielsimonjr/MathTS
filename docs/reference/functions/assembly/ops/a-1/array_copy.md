# array_copy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/array.ts)

**Surfaces:** package root

**Usage**

```ts
array_copy(src: Float64Array, dst: Float64Array): void
```

**See Also:** [`array_abs`](array_abs.md) · [`array_add`](array_add.md) · [`array_add_inplace`](array_add_inplace.md) · [`array_add_scalar`](array_add_scalar.md) · [`array_add_scalar_inplace`](array_add_scalar_inplace.md) · [`array_argmax`](array_argmax.md) · [`array_argmin`](array_argmin.md) · [`array_axpby`](array_axpby.md)
<!-- END GENERATED -->

Copies one array into another.

## Details

- `array_copy(src, dst)` stores every `src[i]` in `dst[i]`; the two arrays need the same length.
- The copy runs inside the module, so the call touches no JS-side allocation and the stub heap does not grow.

## Examples

### Basic Examples

```ts
const dst = new Float64Array(2);
array_copy(new Float64Array([7, 8]), dst);
Array.from(dst); // => [7, 8]
```

## See Also

[array_fill](array_fill.md) writes one value into a whole array.
