# ocneanuTrace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/diagram-algebras.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/diagram-algebras.ts)

**Surfaces:** package root

**Usage**

```ts
ocneanuTrace(element: HeckeElement): Poly
```

**See Also:** [`hecke`](hecke.md) · [`heckeBasis`](heckeBasis.md) · [`jonesWenzl`](jonesWenzl.md) · [`multiplyHecke`](multiplyHecke.md) · [`multiplyTemperleyLieb`](multiplyTemperleyLieb.md) · [`temperleyLieb`](../q-t/temperleyLieb.md) · [`temperleyLiebBasis`](../q-t/temperleyLiebBasis.md)
<!-- END GENERATED -->

Compute the normalized Ocneanu trace of a Hecke element.

## Details

The result is a Laurent polynomial in q and z. The identity has trace one. The trace is cyclic and unchanged on including a through strand.

## Examples

### Basic Examples

```ts
formatLaurent(ocneanuTrace(hecke(2))); // => '1'
formatLaurent(ocneanuTrace(hecke(2, [1]))); // => 'z'
```

### Properties and Relations

Each positive stabilization multiplies the trace by z.

```ts
formatLaurent(ocneanuTrace(hecke(3, [1, 2]))); // => 'z^2'
```
