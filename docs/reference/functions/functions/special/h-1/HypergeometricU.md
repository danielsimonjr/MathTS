# HypergeometricU

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/confluent-whittaker.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/confluent-whittaker.ts)

**Surfaces:** functions export

**Usage**

```ts
HypergeometricU(a: number, b: number, z: number): number
```

**Aliases:** `hyperu`

**See Also:** [`kummerU`](../k-1/kummerU.md) · [`whittakerM`](../w/whittakerM.md) · [`whittakerW`](../w/whittakerW.md)
<!-- END GENERATED -->

Confluent hypergeometric function of the second kind `U(a, b, z)`.

## Details

- DLMF chapter 13. Terminating polynomials when `a` or `a - b + 1` is a nonpositive integer; quadrature of the Laplace integral from its peak for `a >= 1`; stable recurrences in `a` and `b` otherwise.

## Examples

### Basic Examples

```ts
HypergeometricU(1, 1, 1); // => 0.596347362323195
kummerU(1, 1, 1); // => 0.596347362323195
```

## See Also

[`whittakerW`](../w/whittakerW.md), [`kummerU`](../k-1/kummerU.md).
