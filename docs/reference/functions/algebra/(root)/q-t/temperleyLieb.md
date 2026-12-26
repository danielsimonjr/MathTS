# temperleyLieb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/diagram-algebras.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/diagram-algebras.ts)

**Surfaces:** package root

**Usage**

```ts
temperleyLieb(strands: number, word?: readonly number[]): TemperleyLiebElement
```

**See Also:** [`hecke`](../a-p/hecke.md) · [`heckeBasis`](../a-p/heckeBasis.md) · [`jonesWenzl`](../a-p/jonesWenzl.md) · [`multiplyHecke`](../a-p/multiplyHecke.md) · [`multiplyTemperleyLieb`](../a-p/multiplyTemperleyLieb.md) · [`ocneanuTrace`](../a-p/ocneanuTrace.md) · [`temperleyLiebBasis`](temperleyLiebBasis.md)
<!-- END GENERATED -->

Evaluate a product of adjacent cup-cap generators.

## Details

The letter i joins adjacent strands i and i+1 with a cup and cap. Use indices starting at one. The empty word produces the identity diagram. Each closed internal loop contributes q + q⁻¹.

## Examples

### Basic Examples

```ts
temperleyLieb(2).terms[0].basis; // => [2, 3, 0, 1]
temperleyLieb(2, [1]).terms[0].basis; // => [1, 0, 3, 2]
```

### Properties and Relations

Stacking the same generator twice creates one closed loop.

```ts
const square = temperleyLieb(2, [1, 1]);
formatLaurent(square.terms[0].coefficient); // => 'q + q^-1'
```
