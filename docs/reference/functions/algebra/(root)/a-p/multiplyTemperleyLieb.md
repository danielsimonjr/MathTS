# multiplyTemperleyLieb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/diagram-algebras.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/diagram-algebras.ts)

**Surfaces:** package root

**Usage**

```ts
multiplyTemperleyLieb(a: TemperleyLiebElement, b: TemperleyLiebElement): TemperleyLiebElement
```

**See Also:** [`hecke`](hecke.md) · [`heckeBasis`](heckeBasis.md) · [`jonesWenzl`](jonesWenzl.md) · [`multiplyHecke`](multiplyHecke.md) · [`ocneanuTrace`](ocneanuTrace.md) · [`temperleyLieb`](../q-t/temperleyLieb.md) · [`temperleyLiebBasis`](../q-t/temperleyLiebBasis.md)
<!-- END GENERATED -->

Stack the first Temperley–Lieb expansion above the second.

## Details

Both inputs must have the same strand count. Closed middle components contribute q + q⁻¹. The returned coefficients share a common Laurent denominator. The product allows up to 10,000 term pairs.

## Examples

### Basic Examples

```ts
const a = temperleyLieb(3, [1]);
const b = temperleyLieb(3, [2]);
multiplyTemperleyLieb(a, b).terms[0].basis; // => [1, 0, 3, 2, 5, 4]
```

### Properties and Relations

Multiplying a Jones–Wenzl projector by an adjacent cap gives zero.

```ts
const f = jonesWenzl(3);
multiplyTemperleyLieb(f, temperleyLieb(3, [2])).terms; // => []
```
