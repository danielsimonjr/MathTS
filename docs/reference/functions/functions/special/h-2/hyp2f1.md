# hyp2f1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/hypergeometric.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/hypergeometric.ts)

**Surfaces:** functions export

**Usage**

```ts
hyp2f1(a: number, b: number, c: number, z: number): number | Complex
hyp2f1(a: ScalarOrComplex, b: ScalarOrComplex, c: ScalarOrComplex, z: ScalarOrComplex): Complex
hyp2f1(a: ScalarOrComplex, b: ScalarOrComplex, c: ScalarOrComplex, z: ScalarOrComplex): ScalarOrComplex
```

**See Also:** [`hyp0f1`](hyp0f1.md) · [`hyp1f1`](hyp1f1.md) · [`pFq`](../p/pFq.md)
<!-- END GENERATED -->

Gauss's hypergeometric function `2F1(a, b; c; z)` with full analytic continuation.

## Details

- Real inputs give a real number wherever the value is real; real `z > 1` or complex inputs give a `Complex`, on the branch cut `[1, Infinity)` matching mpmath and Mathematica `Hypergeometric2F1`.

## Examples

### Basic Examples

```ts
hyp2f1(0.5, 1, 1.5, 0.25); // => 1.098612288668109
```

### Scope

```ts
hyp2f1(0.5, 1, 1.5, 2).re; // => 0.6232252401402314
```

## See Also

[`pFq`](../p/pFq.md).
