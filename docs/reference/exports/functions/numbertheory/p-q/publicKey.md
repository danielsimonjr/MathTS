# publicKey

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/crypto.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/crypto.ts)

**Surfaces:** functions export

**Usage**

```ts
publicKey(spec: | PublicKeyObject | PrivateKeyObject | { readonly algorithm: AsymmetricAlgorithm; readonly jwk: JsonWebKeyData; readonly curve?: string; readonly hash?: CryptoHashAlgorithm; }): PublicKeyObject
```

**See Also:** [`decrypt`](../c-e/decrypt.md) · [`digitalSignature`](../c-e/digitalSignature.md) · [`encrypt`](../c-e/encrypt.md) · [`generateAsymmetricKeyPair`](../f-h/generateAsymmetricKeyPair.md) · [`privateKey`](privateKey.md) · [`verifyDigitalSignature`](../v-z/verifyDigitalSignature.md)
<!-- END GENERATED -->

Construct a portable PublicKeyObject or extract the public part of a private key.

## Details

- `publicKey(spec)` accepts a key specification or a `PrivateKeyObject` and returns a frozen `PublicKeyObject`.
- Private JWK fields are stripped from the result, so `jwk.d` is never present on a public key.
- The algorithm must be one of ECDSA, RSA-OAEP, RSA-PSS, or RSASSA-PKCS1-v1_5; the JWK must contain a `kty` string.

## Examples

### Basic Examples

```ts
publicKey({
  algorithm: 'ECDSA',
  jwk: { kty: 'EC', crv: 'P-256', x: 'x', y: 'y', d: 'ZGVtby1zZWNyZXQ' },
}).type; // => "PublicKey"
publicKey({
  algorithm: 'ECDSA',
  jwk: { kty: 'EC', crv: 'P-256', x: 'x', y: 'y', d: 'ZGVtby1zZWNyZXQ' },
}).jwk.d === undefined; // => true
```

### Scope

```ts
publicKey({ algorithm: 'RSA-OAEP', jwk: { kty: 'RSA', n: 'n', e: 'AQAB' }, hash: 'SHA-256' }).hash; // => "SHA-256"
```

## See Also

[`privateKey`](privateKey.md) for the private component, [`generateAsymmetricKeyPair`](../f-h/generateAsymmetricKeyPair.md) for generating valid key material, and [`verifyDigitalSignature`](../v-z/verifyDigitalSignature.md) for using the public key.
