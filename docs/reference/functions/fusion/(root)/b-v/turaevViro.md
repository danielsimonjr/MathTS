# turaevViro

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/invariants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/invariants.ts)

**Surfaces:** package root

**Usage**

```ts
turaevViro(m: ModularCategory, tetrahedra: readonly Tet[], maxStates?: number): C
```

**See Also:** [`braidRepresentation`](braidRepresentation.md) · [`lensSpaceWRT`](lensSpaceWRT.md) · [`pairedTuraevViro`](pairedTuraevViro.md)
<!-- END GENERATED -->

Evaluate a Turaev–Viro state sum from ordered tetrahedra.

## Details

Provide increasing vertex labels for at most 128 tetrahedra of a closed connected orientable triangulated three-manifold. The caller ensures spherical vertex links. The default limit is 50,000 partial states.

## Examples

### Basic Examples

```ts
const v = [0, 1, 2, 3, 4];
const sphere = v.map((i) => v.filter((j) => j !== i));
turaevViro(cyclicCategory(3), sphere).mul(3n).equals(1n); // => true
```

### Properties and Relations

On the boundary of the four-simplex, the state sum equals the squared modulus of the three-sphere surgery invariant.

```ts
const v = [0, 1, 2, 3, 4];
const sphere = v.map((i) => v.filter((j) => j !== i));
const m = fibonacciCategory();
const w = lensSpaceWRT(m, 1);
turaevViro(m, sphere).equals(w.mul(w.conjugate())); // => true
```
