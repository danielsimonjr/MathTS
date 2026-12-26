# digitalSignature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/crypto.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/crypto.ts)

**Surfaces:** functions export

**Usage**

```ts
function digitalSignature(
  privKey: PrivateKeyObject,
  data: string | Uint8Array,
  options?: DigitalSignatureOptions
): Promise<DigitalSignatureObject>;
```

**See Also:** [`decrypt`](decrypt.md) · [`encrypt`](encrypt.md) · [`generateAsymmetricKeyPair`](../f-h/generateAsymmetricKeyPair.md) · [`privateKey`](../p-q/privateKey.md) · [`publicKey`](../p-q/publicKey.md) · [`verifyDigitalSignature`](../v-z/verifyDigitalSignature.md)
<!-- END GENERATED -->

Sign data with an ECDSA or RSA private key using Web Crypto.

## Details

- `digitalSignature(privKey, data)` returns a Promise for a `DigitalSignatureObject` containing the signature bytes and algorithm metadata.
- It supports ECDSA, RSA-PSS, and RSASSA-PKCS1-v1_5; the hash defaults to `SHA-256`, with an RSA-PSS salt length option.
- An RSA-OAEP private key cannot sign and throws `RangeError`; data can be a string or `Uint8Array`.

## Examples

### Basic Examples

```ts
const { publicKey, privateKey } = await generateAsymmetricKeyPair();
const sig = await digitalSignature(privateKey, 'important message');
await verifyDigitalSignature(publicKey, 'important message', sig); // => true
```

## See Also

[`verifyDigitalSignature`](../v-z/verifyDigitalSignature.md) for checking the signature, [`generateAsymmetricKeyPair`](../f-h/generateAsymmetricKeyPair.md) for keys, and [`encrypt`](encrypt.md) for confidentiality.
