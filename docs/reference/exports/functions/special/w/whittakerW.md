# whittakerW

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/confluent-whittaker.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/confluent-whittaker.ts)

**Surfaces:** functions export

**Usage**

```ts
whittakerW(kappa: number, mu: number, z: number): number
```

**See Also:** [`HypergeometricU`](../h-1/HypergeometricU.md) · [`kummerU`](../k-1/kummerU.md) · [`whittakerM`](whittakerM.md)
<!-- END GENERATED -->

Whittaker function of the second kind `W_{kappa, mu}(z)`.

## Details

- DLMF 13.14.3: `exp(-z/2) z^(mu+1/2) U(mu - kappa + 1/2, 2 mu + 1, z)`, computed through `HypergeometricU`. Even in `mu`. `z` must be positive.

## Examples

### Basic Examples

```ts
whittakerW(1, 0.5, 1); // => 0.6065306597126334
```

## See Also

[`HypergeometricU`](../h-1/HypergeometricU.md), [`whittakerM`](whittakerM.md).
