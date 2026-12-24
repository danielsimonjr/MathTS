# privateKey

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/crypto.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/crypto.ts)

**Surfaces:** functions export

**Usage**

```ts
privateKey(spec: | PrivateKeyObject | { readonly algorithm: AsymmetricAlgorithm; readonly jwk: JsonWebKeyData; readonly curve?: string; readonly hash?: CryptoHashAlgorithm; }): PrivateKeyObject
```

**See Also:** [`decrypt`](../c-e/decrypt.md) · [`digitalSignature`](../c-e/digitalSignature.md) · [`encrypt`](../c-e/encrypt.md) · [`generateAsymmetricKeyPair`](../f-h/generateAsymmetricKeyPair.md) · [`publicKey`](publicKey.md) · [`verifyDigitalSignature`](../v-z/verifyDigitalSignature.md)
<!-- END GENERATED -->

Construct a validated portable PrivateKeyObject from a JWK specification.

## Details

- `privateKey(spec)` validates the algorithm and JWK structure and returns a frozen `PrivateKeyObject` with private material in `jwk.d`.
- The specification is `{ algorithm, jwk, curve?, hash? }`; the algorithm must be ECDSA, RSA-OAEP, RSA-PSS, or RSASSA-PKCS1-v1_5.
- A missing `jwk.d` or invalid algorithm throws `RangeError`; the function validates the key shape rather than performing a cryptographic operation.

## Examples

### Basic Examples

```ts
privateKey({
  algorithm: 'ECDSA',
  jwk: { kty: 'EC', crv: 'P-256', x: 'x', y: 'y', d: 'ZGVtby1zZWNyZXQ' },
}).type; // => "PrivateKey"
privateKey({
  algorithm: 'ECDSA',
  jwk: { kty: 'EC', crv: 'P-256', x: 'x', y: 'y', d: 'ZGVtby1zZWNyZXQ' },
}).algorithm; // => "ECDSA"
```

### Scope

```ts
privateKey({
  algorithm: 'ECDSA',
  jwk: { kty: 'EC', crv: 'P-256', x: 'x', y: 'y', d: 'ZGVtby1zZWNyZXQ' },
  curve: 'P-256',
}).curve; // => "P-256"
```

## See Also

[`publicKey`](publicKey.md) for the public component, [`generateAsymmetricKeyPair`](../f-h/generateAsymmetricKeyPair.md) for generating valid key material, and [`digitalSignature`](../c-e/digitalSignature.md) for using the key.
