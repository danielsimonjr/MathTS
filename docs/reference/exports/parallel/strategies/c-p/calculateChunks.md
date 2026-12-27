# calculateChunks

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/strategies/threshold.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/strategies/threshold.ts)

**Surfaces:** package root

**Usage**

```ts
calculateChunks(elementCount: number, category?: OperationCategory): number
```

**See Also:** [`dispatch`](dispatch.md)
<!-- END GENERATED -->

Estimate how many pieces to send to workers.

## Details

Sequential work uses one chunk. Parallel estimates depend on the worker count and operation category, so the result can change after pool initialization.

## Examples

### Basic Examples

```ts
calculateChunks(1); // => 1
calculateChunks(4, 'reduce'); // => 1
```
