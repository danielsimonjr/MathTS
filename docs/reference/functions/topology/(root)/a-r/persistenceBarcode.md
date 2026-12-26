# persistenceBarcode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/persistence.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/persistence.ts)

**Surfaces:** package root

**Usage**

```ts
persistenceBarcode(filtration: readonly FilteredFace[], prime: number): PersistenceBar[]
```

**See Also:** [`ripsFiltration`](ripsFiltration.md)
<!-- END GENERATED -->

Reduce a filtration over a prime field. Intervals are half open, and surviving classes have infinite death time.

## Details

Supply a prime up to 65,521. Every face must appear exactly once and no later than any simplex containing it. Faces of equal value are processed in increasing dimension. The output omits bars of zero length.

## Examples

### Basic Examples

```ts
persistenceBarcode(ripsFiltration([[0], [2]], 1), 2).map((b) => b.death); // => [Infinity,2]
```
