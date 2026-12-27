# generateSymmetricKey

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/discrete-algorithms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/discrete-algorithms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
generateSymmetricKey(options?: SymmetricKeyOptions): SymmetricKeyResult
```

**See Also:** [`axiomaticTheory`](../a-b/axiomaticTheory.md) · [`clusteringTree`](../c-e/clusteringTree.md) · [`findEquationalProof`](findEquationalProof.md) · [`findShortestTour`](findShortestTour.md) · [`substitutionSystem`](../s-u/substitutionSystem.md)
<!-- END GENERATED -->

Generate a cryptographically secure symmetric key and IV.

## Details

- `generateSymmetricKey(options)` returns `{ key, initializationVector, hex }` using `globalThis.crypto.getRandomValues`, never `Math.random()`.
- The cipher can be `AES-GCM`, `AES-CBC`, `AES-CTR`, or `ChaCha20-Poly1305`; key sizes are 128, 192, or 256 bits, with 256 the default.
- The default IV is 12 bytes for GCM and ChaCha20-Poly1305 and 16 bytes for CBC and CTR; ChaCha20-Poly1305 requires a 256-bit key.

## Examples

### Basic Examples

```ts
generateSymmetricKey().key.length; // => 32
generateSymmetricKey().initializationVector.length; // => 12
```

### Scope

```ts
generateSymmetricKey({ cipher: 'AES-CBC' }).initializationVector.length; // => 16
generateSymmetricKey({ keySize: 128 }).key.length; // => 16
```

## See Also

[`encrypt`](../../numbertheory/c-e/encrypt.md) and [`decrypt`](../../numbertheory/c-e/decrypt.md) for using a symmetric key with Web Crypto.
