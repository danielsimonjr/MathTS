# generateAsymmetricKeyPair

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/crypto.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/crypto.ts)

**Surfaces:** functions export

**Usage**

```ts
function generateAsymmetricKeyPair(
  options?: GenerateAsymmetricKeyPairOptions
): Promise<AsymmetricKeyPair>;
```

**See Also:** [`decrypt`](../c-e/decrypt.md) · [`digitalSignature`](../c-e/digitalSignature.md) · [`encrypt`](../c-e/encrypt.md) · [`privateKey`](../p-q/privateKey.md) · [`publicKey`](../p-q/publicKey.md) · [`verifyDigitalSignature`](../v-z/verifyDigitalSignature.md)
<!-- END GENERATED -->

Generate an ECDSA or RSA asymmetric key pair with Web Crypto.

## Details

- `generateAsymmetricKeyPair(options)` returns a Promise for `{ publicKey, privateKey }`, both portable objects holding JWK data.
- The default is ECDSA on P-256; RSA-OAEP, RSA-PSS, and RSASSA-PKCS1-v1_5 accept a `modulusLength` such as 2048.
- Curve aliases such as `secp256r1` are normalized; an unsupported algorithm, curve, or modulus length throws `RangeError`.

## Examples

### Basic Examples

```ts
const ecdsa = await generateAsymmetricKeyPair({ algorithm: 'ECDSA', curve: 'P-256' });
ecdsa.publicKey.type; // => 'PublicKey'
const rsa = await generateAsymmetricKeyPair({ algorithm: 'RSA-OAEP', modulusLength: 2048 });
```

## See Also

[`publicKey`](../p-q/publicKey.md) and [`privateKey`](../p-q/privateKey.md) for wrapping or extracting keys, [`digitalSignature`](../c-e/digitalSignature.md) for signing, and [`encrypt`](../c-e/encrypt.md) for RSA encryption.
