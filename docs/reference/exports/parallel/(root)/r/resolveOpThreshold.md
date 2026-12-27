# resolveOpThreshold

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/ComputePool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/ComputePool.ts)

**Surfaces:** package root

**Usage**

```ts
resolveOpThreshold(t: OpThreshold): number
```

<!-- END GENERATED -->

Resolves a per-op threshold alias to its numeric form.

## Details

- An `OpThreshold` is a number, `'never'` or `'always'`. The alias `'never'` resolves to `Number.MAX_SAFE_INTEGER` (never parallelize) and `'always'` to 0 (no minimum size for nonempty inputs); a number passes through unchanged.
- The numeric result is what `ComputePool.shouldParallelize` compares an element count against. Configure per-op thresholds in the `thresholdByOp` map of the pool config; this helper converts one value of that map.
- The benchmark-tuned defaults live in `DEFAULT_THRESHOLD_BY_OP`; the entries measured as memory-bound with no reliable speedup carry the string `'never'`.

## Examples

### Basic Examples

```ts
resolveOpThreshold('never'); // => 9007199254740991
resolveOpThreshold('always'); // => 0
resolveOpThreshold(8192); // => 8192
```

### Applications

A nonempty batch reaches the size cutoff at equality. Pool settings and deterministic execution can still keep the operation sequential.

```ts
const cutoff = resolveOpThreshold(8192);
[8191, 8192].map((size) => size >= cutoff); // => [false, true]
```

## See Also

[`dispatch`](../../strategies/c-p/dispatch.md) applies a category threshold to a size, and [`getCapabilities`](../../workerpool/a-v/getCapabilities.md) reports what the pool can use.
