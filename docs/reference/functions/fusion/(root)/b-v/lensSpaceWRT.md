# lensSpaceWRT

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/invariants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/invariants.ts)

**Surfaces:** package root

**Usage**

```ts
lensSpaceWRT(m: ModularCategory, p: number, q?: number): C
```

**See Also:** [`braidRepresentation`](braidRepresentation.md) · [`pairedTuraevViro`](pairedTuraevViro.md) · [`turaevViro`](turaevViro.md)
<!-- END GENERATED -->

Compute the Witten–Reshetikhin–Turaev invariant of an oriented lens space.

## Details

Use positive p/q surgery with q defaulting to one. The coprime parameters satisfy 1 ≤ q ≤ p ≤ 10,000, with the extra case L(0,1). The negative continued fraction has at most 128 terms.

## Examples

### Basic Examples

```ts
lensSpaceWRT(isingCategory(), 0).equals(1n); // => true
```

### Properties and Relations

The invariant of L(1,1), the three-sphere, equals the reciprocal total dimension.

```ts
const m = fibonacciCategory();
lensSpaceWRT(m, 1).mul(m.D).equals(1n); // => true
```

### Neat Examples

The oriented lens spaces L(7,1) and L(7,2) have the same first homology.
Compute it with [`lensSpaceHomology`](../../../topology/%28root%29/a-r/lensSpaceHomology.md), then distinguish the spaces using the
Ising invariant. The comparison uses exact cyclotomic arithmetic.

```ts
const { lensSpaceHomology } = await import('@danielsimonjr/mathts-topology');
lensSpaceHomology(7, 1)[1].torsion; // => [7n]
lensSpaceHomology(7, 2)[1].torsion; // => [7n]
const m = isingCategory();
lensSpaceWRT(m, 7, 1).equals(lensSpaceWRT(m, 7, 2)); // => false
```
