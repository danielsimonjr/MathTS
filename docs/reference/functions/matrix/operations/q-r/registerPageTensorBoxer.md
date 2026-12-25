# registerPageTensorBoxer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/tensor-bridge.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/tensor-bridge.ts)

**Surfaces:** package root

**Usage**

```ts
registerPageTensorBoxer(boxer: PageTensorBoxer): void
```

**See Also:** [`isTensorBoxLike`](../i-j/isTensorBoxLike.md)
<!-- END GENERATED -->

Register the `Tensor` constructor the batched operations box results with.

## Details

- `registerPageTensorBoxer(boxer)` records the `createReal` (and optional `createComplex`) constructor callback that `@danielsimonjr/mathts-tensor` supplies once at load.
- With a boxer registered, a page-wise or `*Batched` operation that gets a `Tensor` input returns a `Tensor`; the pages read their input through [`isTensorBoxLike`](../i-j/isTensorBoxLike.md) and wrap the flat result with the boxer.
- The registration is a process-wide hook for the internal boxing path, not a per-call option; a `Tensor` input without the registration still computes and returns nested arrays.

## Examples

### Basic Examples

```ts
typeof registerPageTensorBoxer; // => 'function'
```

## See Also

[`isTensorBoxLike`](../i-j/isTensorBoxLike.md) is the input test the boxer serves.
