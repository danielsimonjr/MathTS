# jonesWenzl

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/diagram-algebras.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/diagram-algebras.ts)

**Surfaces:** package root

**Usage**

```ts
jonesWenzl(strands: number): TemperleyLiebElement
```

**See Also:** [`hecke`](hecke.md) · [`heckeBasis`](heckeBasis.md) · [`multiplyHecke`](multiplyHecke.md) · [`multiplyTemperleyLieb`](multiplyTemperleyLieb.md) · [`ocneanuTrace`](ocneanuTrace.md) · [`temperleyLieb`](../q-t/temperleyLieb.md) · [`temperleyLiebBasis`](../q-t/temperleyLiebBasis.md)
<!-- END GENERATED -->

Construct a Jones–Wenzl projector over the rational functions in q.

## Details

Each term is divided by the common symmetric quantum factorial. The loop convention is q + q⁻¹. Zero through five strands are supported. Avoid substitution at a zero of the denominator.

## Examples

### Basic Examples

```ts
const f = jonesWenzl(2);
formatLaurent(f.denominator); // => 'q + q^-1'
f.terms.map((t) => formatLaurent(t.coefficient)); // => ['-1', 'q + q^-1']
```

### Properties and Relations

The projector annihilates a cup-cap generator on either side.

```ts
const f = jonesWenzl(2);
const e = temperleyLieb(2, [1]);
multiplyTemperleyLieb(f, e).terms; // => []
multiplyTemperleyLieb(e, f).terms; // => []
```
