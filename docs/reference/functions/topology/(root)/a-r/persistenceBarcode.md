# persistenceBarcode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://www.npmjs.com/package/@danielsimonjr/mathts-topology)

**Source:** [`topology/src/persistence.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/persistence.ts)

**Surfaces:** package root

**Usage**

```ts
persistenceBarcode(filtration: readonly FilteredFace[], prime: number): PersistenceBar[]
```

**See Also:** [`ripsFiltration`](ripsFiltration.md)
<!-- END GENERATED -->

Reduce a filtration over a prime field. Intervals are half open, and surviving classes have infinite death time.

## Examples

### Basic Examples

```ts
persistenceBarcode(ripsFiltration([[0], [2]], 1), 2).map((b) => b.death); // => [Infinity,2]
```
